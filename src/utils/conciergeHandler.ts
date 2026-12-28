import { routeConciergeIntent } from "./conciergeRouter";
import { checkLeadRateLimit } from "./mailConfig";

/**
 * SERVER-ONLY handler for POST /api/ai-concierge, shared by the Netlify
 * Function in netlify/functions/ai-concierge.ts. Ported from the Express
 * handler in server.ts so production behavior matches: the same Gemini
 * provider configuration (GEMINI_API_KEY, model gemini-3.7-flash), the same
 * system instruction and verified business knowledge, and the same
 * deterministic intent router (src/utils/conciergeRouter) that constrains
 * every reply to verified answers and allowlisted destination actions.
 *
 * Provider failures (or a missing GEMINI_API_KEY) degrade to the
 * deterministic router's verified guidance — the chat never returns a dead
 * or empty response, and no prices are ever invented: pricing answers are
 * cost factors plus quote/contact actions only.
 *
 * Never import this module from browser code: it reads the provider API key
 * from server-side environment variables only.
 */

export interface ConciergeRequest {
  method: string;
  /** Raw request body text (unparsed). */
  bodyText: string;
  /** Best-effort client IP for the (best-effort) in-memory rate limiter. */
  ip: string;
}

export interface ConciergeResponse {
  status: number;
  json: Record<string, unknown>;
}

export interface ConciergeDeps {
  /**
   * Override for tests; defaults to the real Gemini provider call.
   * Receives the sanitized inputs and returns the provider's raw reply text.
   */
  generateReply?: (input: {
    message: string;
    conversationHistory: unknown;
    contextPage: string;
  }) => Promise<string>;
}

const MAX_BODY_BYTES = 32768;
const BUSINESS_PHONE = "817-231-2962";

// System instruction copied verbatim from the /api/ai-concierge handler in
// server.ts (verified business knowledge + no-invented-prices rule).
const SYSTEM_INSTRUCTION = `You are the official Senior Solutions Architect & AI Booking Concierge for DallasFortWorthZultys.com (an authorized Zultys telecommunications and business phone systems provider in Dallas–Fort Worth).

YOUR MISSION:
Provide concise, factual information on Zultys Cloud PBX, On-Premise IP-PBX, UCaaS, Contact Centers, and Microsoft Teams integration across Dallas–Fort Worth.
NEVER generate or invent destination URLs or Markdown links. Navigation is handled exclusively by verified system action buttons.
State that solution details and exact pricing are confirmed by a DFW Zultys specialist. NEVER quote prices, price ranges, monthly rates, savings percentages, or competitor comparisons — pricing depends on users, phones, licenses, installation, and term, and is provided only in an itemized quote.

KNOWLEDGE FACTS:
1. Contact Details: Direct phone/text: 817-231-2962 | Email: info@dallasfortworthzultys.com | Address: 2203 8th Ave, Fort Worth, TX 76110 | Office hours: Mon–Fri 8 AM–5 PM CT, with 24/7 emergency support for existing clients | Local DFW field service across North Texas.
2. Cloud PBX: Fully managed hosted business phone system with no on-site PBX server to maintain. Pricing is by itemized quote only (see instruction above).
3. On-Premise & Hybrid IP-PBX (MX250 up to 500 users / MX-SE up to 50 users): on-premise control with local survivability; licensing depends on configuration.
4. Unified Communications: ZAC desktop softphone, mobile app, chat, video, presence.
5. Contact Center: Skills-based ACD routing, supervisor whisper/barge-in, call recording, live dashboards.
6. Microsoft Teams: Direct routing integration connecting Teams clients to Zultys enterprise PBX dial tone.
7. Local Support: Local technician dispatch across Dallas, Fort Worth, Arlington, Plano, and surrounding counties; 24/7 emergency support for existing clients.
8. Free Assessment: Comprehensive telecom bill audit and on-site network QoS inspection.`;

// Best-effort provider cooldown after a failure (mirrors the pattern used by
// the other Gemini call sites in server.ts). In-memory only: it lives in one
// function instance and is NOT a reliable distributed control.
let geminiDisabledUntil = 0;

// Sanitized provider-error classification for server-side logs ONLY.
// Returns a coarse class + HTTP status when the SDK provides one. Never
// includes key material, authorization headers, message contents, or the
// provider's raw error text, and is never returned in API responses.
function classifyProviderError(err: any): { cls: string; status: string } {
  const status = typeof err?.status === "number" ? err.status : undefined;
  const msg = String(err?.message || err || "");
  if (/not configured/i.test(msg)) return { cls: "missing_key", status: "none" };
  if (/cooldown/i.test(msg)) return { cls: "cooldown", status: "none" };
  if (status === 400 && /api key/i.test(msg)) return { cls: "auth_invalid_key", status: "400" };
  if (status === 401 || status === 403) return { cls: "auth_permission", status: String(status) };
  if (status === 404) return { cls: "model_unavailable", status: "404" };
  if (status === 429) return { cls: "quota_rate_limit", status: "429" };
  if (status !== undefined) return { cls: "provider_http", status: String(status) };
  if (/timeout|timed out|abort/i.test(msg)) return { cls: "timeout", status: "none" };
  if (/fetch|network|econn|enotfound|socket/i.test(msg)) return { cls: "network", status: "none" };
  return { cls: "unknown", status: "none" };
}

function logProviderFallback(err: any): void {
  const { cls, status } = classifyProviderError(err);
  console.warn(`[ai-concierge] provider_fallback class=${cls} status=${status}`);
}

async function defaultGenerateReply(input: {
  message: string;
  conversationHistory: unknown;
  contextPage: string;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  if (Date.now() < geminiDisabledUntil) {
    throw new Error("Gemini provider is in a short failure cooldown");
  }

  // Loaded dynamically so deterministic-only invocations (and tests) never
  // pay the provider SDK import cost.
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });

  const contents: any[] = [];
  if (Array.isArray(input.conversationHistory)) {
    input.conversationHistory.slice(-6).forEach((item: any) => {
      if (item.role && item.text) {
        contents.push({
          role: item.role === "user" ? "user" : "model",
          parts: [{ text: String(item.text).slice(0, 400).replace(/[<>]/g, "") }]
        });
      }
    });
  }

  const userPrompt = input.contextPage
    ? `[Visitor browsing page: ${String(input.contextPage).slice(0, 100)}]\nUser Question: ${input.message}`
    : input.message;

  contents.push({
    role: "user",
    parts: [{ text: userPrompt }]
  });

  const response = await ai.models.generateContent({
    model: "gemini-3.7-flash",
    contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.5,
      // 1000 (was 500): Gemini Flash thinking tokens count against the
      // output budget, and a 500-token cap could starve the visible reply
      // and return empty text despite a successful provider call.
      maxOutputTokens: 1000
    }
  });

  const text = response.text || "";
  // Strip any accidental markdown URLs from AI output to prevent hallucinated links
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

function json(status: number, body: Record<string, unknown>): ConciergeResponse {
  return { status, json: body };
}

export async function handleAiConcierge(
  req: ConciergeRequest,
  deps: ConciergeDeps = {}
): Promise<ConciergeResponse> {
  if (req.method !== "POST") {
    return json(405, {
      success: false,
      error: "Method not allowed. Please use the chat on our website or call us at " + BUSINESS_PHONE + ".",
      fallbackPhone: BUSINESS_PHONE
    });
  }

  if (req.bodyText && Buffer.byteLength(req.bodyText, "utf8") > MAX_BODY_BYTES) {
    return json(413, {
      success: false,
      error: "Message is too large. Please shorten it or call us at " + BUSINESS_PHONE + ".",
      fallbackPhone: BUSINESS_PHONE
    });
  }

  let payload: Record<string, any>;
  try {
    const parsed = req.bodyText ? JSON.parse(req.bodyText) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    payload = parsed as Record<string, any>;
  } catch {
    return json(400, {
      success: false,
      error: "We could not read your message. Please try again or call us at " + BUSINESS_PHONE + ".",
      fallbackPhone: BUSINESS_PHONE
    });
  }

  // Best-effort in-memory rate limiting: 30 requests per minute per IP
  // (same limit as the Express handler). NOTE: this counter lives in one
  // function instance and is NOT a reliable distributed rate limit across
  // serverless instances.
  const rateCheck = checkLeadRateLimit(req.ip || "unknown", "/api/ai-concierge", 30, 60000);
  if (!rateCheck.allowed) {
    return json(429, {
      success: false,
      error: "Too many requests. Please wait a minute or call our dispatch desk directly at " + BUSINESS_PHONE + ".",
      fallbackPhone: BUSINESS_PHONE
    });
  }

  const { message, conversationHistory = [], contextPage = "" } = payload;

  if (!message || typeof message !== "string") {
    return json(400, {
      success: false,
      error: "Message is required"
    });
  }

  // Sanitize input: limit length and strip dangerous characters (server parity).
  const sanitizedMessage = message.slice(0, 500).replace(/[<>]/g, "").trim();

  try {
    // Check if the Gemini provider is configured and active. Any provider
    // problem (missing key, API error, cooldown) leaves rawAiReply empty and
    // the deterministic router below answers with verified guidance instead.
    let rawAiReply = "";
    let isAiGrounded = false;

    if (process.env.GEMINI_API_KEY) {
      try {
        rawAiReply = await (deps.generateReply || defaultGenerateReply)({
          message: sanitizedMessage,
          conversationHistory,
          contextPage: typeof contextPage === "string" ? contextPage : ""
        });
        isAiGrounded = Boolean(rawAiReply);
        if (!isAiGrounded) {
          // Provider call completed but returned no usable text. Logged
          // distinctly (sanitized) so this is not confused with a missing
          // key or an HTTP provider failure in the function logs.
          console.warn("[ai-concierge] provider_fallback class=empty_response status=none");
        }
      } catch (providerError: any) {
        geminiDisabledUntil = Date.now() + 5 * 60 * 1000;
        // Sanitized log only: error class + HTTP status. The raw provider
        // error (which can echo request details) is never logged or returned.
        logProviderFallback(providerError);
        rawAiReply = "";
        isAiGrounded = false;
      }
    } else {
      // Deterministic-only mode: no provider key is configured for this
      // function instance, so Gemini is intentionally not called.
      console.warn("[ai-concierge] provider_skipped class=missing_key status=none");
    }

    // Deterministically route intent and ensure strictly verified canonical actions.
    const routeResult = routeConciergeIntent(sanitizedMessage, rawAiReply || undefined);

    return json(200, {
      success: true,
      reply: routeResult.verifiedAnswer,
      intent: routeResult.intent,
      intentLabel: routeResult.intentLabel,
      actions: routeResult.actions,
      fallback: routeResult.fallback,
      disclosure: routeResult.disclosure,
      aiGrounded: isAiGrounded,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    // Last-resort guard: never return a dead/empty chat response. If even the
    // deterministic router failed, surface an honest JSON error with the
    // phone fallback instead of a false success.
    console.error("Error in /api/ai-concierge:", error?.message || error);
    try {
      const routeResult = routeConciergeIntent(sanitizedMessage);
      return json(200, {
        success: true,
        reply: routeResult.verifiedAnswer,
        intent: routeResult.intent,
        intentLabel: routeResult.intentLabel,
        actions: routeResult.actions,
        fallback: routeResult.fallback,
        disclosure: routeResult.disclosure,
        aiGrounded: false,
        timestamp: new Date().toISOString()
      });
    } catch {
      return json(500, {
        success: false,
        error: "Failed to process concierge request. Please call us at " + BUSINESS_PHONE + ".",
        fallbackPhone: BUSINESS_PHONE
      });
    }
  }
}
