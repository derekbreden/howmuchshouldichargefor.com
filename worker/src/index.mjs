// howmuch-adapt — Zero-dependency Cloudflare Worker for howmuchshouldichargefor.com
// Provides the 5-tool adaptive workbench API + 30-day PII-scrubbed replay fuel ledger.

import { scrubPii, hashNetPrefix, sanitizeReferrerHost } from "./privacy.mjs";
import { runToolbelt } from "./llm.mjs";
export { AdaptLedger } from "./ledger.mjs";

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/howmuchshouldichargefor\.com$/,
  /^https:\/\/www\.howmuchshouldichargefor\.com$/,
  /^https:\/\/howmuchshouldichargefor\.derekbreden\.com$/,
  /^https:\/\/bomcad\.com$/,
  /^https:\/\/www\.bomcad\.com$/,
  /^http:\/\/localhost(?::\d+)?$/,
  /^http:\/\/127\.0\.0\.1(?::\d+)?$/
];

function corsHeadersFor(request) {
  const origin = request.headers.get("Origin") || "";
  const allowed = ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
  const headers = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  };
  if (allowed) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function jsonResponse(body, status, request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeadersFor(request)
    }
  });
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || !a.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function getLedgerStub(env) {
  return env.ADAPT_LEDGER.get(env.ADAPT_LEDGER.idFromName("global-v1"));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeadersFor(request) });
    }

    if (request.method === "GET" && url.pathname === "/v1/health") {
      return jsonResponse({
        ok: true,
        service: "howmuch-adapt",
        tools: ["patch_calculator", "extend_workbench", "route_to_sibling", "build_custom_interface", "honest_note"]
      }, 200, request);
    }

    if (request.method === "POST" && url.pathname === "/v1/fuel") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ ok: false, error: "bad_json" }, 400, request);
      }
      const stub = getLedgerStub(env);
      ctx.waitUntil(
        stub.fetch("https://ledger/record-events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        })
      );
      return jsonResponse({ ok: true }, 202, request);
    }

    if (request.method === "GET" && url.pathname === "/v1/fuel") {
      const auth = request.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      if (!env.FUEL_ADMIN_TOKEN || !constantTimeEqual(token, env.FUEL_ADMIN_TOKEN)) {
        return jsonResponse({ ok: false, error: "unauthorized" }, 401, request);
      }
      const stub = getLedgerStub(env);
      const res = await stub.fetch(`https://ledger/export-fuel${url.search}`);
      const data = await res.json();
      return jsonResponse(data, res.status, request);
    }

    if (request.method === "POST" && url.pathname === "/v1/adapt") {
      const contentLen = Number(request.headers.get("Content-Length") || 0);
      if (contentLen > 64 * 1024) {
        return jsonResponse({ ok: false, error: "payload_too_large" }, 413, request);
      }
      let raw;
      try {
        raw = await request.json();
      } catch {
        return jsonResponse({ ok: false, error: "bad_json" }, 400, request);
      }

      const rawPrompt = typeof raw.prompt === "string" ? raw.prompt.trim().slice(0, 500) : "";
      if (rawPrompt.length < 2) {
        return jsonResponse({ ok: false, error: "empty_prompt" }, 400, request);
      }

      const sessionId = String(raw.session_id || crypto.randomUUID()).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || crypto.randomUUID();
      const turnIndex = Math.max(0, Math.min(50, Number(raw.turn_index) || 0));
      const turnId = `t_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`;
      const scrubbedPrompt = scrubPii(rawPrompt);
      const clientIp = request.headers.get("CF-Connecting-IP") || "";
      const netHash = await hashNetPrefix(clientIp, env.NET_HASH_SALT || "howmuch-adapt-v1");

      const page = {
        slug: String(raw.page?.slug || "index").replace(/[^a-z0-9_-]/gi, "").slice(0, 64),
        path: String(raw.page?.path || "/").slice(0, 120),
        title: String(raw.page?.title || "").slice(0, 120),
        referrer_host: sanitizeReferrerHost(raw.page?.referrer_host || ""),
        viewport: {
          w: Math.max(0, Math.min(8000, Number(raw.page?.viewport?.w) || 0)),
          h: Math.max(0, Math.min(8000, Number(raw.page?.viewport?.h) || 0)),
          kind: ["phone", "tablet", "desktop"].includes(raw.page?.viewport?.kind) ? raw.page.viewport.kind : "desktop"
        }
      };

      const reqObj = {
        prompt: scrubbedPrompt,
        mode: raw.mode === "custom_interface" ? "custom_interface" : "auto",
        page,
        dwell_ms: Math.max(0, Math.min(86_400_000, Number(raw.dwell_ms) || 0)),
        pre_trail: Array.isArray(raw.pre_trail) ? raw.pre_trail.slice(-30) : [],
        state: {
          summary: scrubPii(String(raw.state?.summary || "")).slice(0, 240),
          vars: raw.state?.vars && typeof raw.state.vars === "object" ? raw.state.vars : {},
          raw: raw.state?.raw && typeof raw.state.raw === "object" ? raw.state.raw : {}
        },
        patchable_fields: Array.isArray(raw.patchable_fields) ? raw.patchable_fields.slice(0, 20) : [],
        history: Array.isArray(raw.history) ? raw.history.slice(-4) : []
      };

      const stub = getLedgerStub(env);
      const gateRes = await stub.fetch("https://ledger/gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ net_hash: netHash })
      });
      const gate = await gateRes.json();

      if (!gate.budget_ok || !gate.allow_gear1) {
        const guardStatus = !gate.budget_ok ? "daily_budget_paused" : "rate_limited";
        const fallback = {
          tool: "honest_note",
          summary: !gate.budget_ok
            ? "Live adjustments are paused for today — your note was saved so we can build this directly into the calculator."
            : "You’ve hit the hourly adjustment limit — your note was saved, and you can try again in a little while.",
          payload: {
            title: !gate.budget_ok ? "Paused for today" : "Hourly limit reached",
            note: !gate.budget_ok
              ? "Live adjustments are paused until tomorrow UTC to keep this tool free and ad-free. Your note was saved anonymously so we can build support for this case."
              : "Too many live adjustments in one hour from this network. Your note was saved, and the calculator above stays 100% usable offline.",
            can_escalate: false
          }
        };
        ctx.waitUntil(
          stub.fetch("https://ledger/record-turn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              turn_id: turnId,
              session_id: sessionId,
              turn_index: turnIndex,
              page_slug: page.slug,
              page_path: page.path,
              referrer_host: page.referrer_host,
              viewport_w: page.viewport.w,
              viewport_h: page.viewport.h,
              device_kind: page.viewport.kind,
              net_hash: netHash,
              dwell_ms: reqObj.dwell_ms,
              pre_trail: reqObj.pre_trail,
              state_summary: reqObj.state.summary,
              state_snapshot: reqObj.state.raw,
              user_prompt: scrubbedPrompt,
              req_mode: reqObj.mode,
              tool_chosen: fallback.tool,
              model_id: "guard",
              latency_ms: 0,
              input_tokens: 0,
              output_tokens: 0,
              est_cost_usd: 0,
              response: fallback,
              guard_status: guardStatus
            })
          })
        );
        return jsonResponse({ ok: true, session_id: sessionId, turn_id: turnId, guard_status: guardStatus, ...fallback }, 200, request);
      }

      try {
        const result = await runToolbelt(env, reqObj, Boolean(gate.allow_gear2));
        ctx.waitUntil(
          stub.fetch("https://ledger/record-turn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              turn_id: turnId,
              session_id: sessionId,
              turn_index: turnIndex,
              page_slug: page.slug,
              page_path: page.path,
              referrer_host: page.referrer_host,
              viewport_w: page.viewport.w,
              viewport_h: page.viewport.h,
              device_kind: page.viewport.kind,
              net_hash: netHash,
              dwell_ms: reqObj.dwell_ms,
              pre_trail: reqObj.pre_trail,
              state_summary: reqObj.state.summary,
              state_snapshot: reqObj.state.raw,
              user_prompt: scrubbedPrompt,
              req_mode: reqObj.mode,
              tool_chosen: result.tool,
              model_id: result.model,
              latency_ms: result.latency_ms,
              input_tokens: result.inTok,
              output_tokens: result.outTok,
              est_cost_usd: result.est_cost_usd,
              response: { tool: result.tool, summary: result.summary, payload: result.payload },
              guard_status: "ok"
            })
          })
        );
        return jsonResponse({
          ok: true,
          session_id: sessionId,
          turn_id: turnId,
          tool: result.tool,
          summary: result.summary,
          model: result.model,
          latency_ms: result.latency_ms,
          payload: result.payload
        }, 200, request);
      } catch (err) {
        ctx.waitUntil(
          stub.fetch("https://ledger/record-turn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              turn_id: turnId,
              session_id: sessionId,
              turn_index: turnIndex,
              page_slug: page.slug,
              page_path: page.path,
              referrer_host: page.referrer_host,
              viewport_w: page.viewport.w,
              viewport_h: page.viewport.h,
              device_kind: page.viewport.kind,
              net_hash: netHash,
              dwell_ms: reqObj.dwell_ms,
              pre_trail: reqObj.pre_trail,
              state_summary: reqObj.state.summary,
              state_snapshot: reqObj.state.raw,
              user_prompt: scrubbedPrompt,
              req_mode: reqObj.mode,
              tool_chosen: "error",
              model_id: "error",
              latency_ms: 0,
              input_tokens: 0,
              output_tokens: 0,
              est_cost_usd: 0,
              response: { error: String(err?.message || err).slice(0, 200) },
              guard_status: "provider_error"
            })
          })
        );
        return jsonResponse({
          ok: false,
          session_id: sessionId,
          turn_id: turnId,
          error: "provider_unavailable",
          message: "Could not adapt right now — your note was saved, and the calculator above still works offline."
        }, 503, request);
      }
    }

    return jsonResponse({ ok: false, error: "not_found" }, 404, request);
  }
};
