import { handleBookConsultation, toLeadRequest, toNetlifyResponse } from "../../src/utils/leadHandler";
import type { NetlifyFunctionEvent } from "../../src/utils/leadHandler";

/**
 * Netlify Function for POST /api/book-consultation (concierge consultation
 * requests). The public /api/book-consultation URL is preserved by an exact
 * rewrite in netlify.toml. A submission is a REQUEST — it is not a confirmed
 * calendar appointment until a specialist contacts the visitor.
 */
export const handler = async (event: NetlifyFunctionEvent) => {
  const res = await handleBookConsultation(toLeadRequest(event));
  return toNetlifyResponse(res);
};
