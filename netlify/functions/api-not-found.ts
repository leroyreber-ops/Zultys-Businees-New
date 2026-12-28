import { handleApiNotFound, toNetlifyResponse } from "../../src/utils/leadHandler";

/**
 * Catch-all for unknown /api/* paths (reached via the /api/* rewrite in
 * netlify.toml, after the two exact lead-endpoint rewrites). Always returns
 * a JSON 404 — API paths must never fall through to the SPA HTML fallback.
 */
export const handler = async () => {
  return toNetlifyResponse(handleApiNotFound());
};
