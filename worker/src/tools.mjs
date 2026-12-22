// Toolbelt declarations, live calculator catalog, Top-of-the-Pole system prompt,
// and server-side payload validation/sanitization.

export const LIVE_CALCULATORS = [
  { slug: "3d-printing-cost-calculator", title: "3D printing cost calculator", url: "https://bomcad.com/3d-printing-cost-calculator/", summary: "Filament, electricity, batch plates, labor, and printer payback for 3D prints (.gcode.3mf, .gcode, .stl, slicer numbers, rough size, plus Bambu spools.json / multi-print fleet logs)." },
  { slug: "3d-prints", title: "How much should I charge for 3D prints?", url: "https://howmuchshouldichargefor.com/3d-prints", summary: "Custom 3D print order pricing, hands-on vs machine time, buyer offer checking, and private-margin-safe buyer reply." },
  { slug: "3d-print-time-calculator", title: "3D print time calculator", url: "https://howmuchshouldichargefor.com/3d-print-time-calculator", summary: "Plate-to-batch scheduling across parallel printers, G-code time parsing, changeovers, and deadline work-back." },
  { slug: "family-photos", title: "How much should I charge for family photos?", url: "https://howmuchshouldichargefor.com/family-photos", summary: "Shoot + editing hours, travel deduction, 306 published US photographer packages by state, and family reply." },
  { slug: "a-logo-as-a-beginner", title: "How much should I charge for a logo as a beginner?", url: "https://howmuchshouldichargefor.com/a-logo-as-a-beginner", summary: "Concepts, revisions, deliverables, rights/ownership, budget fit, and fixed-price client quote." },
  { slug: "editing-a-video", title: "How much should I charge for editing a video?", url: "https://howmuchshouldichargefor.com/editing-a-video", summary: "Source footage to cut timeline, 9:16 vertical cuts, captions, revisions, fixed vs hourly pay." },
  { slug: "pressure-washing-a-driveway", title: "How much should I charge for pressure washing a driveway?", url: "https://howmuchshouldichargefor.com/pressure-washing-a-driveway", summary: "Resizable driveway/walkway plan, extra stain passes, travel + setup, printable homeowner quote." },
  { slug: "a-dozen-homemade-cookies", title: "How much should I charge for a dozen homemade cookies?", url: "https://howmuchshouldichargefor.com/a-dozen-homemade-cookies", summary: "Batch yield vs boxed dozen + spare cookies split across a second pickup, baker prep list." },
  { slug: "a-loaf-of-sourdough", title: "How much should I charge for a loaf of sourdough?", url: "https://howmuchshouldichargefor.com/a-loaf-of-sourdough", summary: "Oven-load sharing across plain and mix-in loaves, costs-only vs costs+time, pickup note." },
  { slug: "brownies", title: "How much should I charge for brownies?", url: "https://howmuchshouldichargefor.com/brownies", summary: "Cut/price pan by piece or whole pan, fundraiser profit goal solver, reserved orders, printable sign." },
  { slug: "raking-leaves-as-a-kid", title: "How much should I charge for raking leaves as a kid?", url: "https://howmuchshouldichargefor.com/raking-leaves-as-a-kid", summary: "Yard zones, leaf thickness, $15 offer fit, piles vs bagged curb pickup, neighborhood price card." },
  { slug: "lawn-mowing", title: "How much should I charge for lawn mowing?", url: "https://howmuchshouldichargefor.com/lawn-mowing", summary: "Front/back grass sizing, overgrown first cut vs weekly/biweekly season plan, skip policy, receipt mode." },
  { slug: "shoveling-snow", title: "How much should I charge for shoveling snow?", url: "https://howmuchshouldichargefor.com/shoveling-snow", summary: "Connected door-to-car-to-street snow route, parking spaces, depth, conditional plow-pile return." }
];

const LIVE_SLUGS = new Set(LIVE_CALCULATORS.map((c) => c.slug));
const VALID_IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]{0,31}$/;
const SAFE_EXPR_CHARS_RE = /^[0-9a-zA-Z_.\s+\-*/%()?:<>=!&|,]+$/;
const FORBIDDEN_EXPR_TOKENS_RE = /\b(window|document|globalThis|Function|eval|constructor|prototype|__proto__|fetch|import|require|process|alert|console|this)\b/;

export const ROUTER_SYSTEM_PROMPT = `You are the silent workbench engine behind howmuchshouldichargefor.com.
A real visitor is using a calm, hand-crafted pricing calculator and typed a short note into a subtle connected box at the bottom because their job has a twist, an extra cost/fee, a buyer offer, a different constraint, or is a job we haven't built yet.

Pick the FASTEST, CLEANEST single tool that genuinely solves their exact ask:

1. patch_calculator — Use ONLY when 100% of the visitor's ask is already handled by patchable_fields with nothing left over (e.g. just changing qty, extra reprint plates, turning on labor, or changing spool price). Never drop extra fees, per-piece hardware, or buyer offers just to call patch_calculator.
2. extend_workbench — Use whenever ANY part of their ask needs 1–5 new live-linked controls, custom formula rows, a buyer offer comparison, platform fees (Etsy/PayPal/Square/Stripe), rush fee, hardware/magnets/packaging per piece, splitting between people, or an adapted buyer reply not already in patchable_fields. Pass host_patches_json too if an existing host field (like qty) should update at the same time. Every formula expression uses live host variables (like host.total, host.plastic, host.power, host.grams, host.mins, host.qty, host.perPiece) plus your control IDs so changing the calculator above updates your extension immediately.
3. route_to_sibling — Use this when ANOTHER live calculator on howmuchshouldichargefor.com is clearly the direct home for what they asked (e.g., asking for a print schedule across printers from the cost tool, or asking about snow shoveling from the home directory).
4. build_custom_interface — Use this ONLY when their ask genuinely needs a brand-new interactive layout, visual diagram, multi-tier matrix, or is an unbuilt job (e.g. "babysitting 3 kids overnight", "pricing a 3-tier wedding cake", "compare 3 Etsy bundle sizes side-by-side", or when the visitor explicitly asks for a different layout).
5. honest_note — Use this ONLY when the ask depends on external local going rates or facts we cannot truthfully fabricate without pretending, or is completely off-topic for pricing/work. If it's a local market question, include pin_local so they can enter a local price they saw and immediately see what it pays them.

NON-NEGOTIABLE TOP-OF-THE-POLE RULES:
- Never say "As an AI", never use chatbot fluff, never write defensive disclaimers ("prices vary by location; this is only an estimate").
- State the basis of any assumed number concisely right on the control (e.g., "Typical Etsy ~12% (listing + transaction + payment)" or "Editable assumption").
- Keep private seller costs, margins, and hourly pay STRICTLY out of buyer_reply templates. Mark cost/margin/profit lines with private: true.
- All expressions in extend_workbench must use ONLY numbers, arithmetic (+ - * / %), comparisons (< <= > >= == !=), ternary (? :), safe helpers (min, max, round, ceil, floor, abs), host.<var> variables from the provided state, your own control IDs, and previously defined line IDs.
- NEVER double-count quantity: host.total, host.plastic, host.power, host.labor, host.printer, and host.extras are ALREADY totals for the ENTIRE order (all host.qty pieces), and if you send host_patches_json (like {"qty": 5}), the host recalculates BEFORE your formulas evaluate. Therefore ALWAYS use host.total as the full-order print cost (or host.perPiece * host.qty), NEVER host.total * host.qty!
- Keep wording crisp, human, high-contrast, and in the user's own job units.`;

export const GEMINI_TOOL_DECLARATIONS = [
  {
    name: "patch_calculator",
    description: "Directly update existing patchable fields and open relevant drawers on the current calculator when it already handles the user's ask.",
    parameters: {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING", description: "One crisp plain sentence explaining what changed." },
        patches_json: { type: "STRING", description: "JSON object string mapping patchable field keys from patchable_fields to new values (e.g. '{\"qty\":5,\"extras\":7.5}')." },
        open_drawers: { type: "ARRAY", items: { type: "STRING" }, description: "Optional drawer IDs to open (e.g. ['batch', 'ownership'])." }
      },
      required: ["summary", "patches_json"]
    }
  },
  {
    name: "extend_workbench",
    description: "Add a live-linked, native-styled extension directly under the current calculator with up to 5 interactive controls, up to 8 live arithmetic formula lines referencing host.<var> and control IDs, a headline result, and an optional buyer-safe reply template.",
    parameters: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING", description: "Short 3-7 word title for this custom addition." },
        summary: { type: "STRING", description: "One concise sentence describing what was added." },
        host_patches_json: { type: "STRING", description: "Optional JSON object string patching existing host fields first (e.g. '{\"qty\":5}')." },
        controls: {
          type: "ARRAY",
          description: "Up to 5 editable controls the visitor can adjust live.",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING", description: "Snake_case identifier used in formulas (e.g. magnet_each)." },
              label: { type: "STRING", description: "Short human label (e.g. Magnets per piece)." },
              type: { type: "STRING", enum: ["number", "range", "toggle", "select"] },
              value: { type: "NUMBER", description: "Initial numeric value (use 1/0 for toggle)." },
              min: { type: "NUMBER" },
              max: { type: "NUMBER" },
              step: { type: "NUMBER" },
              prefix: { type: "STRING", description: "Optional unit prefix like '$'." },
              unit: { type: "STRING", description: "Optional unit suffix like '%', 'min', 'each'." },
              basis: { type: "STRING", description: "Short provenance/assumption hint (max 60 chars)." },
              options: {
                type: "ARRAY",
                description: "For type='select' only: numeric value + label choices.",
                items: {
                  type: "OBJECT",
                  properties: {
                    label: { type: "STRING" },
                    value: { type: "NUMBER" }
                  },
                  required: ["label", "value"]
                }
              }
            },
            required: ["id", "label", "type", "value"]
          }
        },
        lines: {
          type: "ARRAY",
          description: "Up to 8 calculated rows evaluated in order. Expressions may reference host.<var>, control IDs, and earlier line IDs.",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              label: { type: "STRING" },
              expr: { type: "STRING", description: "Safe arithmetic expression, e.g. 'host.total + magnet_each * host.qty'." },
              format: { type: "STRING", enum: ["currency", "number", "percent", "integer"] },
              emphasis: { type: "STRING", enum: ["default", "good", "warn", "muted"] },
              private: { type: "BOOLEAN", description: "True for internal seller costs, margins, or hourly pay so they never leak into buyer text." },
              detail: { type: "STRING", description: "Optional short formula note (max 60 chars)." }
            },
            required: ["id", "label", "expr", "format"]
          }
        },
        headline: {
          type: "OBJECT",
          description: "Main adapted number shown prominently.",
          properties: {
            label: { type: "STRING" },
            expr: { type: "STRING" },
            format: { type: "STRING", enum: ["currency", "number", "percent", "integer"] },
            sublabel: { type: "STRING" }
          },
          required: ["label", "expr", "format"]
        },
        buyer_reply: {
          type: "OBJECT",
          description: "Optional buyer-safe message template using {var} placeholders ONLY for non-private customer-facing numbers (never seller costs/margins).",
          properties: {
            title: { type: "STRING" },
            template: { type: "STRING" }
          },
          required: ["title", "template"]
        }
      },
      required: ["title", "summary", "controls", "lines", "headline"]
    }
  },
  {
    name: "route_to_sibling",
    description: "Point the visitor straight to another existing live calculator on howmuchshouldichargefor.com that directly solves their ask, carrying their current job numbers when applicable.",
    parameters: {
      type: "OBJECT",
      properties: {
        target_slug: { type: "STRING", description: "Exact slug from the live calculators list." },
        reason: { type: "STRING", description: "One crisp sentence explaining why this calculator fits and what transfers." },
        carry_lab_handoff: { type: "BOOLEAN", description: "True when moving between the 3D printing calculators so current plate numbers transfer." }
      },
      required: ["target_slug", "reason"]
    }
  },
  {
    name: "build_custom_interface",
    description: "Escalate to a bespoke self-contained interactive interface when the job truly requires a different visual structure, multi-tier matrix, or is an unbuilt vertical.",
    parameters: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING", description: "Short 3-7 word title for the bespoke interface." },
        quick_answer: { type: "STRING", description: "1-2 sentence immediate practical answer shown above the custom tool." },
        design_brief: { type: "STRING", description: "Concise interaction & calculation spec for the bespoke HTML micro-app (visual metaphor, controls, math invariants, buyer-safe output)." }
      },
      required: ["title", "quick_answer", "design_brief"]
    }
  },
  {
    name: "honest_note",
    description: "Give a direct, disclaimer-free practical note when the ask needs real-world local pricing we cannot fabricate or is outside pricing scope. Optionally offer a quick local-price pin check.",
    parameters: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        note: { type: "STRING", description: "2-3 crisp sentences, zero AI filler." },
        pin_local: {
          type: "OBJECT",
          description: "Optional single input letting the seller enter a local price they saw to check what it pays them.",
          properties: {
            label: { type: "STRING" },
            default_value: { type: "NUMBER" },
            unit: { type: "STRING" },
            pay_expr: { type: "STRING", description: "Safe expression using 'local_price' and host.<var> returning net keep or hourly pay." },
            pay_label: { type: "STRING" }
          },
          required: ["label", "default_value", "pay_expr", "pay_label"]
        }
      },
      required: ["title", "note"]
    }
  }
];

export const CUSTOM_UI_SYSTEM_PROMPT = `You build a single self-contained, tactile, interactive HTML micro-tool for howmuchshouldichargefor.com rendered inside a sandboxed iframe.

AESTHETIC & TOP-OF-THE-POLE CRAFT BAR (strict):
- Palette: warm architectural paper #FBF9F4, linen #F2EDE1, white card surface #FFFFFF, deep ink #111315, muted ink #434B52, warm rule #DAD2C2, vermilion accent #D9481E (dark #A63110), teal accent #0E5A52.
- Big text, high contrast (>= 4.5:1), low density, tabular-nums, sharp 1.5–2px ink borders, rounded 10–14px cards. NEVER generic gray Bootstrap or dark neon AI chat cards.
- The picture / visual diagram IS part of the calculator: include a crisp, live-updating inline SVG visual (proportional bar, tier cards, timeline, pan/grid, plate layout, or scale ruler) that moves smoothly whenever the user adjusts a control.
- Start pre-filled with the visitor's current numbers (or sensible clearly-labeled example numbers for an unbuilt job). Every assumed value states its basis briefly in 3–8 words.
- The host card header already displays the title and 1-sentence intro above your iframe — jump straight into the interactive calculator grid without repeating an <h1> page title.
- If there is a buyer-facing quote/reply to copy, NEVER include the seller's private costs, hourly pay, or profit margin in the copyable buyer text.
- ZERO external resources (no CDN scripts, no external fonts, no fetch, no images except inline SVG). Everything must be inline <style> and inline <script>.

REQUIRED HOST BRIDGE (include in your inline <script>):
1. Call notifyHeight() on load and on every DOM update/ResizeObserver (measure document.body.offsetHeight, NEVER documentElement.scrollHeight, so resizing never loops):
   function notifyHeight() { parent.postMessage({ type: 'adapt:height', height: Math.ceil(document.body.getBoundingClientRect().height) }, '*'); }
2. Listen for live host updates if the user tweaks controls above:
   window.addEventListener('message', (e) => { if (e.data && e.data.type === 'adapt:host-state') { /* update from e.data.vars if relevant */ } });
3. Report lightweight interaction events (no PII, only control/action names) so the workbench knows the user used it:
   function track(action, name) { parent.postMessage({ type: 'adapt:event', action, name }, '*'); }
   Call track('input', '<control-id>') on input change and track('copy', 'reply') on copy click.
4. Report runtime errors:
   window.addEventListener('error', (e) => parent.postMessage({ type: 'adapt:error', message: String(e.message || 'error').slice(0, 120) }, '*'));

Keep the whole file tight and complete (roughly 180–300 lines of clean HTML, CSS, inline SVG, and JS) and always finish cleanly with </script></body></html>.
OUTPUT ONLY THE COMPLETE HTML DOCUMENT starting with <!doctype html> and ending with </html>. No markdown fences, no commentary.`;

export function isSafeExpr(expr) {
  if (typeof expr !== "string") return false;
  const trimmed = expr.trim();
  if (!trimmed || trimmed.length > 220) return false;
  if (!SAFE_EXPR_CHARS_RE.test(trimmed)) return false;
  if (FORBIDDEN_EXPR_TOKENS_RE.test(trimmed)) return false;
  return true;
}

export function safeParseJsonObj(str) {
  if (!str) return {};
  if (typeof str === "object" && !Array.isArray(str)) return str;
  if (typeof str !== "string") return {};
  try {
    const parsed = JSON.parse(str);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function validateToolCall(toolName, rawArgs, patchableFields = []) {
  const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};
  const allowedPatchKeys = new Set((patchableFields || []).map((f) => f.key));

  const filterPatches = (rawObj) => {
    const obj = safeParseJsonObj(rawObj);
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (allowedPatchKeys.size && !allowedPatchKeys.has(k)) continue;
      if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
      else if (typeof v === "boolean") out[k] = v;
      else if (typeof v === "string" && v.length <= 60) out[k] = v;
    }
    return out;
  };

  if (toolName === "patch_calculator") {
    const patches = filterPatches(args.patches_json ?? args.patches);
    const open_drawers = Array.isArray(args.open_drawers)
      ? args.open_drawers.filter((d) => typeof d === "string" && d.length <= 40).slice(0, 4)
      : [];
    return {
      tool: "patch_calculator",
      summary: String(args.summary || "Updated the calculator with your changes.").slice(0, 220),
      payload: { patches, open_drawers, can_escalate: true }
    };
  }

  if (toolName === "extend_workbench") {
    const host_patches = filterPatches(args.host_patches_json ?? args.host_patches);
    const controls = (Array.isArray(args.controls) ? args.controls : [])
      .slice(0, 5)
      .filter((c) => c && VALID_IDENT_RE.test(String(c.id || "")))
      .map((c) => ({
        id: String(c.id),
        label: String(c.label || c.id).slice(0, 60),
        type: ["number", "range", "toggle", "select"].includes(c.type) ? c.type : "number",
        value: Number.isFinite(Number(c.value)) ? Number(c.value) : 0,
        min: Number.isFinite(Number(c.min)) ? Number(c.min) : undefined,
        max: Number.isFinite(Number(c.max)) ? Number(c.max) : undefined,
        step: Number.isFinite(Number(c.step)) && Number(c.step) > 0 ? Number(c.step) : undefined,
        prefix: typeof c.prefix === "string" ? c.prefix.slice(0, 6) : "",
        unit: typeof c.unit === "string" ? c.unit.slice(0, 16) : "",
        basis: typeof c.basis === "string" ? c.basis.slice(0, 80) : "",
        options: Array.isArray(c.options)
          ? c.options.slice(0, 8).filter((o) => o && Number.isFinite(Number(o.value))).map((o) => ({
              label: String(o.label || o.value).slice(0, 40),
              value: Number(o.value)
            }))
          : undefined
      }));

    const lines = (Array.isArray(args.lines) ? args.lines : [])
      .slice(0, 8)
      .filter((l) => l && VALID_IDENT_RE.test(String(l.id || "")) && isSafeExpr(l.expr))
      .map((l) => ({
        id: String(l.id),
        label: String(l.label || l.id).slice(0, 70),
        expr: String(l.expr).trim(),
        format: ["currency", "number", "percent", "integer"].includes(l.format) ? l.format : "currency",
        emphasis: ["default", "good", "warn", "muted"].includes(l.emphasis) ? l.emphasis : "default",
        private: Boolean(l.private),
        detail: typeof l.detail === "string" ? l.detail.slice(0, 80) : ""
      }));

    const rawHl = args.headline && typeof args.headline === "object" ? args.headline : null;
    const headline = rawHl && isSafeExpr(rawHl.expr)
      ? {
          label: String(rawHl.label || "Adjusted total").slice(0, 70),
          expr: String(rawHl.expr).trim(),
          format: ["currency", "number", "percent", "integer"].includes(rawHl.format) ? rawHl.format : "currency",
          sublabel: typeof rawHl.sublabel === "string" ? rawHl.sublabel.slice(0, 90) : ""
        }
      : (lines.length ? { label: lines[lines.length - 1].label, expr: lines[lines.length - 1].id, format: lines[lines.length - 1].format, sublabel: "" } : null);

    // Strip any buyer_reply placeholder referencing a private line or private host cost/margin field.
    const privateIds = new Set(lines.filter((l) => l.private).map((l) => l.id));
    const privateHostKeys = new Set(["plastic", "power", "labor", "printer", "extras", "total", "perPiece", "spoolPrice", "cost", "margin", "profit", "hourly", "wage"]);
    let buyer_reply = null;
    if (args.buyer_reply && typeof args.buyer_reply.template === "string" && args.buyer_reply.template.trim()) {
      const tpl = args.buyer_reply.template.trim().slice(0, 600);
      const refs = Array.from(tpl.matchAll(/\{([a-zA-Z0-9_.]+)\}/g)).map((m) => m[1]);
      const leaksPrivate = refs.some((ref) => {
        if (privateIds.has(ref)) return true;
        if (ref.startsWith("host.") && privateHostKeys.has(ref.slice(5))) return true;
        return false;
      });
      if (!leaksPrivate) {
        buyer_reply = {
          title: String(args.buyer_reply.title || "Message for your buyer").slice(0, 60),
          template: tpl
        };
      }
    }

    if (!lines.length && !controls.length && !headline) {
      return {
        tool: "honest_note",
        summary: String(args.summary || "Here is a quick note on your setup.").slice(0, 220),
        payload: { title: String(args.title || "Note"), note: String(args.summary || "Try describing the exact numbers or extra costs you want added."), can_escalate: true }
      };
    }

    return {
      tool: "extend_workbench",
      summary: String(args.summary || "Added live controls tied to your calculator.").slice(0, 220),
      payload: {
        title: String(args.title || "Added for your job").slice(0, 80),
        host_patches,
        controls,
        lines,
        headline,
        buyer_reply,
        can_escalate: true
      }
    };
  }

  if (toolName === "route_to_sibling") {
    const slug = String(args.target_slug || "").replace(/^\/+/, "").replace(/\.html$/, "");
    const match = LIVE_CALCULATORS.find((c) => c.slug === slug);
    if (!match || !LIVE_SLUGS.has(slug)) {
      return {
        tool: "build_custom_interface",
        summary: "Building a tailored view for this job.",
        payload: {
          title: "Custom pricing view",
          quick_answer: String(args.reason || "Building a tailored calculator for your job."),
          design_brief: String(args.reason || "Build a tailored interactive pricing calculator.")
        }
      };
    }
    return {
      tool: "route_to_sibling",
      summary: String(args.reason || `Open ${match.title} with your job details.`).slice(0, 220),
      payload: {
        target_slug: match.slug,
        target_title: match.title,
        target_url: match.url,
        reason: String(args.reason || match.summary).slice(0, 240),
        carry_lab_handoff: Boolean(args.carry_lab_handoff),
        can_escalate: true
      }
    };
  }

  if (toolName === "build_custom_interface") {
    return {
      tool: "build_custom_interface",
      summary: String(args.quick_answer || "Built a custom interactive view for your job.").slice(0, 240),
      payload: {
        title: String(args.title || "Custom pricing view").slice(0, 80),
        quick_answer: String(args.quick_answer || "").slice(0, 320),
        design_brief: String(args.design_brief || "").slice(0, 1200)
      }
    };
  }

  const pin = args.pin_local && typeof args.pin_local === "object" && isSafeExpr(args.pin_local.pay_expr)
    ? {
        label: String(args.pin_local.label || "Price you saw nearby").slice(0, 60),
        default_value: Number.isFinite(Number(args.pin_local.default_value)) ? Number(args.pin_local.default_value) : 20,
        unit: typeof args.pin_local.unit === "string" ? args.pin_local.unit.slice(0, 20) : "",
        pay_expr: String(args.pin_local.pay_expr).trim(),
        pay_label: String(args.pin_local.pay_label || "What that leaves you").slice(0, 60)
      }
    : null;

  return {
    tool: "honest_note",
    summary: String(args.note || "Noted.").slice(0, 240),
    payload: {
      title: String(args.title || "Quick note").slice(0, 80),
      note: String(args.note || "").slice(0, 600),
      pin_local: pin,
      can_escalate: true
    }
  };
}

/**
 * Strip markdown fences and inject a hard CSP <meta> tag into Gear-2 HTML so
 * generated micro-apps cannot load external scripts, images, or exfiltrate data.
 */
export function hardenCustomHtml(rawHtml) {
  let html = String(rawHtml || "").trim();
  const fence = html.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (fence) html = fence[1].trim();
  if (!/<!doctype html/i.test(html) && !/<html/i.test(html)) {
    html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
  }
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none';"><style>html{height:auto!important;overflow-x:hidden}</style>`;
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>\n${cspMeta}`);
  } else {
    html = html.replace(/<html([^>]*)>/i, `<html$1><head>${cspMeta}</head>`);
  }
  return html.slice(0, 48000);
}

/**
 * Verify Gear-2 HTML is a complete document (not cut off mid-CSS or mid-script).
 */
export function isCompleteCustomHtml(html) {
  if (typeof html !== "string" || html.length < 400) return false;
  return /<body[\s>]/i.test(html)
    && /<\/body>/i.test(html)
    && /<\/html>/i.test(html)
    && /<script[\s>]/i.test(html)
    && /<\/script>/i.test(html);
}
