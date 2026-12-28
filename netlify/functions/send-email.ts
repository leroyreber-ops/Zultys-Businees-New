import { handleSendEmail, toLeadRequest, toNetlifyResponse } from "../../src/utils/leadHandler";
import type { NetlifyFunctionEvent } from "../../src/utils/leadHandler";

/**
 * Netlify Function for POST /api/send-email (contact form + quote popup).
 * The public /api/send-email URL is preserved by an exact rewrite in
 * netlify.toml. Server-only: SMTP credentials come from Netlify environment
 * variables via src/utils/mailConfig — never from browser code.
 */
export const handler = async (event: NetlifyFunctionEvent) => {
  const res = await handleSendEmail(toLeadRequest(event));
  return toNetlifyResponse(res);
};
