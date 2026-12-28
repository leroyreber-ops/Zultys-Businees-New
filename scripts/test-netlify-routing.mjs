/**
 * Netlify-compatible routing harness (local, mocked SMTP via jsonTransport).
 * Implements the /api rewrite rules from netlify.toml IN ORDER, serves dist/
 * statics, then the SPA fallback — and dispatches API traffic to the esbuild
 * bundles of the real Netlify Functions (same bundler Netlify uses).
 * Run AFTER `npm run build` and bundling the functions to /tmp/zultys-fns.
 */
import http from "http";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

process.env.EMAIL_HOST = "smtp.hostinger.com";
process.env.EMAIL_PORT = "465";
process.env.EMAIL_SECURE = "true";
process.env.EMAIL_USER = "info@dallasfortworthzultys.com";
process.env.EMAIL_PASS = "test-only-not-a-real-password";
process.env.CONTEXT = "dev";
process.env.MAIL_TRANSPORT = "json";

const require = createRequire(import.meta.url);
const fns = {
  "send-email": require("/tmp/zultys-fns/send-email.cjs").handler,
  "book-consultation": require("/tmp/zultys-fns/book-consultation.cjs").handler,
  "ai-concierge": require("/tmp/zultys-fns/ai-concierge.cjs").handler,
  "api-not-found": require("/tmp/zultys-fns/api-not-found.cjs").handler
};
const DIST = path.resolve(process.env.HOME, "workspace/seo/zultys-overhaul-2026-12-27/work/dist");

// netlify.toml redirect evaluation order (API rules precede the SPA fallback)
function routeApi(pathname) {
  if (pathname === "/api/send-email") return "send-email";
  if (pathname === "/api/book-consultation") return "book-consultation";
  if (pathname === "/api/ai-concierge") return "ai-concierge";
  if (pathname.startsWith("/api/")) return "api-not-found";
  return null;
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".xml": "application/xml", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const apiFn = routeApi(url.pathname);
  if (apiFn) {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", async () => {
      const out = await fns[apiFn]({
        httpMethod: req.method,
        headers: req.headers,
        body: Buffer.concat(chunks).toString("utf8"),
        isBase64Encoded: false
      });
      res.writeHead(out.statusCode, out.headers || {});
      res.end(out.body);
    });
    return;
  }
  // static file, then SPA fallback (mirrors /* -> /index.html 200)
  let file = path.join(DIST, url.pathname);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const idx = path.join(file, "index.html");
    file = fs.existsSync(idx) ? idx : path.join(DIST, "index.html");
  }
  const ext = path.extname(file);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

let pass = 0, fail = 0;
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`PASS  ${name}${detail ? " — " + detail : ""}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
}

async function post(p, payload, ip) {
  return fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(payload) });
}

// R1: valid contact through routing + bundled function
let resp = await post("/api/send-email", { name: "Route Test", email: "route@example.com", message: "hi" }, "192.0.2.1");
let data = await resp.json().catch(() => null);
check("R1 POST /api/send-email valid -> 200 JSON success (not HTML)", resp.status === 200 && data?.success === true && (resp.headers.get("content-type") || "").includes("json"));

// R2: invalid payload -> JSON 400, not the HTML 404 page
resp = await post("/api/send-email", { name: "X", email: "bad", phone: "1" }, "192.0.2.2");
data = await resp.json().catch(() => null);
check("R2 POST /api/send-email invalid -> 400 JSON", resp.status === 400 && data?.success === false);

// R3: valid phone-only consultation through routing
resp = await post("/api/book-consultation", { name: "Route Book", phone: "817-555-0110", serviceType: "Cloud PBX", userCount: "6-20" }, "192.0.2.3");
data = await resp.json().catch(() => null);
check("R3 POST /api/book-consultation phone-only -> 200 JSON + bookingId", resp.status === 200 && data?.success === true && !!data?.bookingId);

// R4: ai-concierge is a real function now -> 200 JSON with a routed reply
// (no GEMINI_API_KEY in this harness, so the deterministic router answers).
delete process.env.GEMINI_API_KEY;
resp = await fetch(base + "/api/ai-concierge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "Cost for 15 users?" }) });
let ct = resp.headers.get("content-type") || "";
data = await resp.json().catch(() => null);
check("R4 POST /api/ai-concierge -> 200 JSON reply, no price estimates", resp.status === 200 && data?.success === true && typeof data?.reply === "string" && !/\$\s?\d/.test(data.reply) && (ct.includes("json")), ct);

// R4b: unknown API path -> JSON 404 (key regression: was HTML 404 page)
resp = await fetch(base + "/api/definitely-not-a-route", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
ct = resp.headers.get("content-type") || "";
data = await resp.json().catch(() => null);
check("R4b POST /api/unknown -> 404 JSON not HTML", resp.status === 404 && data?.success === false && ct.includes("json"), ct);

// R5: GET on a lead endpoint -> 405 JSON
resp = await fetch(base + "/api/send-email");
data = await resp.json().catch(() => null);
check("R5 GET /api/send-email -> 405 JSON", resp.status === 405 && data?.success === false);

// R6: homepage still serves HTML 200
resp = await fetch(base + "/");
const homeHtml = await resp.text();
check("R6 GET / -> 200 HTML with new title", resp.status === 200 && homeHtml.includes("Business Phone Systems Dallas"), homeHtml.match(/<title>([^<]*)<\/title>/)?.[1] || "");

// R7: a prerendered inner page still serves
resp = await fetch(base + "/contact");
check("R7 GET /contact -> 200 HTML", resp.status === 200 && (resp.headers.get("content-type") || "").includes("html"));

// R8: sitemap intact (125 URLs, no lastmod)
resp = await fetch(base + "/sitemap.xml");
const sm = await resp.text();
const locs = (sm.match(/<loc>/g) || []).length;
check("R8 sitemap 125 URLs / 0 lastmod", locs === 125 && !sm.includes("lastmod"), `${locs} locs`);

console.log(`\n=== ROUTING: ${pass} PASS / ${fail} FAIL ===`);
server.close();
process.exit(fail ? 1 : 0);
