// SQLite Durable Object: rate limiting, daily spend circuit-breaker, and 30-day
// PII-scrubbed interaction replay fuel store.

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const GEAR1_PER_HOUR = 15;
const GEAR2_PER_HOUR = 4;

function utcDayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export class AdaptLedger {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sql = state.storage.sql;
    this.initSchema();
  }

  initSchema() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS rate_hits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        net_hash TEXT NOT NULL,
        kind TEXT NOT NULL,
        ts INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_rate_net_ts ON rate_hits(net_hash, ts);

      CREATE TABLE IF NOT EXISTS daily_spend (
        day TEXT PRIMARY KEY,
        usd REAL NOT NULL DEFAULT 0,
        calls INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS fuel_turns (
        turn_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        turn_index INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        page_slug TEXT NOT NULL,
        page_path TEXT NOT NULL,
        referrer_host TEXT NOT NULL,
        viewport_w INTEGER NOT NULL,
        viewport_h INTEGER NOT NULL,
        device_kind TEXT NOT NULL,
        net_hash TEXT NOT NULL,
        dwell_ms INTEGER NOT NULL,
        pre_trail_json TEXT NOT NULL,
        state_summary TEXT NOT NULL,
        state_snapshot_json TEXT NOT NULL,
        user_prompt TEXT NOT NULL,
        req_mode TEXT NOT NULL,
        tool_chosen TEXT NOT NULL,
        model_id TEXT NOT NULL,
        latency_ms INTEGER NOT NULL,
        input_tokens INTEGER NOT NULL,
        output_tokens INTEGER NOT NULL,
        est_cost_usd REAL NOT NULL,
        response_json TEXT NOT NULL,
        guard_status TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_fuel_turns_session ON fuel_turns(session_id, turn_index);
      CREATE INDEX IF NOT EXISTS idx_fuel_turns_slug_ts ON fuel_turns(page_slug, created_at DESC);

      CREATE TABLE IF NOT EXISTS fuel_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        turn_id TEXT NOT NULL,
        page_slug TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        t_ms INTEGER NOT NULL,
        action TEXT NOT NULL,
        val TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_fuel_events_session ON fuel_events(session_id, id);
    `);
  }

  prune(now = Date.now()) {
    this.sql.exec("DELETE FROM rate_hits WHERE ts < ?", now - HOUR_MS);
    this.sql.exec("DELETE FROM fuel_events WHERE expires_at < ?", now);
    this.sql.exec("DELETE FROM fuel_turns WHERE expires_at < ?", now);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const now = Date.now();
    this.prune(now);

    if (request.method === "POST" && url.pathname === "/gate") {
      const body = await request.json();
      const budget = Math.max(0.25, Number(this.env.DAILY_BUDGET_USD) || 3.0);
      const day = utcDayKey(now);
      const spendRow = this.sql.exec("SELECT usd, calls FROM daily_spend WHERE day = ?", day).toArray()[0];
      const spent = spendRow ? Number(spendRow.usd) : 0;
      const budgetOk = spent < budget;

      const netHash = String(body.net_hash || "unknown");
      const g1Count = Number(
        this.sql.exec("SELECT COUNT(*) AS c FROM rate_hits WHERE net_hash = ? AND kind = 'g1' AND ts >= ?", netHash, now - HOUR_MS).toArray()[0]?.c || 0
      );
      const g2Count = Number(
        this.sql.exec("SELECT COUNT(*) AS c FROM rate_hits WHERE net_hash = ? AND kind = 'g2' AND ts >= ?", netHash, now - HOUR_MS).toArray()[0]?.c || 0
      );
      const allowGear1 = budgetOk && g1Count < GEAR1_PER_HOUR;
      const allowGear2 = budgetOk && g2Count < GEAR2_PER_HOUR;
      if (allowGear1) {
        this.sql.exec("INSERT INTO rate_hits (net_hash, kind, ts) VALUES (?, 'g1', ?)", netHash, now);
      }
      return Response.json({
        budget_ok: budgetOk,
        spent_today_usd: Number(spent.toFixed(4)),
        daily_budget_usd: budget,
        allow_gear1: allowGear1,
        allow_gear2: allowGear2
      });
    }

    if (request.method === "POST" && url.pathname === "/record-turn") {
      const b = await request.json();
      const day = utcDayKey(now);
      const cost = Math.max(0, Number(b.est_cost_usd) || 0);
      if (cost > 0) {
        this.sql.exec(
          `INSERT INTO daily_spend (day, usd, calls) VALUES (?, ?, 1)
           ON CONFLICT(day) DO UPDATE SET usd = usd + excluded.usd, calls = calls + 1`,
          day,
          cost
        );
      }
      if (b.tool_chosen === "build_custom_interface") {
        this.sql.exec("INSERT INTO rate_hits (net_hash, kind, ts) VALUES (?, 'g2', ?)", String(b.net_hash || "unknown"), now);
      }
      this.sql.exec(
        `INSERT OR REPLACE INTO fuel_turns (
          turn_id, session_id, turn_index, created_at, expires_at,
          page_slug, page_path, referrer_host, viewport_w, viewport_h, device_kind,
          net_hash, dwell_ms, pre_trail_json, state_summary, state_snapshot_json,
          user_prompt, req_mode, tool_chosen, model_id, latency_ms,
          input_tokens, output_tokens, est_cost_usd, response_json, guard_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        String(b.turn_id),
        String(b.session_id),
        Number(b.turn_index) || 0,
        now,
        now + RETENTION_MS,
        String(b.page_slug || ""),
        String(b.page_path || ""),
        String(b.referrer_host || ""),
        Number(b.viewport_w) || 0,
        Number(b.viewport_h) || 0,
        String(b.device_kind || "desktop"),
        String(b.net_hash || ""),
        Number(b.dwell_ms) || 0,
        JSON.stringify(b.pre_trail || []).slice(0, 6000),
        String(b.state_summary || "").slice(0, 240),
        JSON.stringify(b.state_snapshot || {}).slice(0, 12000),
        String(b.user_prompt || "").slice(0, 600),
        String(b.req_mode || "auto"),
        String(b.tool_chosen || ""),
        String(b.model_id || ""),
        Number(b.latency_ms) || 0,
        Number(b.input_tokens) || 0,
        Number(b.output_tokens) || 0,
        cost,
        JSON.stringify(b.response || {}).slice(0, 60000),
        String(b.guard_status || "ok")
      );
      return Response.json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/record-events") {
      const b = await request.json();
      const sessionId = String(b.session_id || "").slice(0, 80);
      const turnId = String(b.turn_id || "").slice(0, 80);
      const slug = String(b.page_slug || "").slice(0, 80);
      if (!sessionId) return Response.json({ ok: false }, { status: 400 });
      // Only accept post-adapt events for sessions that actually submitted the bottom bar.
      const exists = this.sql.exec("SELECT 1 FROM fuel_turns WHERE session_id = ? LIMIT 1", sessionId).toArray().length > 0;
      if (!exists) return Response.json({ ok: true, ignored: true });
      const events = Array.isArray(b.events) ? b.events.slice(0, 40) : [];
      for (const ev of events) {
        if (!ev || typeof ev.a !== "string") continue;
        this.sql.exec(
          `INSERT INTO fuel_events (session_id, turn_id, page_slug, created_at, expires_at, t_ms, action, val)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          sessionId,
          turnId,
          slug,
          now,
          now + RETENTION_MS,
          Math.max(0, Number(ev.t) || 0),
          ev.a.slice(0, 60),
          String(ev.v ?? "").slice(0, 160)
        );
      }
      return Response.json({ ok: true, recorded: events.length });
    }

    if (request.method === "GET" && url.pathname === "/export-fuel") {
      const slug = url.searchParams.get("slug") || "";
      const since = Number(url.searchParams.get("since") || 0);
      const limit = Math.max(1, Math.min(200, Number(url.searchParams.get("limit") || 50)));

      const turns = slug
        ? this.sql.exec("SELECT * FROM fuel_turns WHERE page_slug = ? AND created_at >= ? ORDER BY created_at DESC LIMIT ?", slug, since, limit).toArray()
        : this.sql.exec("SELECT * FROM fuel_turns WHERE created_at >= ? ORDER BY created_at DESC LIMIT ?", since, limit).toArray();

      const sessionIds = [...new Set(turns.map((t) => t.session_id))];
      const eventsBySession = {};
      for (const sid of sessionIds) {
        eventsBySession[sid] = this.sql
          .exec("SELECT turn_id, created_at, t_ms, action, val FROM fuel_events WHERE session_id = ? ORDER BY id ASC", sid)
          .toArray();
      }
      const spend = this.sql.exec("SELECT day, usd, calls FROM daily_spend ORDER BY day DESC LIMIT 14").toArray();

      return Response.json({
        ok: true,
        count: turns.length,
        spend_recent_days: spend,
        turns: turns.map((t) => ({
          turn_id: t.turn_id,
          session_id: t.session_id,
          turn_index: t.turn_index,
          created_at: new Date(t.created_at).toISOString(),
          page_slug: t.page_slug,
          page_path: t.page_path,
          referrer_host: t.referrer_host,
          viewport: { w: t.viewport_w, h: t.viewport_h, kind: t.device_kind },
          dwell_ms: t.dwell_ms,
          pre_trail: JSON.parse(t.pre_trail_json || "[]"),
          state_summary: t.state_summary,
          state_snapshot: JSON.parse(t.state_snapshot_json || "{}"),
          user_prompt: t.user_prompt,
          req_mode: t.req_mode,
          tool_chosen: t.tool_chosen,
          model_id: t.model_id,
          latency_ms: t.latency_ms,
          tokens: { in: t.input_tokens, out: t.output_tokens },
          est_cost_usd: t.est_cost_usd,
          guard_status: t.guard_status,
          response: JSON.parse(t.response_json || "{}"),
          post_events: eventsBySession[t.session_id] || []
        }))
      });
    }

    return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  }
}
