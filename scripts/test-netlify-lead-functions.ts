/**
 * Netlify lead-function tests (mocked SMTP only — no real mail is sent).
 *
 * Layers covered:
 *  A) The actual Netlify Function handlers (netlify/functions/*.ts) invoked
 *     with v1 events. With CONTEXT=dev + MAIL_TRANSPORT=json, the handlers'
 *     default transporter is nodemailer's in-memory jsonTransport, so the
 *     full handler path runs with zero network delivery.
 *  B) src/utils/leadHandler with an injected mock transporter for the SMTP
 *     failure case and for asserting recipient/replyTo/HTML-escaping.
 *  C) Missing-config behavior with EMAIL_* cleared (503 JSON, no send).
 */
process.env.EMAIL_HOST = "smtp.hostinger.com";
process.env.EMAIL_PORT = "465";
process.env.EMAIL_SECURE = "true";
process.env.EMAIL_USER = "info@dallasfortworthzultys.com";
process.env.EMAIL_PASS = "test-only-not-a-real-password";
process.env.CONTEXT = "dev";
process.env.MAIL_TRANSPORT = "json";

import { handler as sendEmailFn } from "../netlify/functions/send-email";
import { handler as bookFn } from "../netlify/functions/book-consultation";
import { handler as notFoundFn } from "../netlify/functions/api-not-found";
import { handleSendEmail } from "../src/utils/leadHandler";

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`PASS  ${name}${detail ? " — " + detail : ""}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
}

function ev(method: string, payload: unknown, ip: string) {
  return {
    httpMethod: method,
    headers: { "x-forwarded-for": ip, "content-type": "application/json" },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
    isBase64Encoded: false
  };
}

async function main() {
  // A1: valid contact request through the real function
  let r: any = await sendEmailFn(ev("POST", { name: "Test Person", email: "visitor@example.com", phone: "817-555-0100", company: "Acme", message: "Need phones", sourcePage: "/contact" }, "10.0.0.1"));
  let b = JSON.parse(r.body);
  check("A1 valid contact -> 200 JSON success", r.statusCode === 200 && b.success === true && (r.headers["Content-Type"] || "").includes("application/json"));

  // A2: valid quote request (QuotePopup payload shape)
  r = await sendEmailFn(ev("POST", { name: "Quote Person", email: "q@example.com", phone: "817-555-0101", company: "QuoteCo", userCount: "6-20 Users", industry: "Legal", currentSystem: "Current VoIP Provider (Cloud)", subject: "QUICK QUOTE REQUEST: QuoteCo (6-20 users)" }, "10.0.0.2"));
  b = JSON.parse(r.body);
  check("A2 valid quote -> 200 success", r.statusCode === 200 && b.success === true);

  // A3: telephone-only consultation request (HeroAIConciergeCard payload shape)
  r = await bookFn(ev("POST", { serviceType: "Cloud PBX", userCount: "6-20", name: "Phone Only", phone: "817-555-0102", consultationType: "On-site Survey & Live Demo", city: "Dallas / Fort Worth Metroplex" }, "10.0.0.3"));
  b = JSON.parse(r.body);
  check("A3 phone-only consultation -> 200 success + bookingId", r.statusCode === 200 && b.success === true && typeof b.bookingId === "string");
  check("A3b consultation wording says NOT a confirmed appointment", typeof b.message === "string" && /not a confirmed appointment/i.test(b.message), b.message || "");

  // A4: invalid email AND invalid phone -> 400 JSON
  r = await sendEmailFn(ev("POST", { name: "Bad Contact", email: "not-an-email", phone: "12" }, "10.0.0.4"));
  b = JSON.parse(r.body);
  check("A4 invalid email + bad phone -> 400 JSON", r.statusCode === 400 && b.success === false);

  // A5: missing contact info entirely -> 400
  r = await sendEmailFn(ev("POST", { name: "No Contact" }, "10.0.0.5"));
  b = JSON.parse(r.body);
  check("A5 missing contact method -> 400", r.statusCode === 400 && b.success === false);

  // A6: missing name -> 400
  r = await bookFn(ev("POST", { phone: "817-555-0103" }, "10.0.0.6"));
  b = JSON.parse(r.body);
  check("A6 missing name -> 400", r.statusCode === 400 && b.success === false);

  // A7: honeypot -> 400, no success
  r = await sendEmailFn(ev("POST", { name: "Bot", email: "bot@example.com", website: "http://spam.example" }, "10.0.0.7"));
  b = JSON.parse(r.body);
  check("A7 honeypot -> 400 blocked", r.statusCode === 400 && b.success === false);

  // A8: wrong method -> 405 JSON
  r = await sendEmailFn(ev("GET", "", "10.0.0.8"));
  b = JSON.parse(r.body);
  check("A8 GET -> 405 JSON", r.statusCode === 405 && b.success === false);

  // A9: oversized payload -> 413 JSON
  r = await sendEmailFn(ev("POST", { name: "Big", email: "big@example.com", message: "x".repeat(40000) }, "10.0.0.9"));
  b = JSON.parse(r.body);
  check("A9 oversized body -> 413 JSON", r.statusCode === 413 && b.success === false);

  // A10: malformed JSON -> 400 JSON (never HTML)
  r = await sendEmailFn(ev("POST", "{not json", "10.0.0.10"));
  b = JSON.parse(r.body);
  check("A10 malformed JSON -> 400 JSON", r.statusCode === 400 && b.success === false);

  // A11: unknown /api/* -> JSON 404 from api-not-found function
  r = await notFoundFn();
  b = JSON.parse(r.body);
  check("A11 unknown api -> 404 JSON", r.statusCode === 404 && b.success === false && (r.headers["Content-Type"] || "").includes("application/json"));

  // A12: header-injection attempt in name/subject is neutralized (no CRLF reaches subject)
  let captured: any = null;
  const captureTransporter = () => ({ sendMail: async (opts: any) => { captured = opts; return { messageId: "mock" }; } } as any);
  const inj = await handleSendEmail(
    { method: "POST", ip: "10.0.1.1", bodyText: JSON.stringify({ name: "Evil\r\nBcc: victim@example.com", email: "evil@example.com", subject: "Hi\r\nBcc: victim@example.com", message: "<script>alert(1)</script>", to: "attacker@evil.example", recipient: "attacker@evil.example" }) },
    { createTransporter: captureTransporter }
  );
  check("A12 injection payload still handled (200 via mock)", inj.status === 200 && inj.json.success === true);
  check("A12b subject has no CRLF / injected Bcc header", !!captured && !/[\r\n]/.test(captured.subject) && !/^Bcc:/im.test(captured.subject), captured ? captured.subject : "none");
  check("A12c recipient is server-config only (browser 'to' ignored)", !!captured && captured.to === "info@dallasfortworthzultys.com", captured ? captured.to : "none");
  check("A12d replyTo is the validated visitor email", !!captured && captured.replyTo === "evil@example.com");
  check("A12e user content HTML-escaped in email body", !!captured && !captured.html.includes("<script>alert(1)</script>") && captured.html.includes("&lt;script&gt;"));

  // B1: SMTP failure -> 500 JSON, success:false (never false success)
  const failingTransporter = () => ({ sendMail: async () => { throw new Error("connect ECONNREFUSED smtp"); } } as any);
  const failRes = await handleSendEmail(
    { method: "POST", ip: "10.0.2.1", bodyText: JSON.stringify({ name: "Fail Case", email: "fail@example.com" }) },
    { createTransporter: failingTransporter }
  );
  check("B1 SMTP failure -> 500 JSON success:false", failRes.status === 500 && failRes.json.success === false);

  // C1: missing SMTP config -> 503 JSON, no send attempted
  const saved = { ...process.env };
  delete process.env.EMAIL_USER; delete process.env.EMAIL_PASS; delete process.env.EMAIL_HOST;
  const cfgRes = await handleSendEmail(
    { method: "POST", ip: "10.0.3.1", bodyText: JSON.stringify({ name: "Cfg Case", email: "cfg@example.com" }) },
    { createTransporter: captureTransporter }
  );
  check("C1 missing config -> 503 JSON success:false", cfgRes.status === 503 && cfgRes.json.success === false);
  Object.assign(process.env, saved);

  console.log(`\n=== ${pass} PASS / ${fail} FAIL ===`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
