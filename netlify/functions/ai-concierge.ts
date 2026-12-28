import { handleAiConcierge } from "../../src/utils/conciergeHandler";
import { toLeadRequest, toNetlifyResponse } from "../../src/utils/leadHandler";

/**
 * Netlify Function for POST /api/ai-concierge (AI Booking Concierge chat in
 * AIBookingConcierge.tsx and HeroAIConciergeCard.tsx). The public
 * /api/ai-concierge URL is preserved by an exact rewrite in netlify.toml,
 * evaluated before the /api/* JSON-404 fallback.
 *
 * Server-only: the Gemini provider key (GEMINI_API_KEY) is read from Netlify
 * environment variables inside src/utils/conciergeHandler — never from
 * browser code. When the provider is unconfigured or fails, the handler
 * answers through the deterministic verified intent router instead of
 * returning an error to the chat.
 */
export const handler = async (event: Parameters<typeof toLeadRequest>[0]) => {
  const req = toLeadRequest(event);
  const res = await handleAiConcierge({
    method: req.method,
    bodyText: req.bodyText,
    ip: req.ip
  });
  return toNetlifyResponse(res);
};
