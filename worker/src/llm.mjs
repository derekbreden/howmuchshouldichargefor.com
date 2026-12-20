// LLM calls for the 5-tool router (Gemini 3.5 Flash + Claude Haiku fallback)
// and Gear-2 bespoke interface generator (Claude Sonnet 5.5 + Gemini Flash fallback).

import {
  LIVE_CALCULATORS,
  ROUTER_SYSTEM_PROMPT,
  GEMINI_TOOL_DECLARATIONS,
  CUSTOM_UI_SYSTEM_PROMPT,
  validateToolCall,
  hardenCustomHtml,
  isCompleteCustomHtml
} from "./tools.mjs";

// Conservative USD per 1M tokens for daily circuit-breaker accounting
const PRICING = {
  "gemini-3.5-flash-lite": { in: 0.15, out: 0.60 },
  "gemini-3.5-flash": { in: 0.30, out: 2.50 },
  "claude-haiku-5-5": { in: 1.00, out: 5.00 },
  "claude-sonnet-5-5": { in: 3.00, out: 15.00 }
};

export function estimateCostUsd(model, inTok, outTok) {
  const rate = PRICING[model] || { in: 1.5, out: 6.0 };
  return ((Math.max(0, inTok) * rate.in) + (Math.max(0, outTok) * rate.out)) / 1_000_000;
}

function buildRouterUserMessage(req) {
  const catalog = LIVE_CALCULATORS.map((c) => `- ${c.slug}: ${c.summary}`).join("\n");
  const history = Array.isArray(req.history) && req.history.length
    ? `\nPrior bottom-bar turns in this visit:\n${req.history.slice(-4).map((h, i) => `${i + 1}. User: "${h.prompt}" -> ${h.tool}: ${h.summary}`).join("\n")}\n`
    : "";
  const trail = Array.isArray(req.pre_trail) && req.pre_trail.length
    ? req.pre_trail.slice(-12).map((e) => `${e.a}:${e.v}`).join(" -> ")
    : "just arrived";
  return [
    `Current page: /${req.page.slug} (${req.page.title || req.page.slug})`,
    `Device: ${req.page.viewport?.kind || "desktop"} (${req.page.viewport?.w || 1280}x${req.page.viewport?.h || 800})`,
    `Visitor's recent actions before typing: ${trail}`,
    `Current calculator summary: ${req.state?.summary || "(empty / index)"}`,
    `Available live host variables (reference as host.<key> in formulas): ${JSON.stringify(req.state?.vars || {})}`,
    `Patchable host fields: ${JSON.stringify(req.patchable_fields || [])}`,
    `Live calculators on howmuchshouldichargefor.com:\n${catalog}`,
    history,
    req.mode === "custom_interface"
      ? `The visitor explicitly asked for a bespoke custom layout. Call build_custom_interface directly for: "${req.prompt}"`
      : `Visitor typed: "${req.prompt}"`
  ].join("\n");
}

function toAnthropicTools(decls) {
  const mapSchema = (s) => {
    if (!s || typeof s !== "object") return s;
    const out = { ...s };
    if (typeof out.type === "string") out.type = out.type.toLowerCase();
    if (out.properties) {
      out.properties = Object.fromEntries(Object.entries(out.properties).map(([k, v]) => [k, mapSchema(v)]));
    }
    if (out.items) out.items = mapSchema(out.items);
    return out;
  };
  return decls.map((d) => ({
    name: d.name,
    description: d.description,
    input_schema: mapSchema(d.parameters)
  }));
}

async function callGeminiRouter(env, userMsg) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const body = {
    systemInstruction: { parts: [{ text: ROUTER_SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: userMsg }] }],
    tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
    toolConfig: { functionCallingConfig: { mode: "ANY" } },
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1600,
      thinkingConfig: { thinkingLevel: "MINIMAL" }
    }
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const fnPart = parts.find((p) => p.functionCall);
  const inTok = data?.usageMetadata?.promptTokenCount || 0;
  const outTok = data?.usageMetadata?.candidatesTokenCount || 0;
  if (!fnPart) {
    const text = parts.map((p) => p.text || "").join(" ").trim();
    return {
      model,
      toolName: "honest_note",
      rawArgs: { title: "Quick note", note: text || "Try adding a few specific numbers so I can adapt the calculation." },
      inTok,
      outTok
    };
  }
  return {
    model,
    toolName: fnPart.functionCall.name,
    rawArgs: fnPart.functionCall.args || {},
    inTok,
    outTok
  };
}

async function callAnthropicRouter(env, userMsg) {
  const model = env.CLAUDE_FAST_MODEL || "claude-haiku-5-5";
  const thinking = model.includes("haiku") ? { type: "disabled" } : { type: "between_tools" };
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model,
      max_tokens: 1800,
      thinking,
      system: ROUTER_SYSTEM_PROMPT,
      tools: toAnthropicTools(GEMINI_TOOL_DECLARATIONS),
      tool_choice: { type: "any" },
      messages: [{ role: "user", content: userMsg }]
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Anthropic ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const block = (data.content || []).find((b) => b.type === "tool_use");
  const inTok = data?.usage?.input_tokens || 0;
  const outTok = data?.usage?.output_tokens || 0;
  if (!block) {
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join(" ").trim();
    return {
      model,
      toolName: "honest_note",
      rawArgs: { title: "Quick note", note: text || "Tell me one number or detail from your job and I can adapt the view." },
      inTok,
      outTok
    };
  }
  return {
    model,
    toolName: block.name,
    rawArgs: block.input || {},
    inTok,
    outTok
  };
}

async function generateCustomHtml(env, req, spec) {
  const prompt = [
    `Build a bespoke interactive HTML calculator for: "${req.prompt}"`,
    `Title: ${spec.title}`,
    `Quick answer already shown above the tool: ${spec.quick_answer}`,
    `Design brief: ${spec.design_brief}`,
    `Starting page: /${req.page.slug} (${req.page.title || req.page.slug})`,
    `Current live numbers from the page (seed your controls with these!): ${JSON.stringify(req.state?.vars || {})}`,
    `Viewport width: ${req.page.viewport?.w || 1280}px (must work cleanly at both 360px phone and 960px desktop with zero horizontal overflow).`
  ].join("\n\n");

  if (env.ANTHROPIC_API_KEY) {
    const model = env.CLAUDE_CUSTOM_MODEL || "claude-sonnet-5-5";
    const thinking = model.includes("haiku") ? { type: "disabled" } : { type: "between_tools" };
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        thinking,
        system: CUSTOM_UI_SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }]
      })
    });
    if (res.ok) {
      const data = await res.json();
      const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
      const html = hardenCustomHtml(text);
      if (data.stop_reason !== "max_tokens" && isCompleteCustomHtml(html)) {
        return {
          model,
          html,
          inTok: data?.usage?.input_tokens || 0,
          outTok: data?.usage?.output_tokens || 0
        };
      }
    }
  }

  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: CUSTOM_UI_SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: "MINIMAL" } }
      })
    });
    if (res.ok) {
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n");
      const html = hardenCustomHtml(text);
      if (isCompleteCustomHtml(html)) {
        return {
          model,
          html,
          inTok: data?.usageMetadata?.promptTokenCount || 0,
          outTok: data?.usageMetadata?.candidatesTokenCount || 0
        };
      }
    }
  }

  throw new Error("No LLM provider succeeded for custom interface generation.");
}

export async function runToolbelt(env, req, allowCustom = true) {
  const t0 = Date.now();
  const userMsg = buildRouterUserMessage(req);
  let routerOut;
  try {
    // Prefer Claude Haiku 5.5 (~1–2s tool calls) with Gemini Flash Lite MINIMAL fallback
    if (env.ANTHROPIC_API_KEY) routerOut = await callAnthropicRouter(env, userMsg);
    else if (env.GEMINI_API_KEY) routerOut = await callGeminiRouter(env, userMsg);
    else throw new Error("No LLM API key configured.");
  } catch (err) {
    if (env.ANTHROPIC_API_KEY && env.GEMINI_API_KEY) {
      routerOut = await callGeminiRouter(env, userMsg);
    } else {
      throw err;
    }
  }

  let totalIn = routerOut.inTok;
  let totalOut = routerOut.outTok;
  let totalCost = estimateCostUsd(routerOut.model, routerOut.inTok, routerOut.outTok);
  let usedModel = routerOut.model;

  const validated = validateToolCall(routerOut.toolName, routerOut.rawArgs, req.patchable_fields);

  if (validated.tool === "build_custom_interface") {
    if (!allowCustom) {
      return {
        tool: "honest_note",
        summary: validated.payload.quick_answer || "Custom layouts are rate-limited right now — your note is saved.",
        payload: {
          title: validated.payload.title || "Custom layout limit reached",
          note: `${validated.payload.quick_answer || ""} (Custom full-layout builds pause briefly after a few tries per hour; try a quick adjustment or check back shortly.)`.trim(),
          can_escalate: false
        },
        model: usedModel,
        latency_ms: Date.now() - t0,
        inTok: totalIn,
        outTok: totalOut,
        est_cost_usd: totalCost
      };
    }
    const built = await generateCustomHtml(env, req, validated.payload);
    totalIn += built.inTok;
    totalOut += built.outTok;
    totalCost += estimateCostUsd(built.model, built.inTok, built.outTok);
    usedModel = `${usedModel} -> ${built.model}`;
    return {
      tool: "build_custom_interface",
      summary: validated.payload.quick_answer || validated.summary,
      payload: {
        title: validated.payload.title,
        quick_answer: validated.payload.quick_answer,
        html: built.html
      },
      model: usedModel,
      latency_ms: Date.now() - t0,
      inTok: totalIn,
      outTok: totalOut,
      est_cost_usd: totalCost
    };
  }

  return {
    tool: validated.tool,
    summary: validated.summary,
    payload: validated.payload,
    model: usedModel,
    latency_ms: Date.now() - t0,
    inTok: totalIn,
    outTok: totalOut,
    est_cost_usd: totalCost
  };
}
