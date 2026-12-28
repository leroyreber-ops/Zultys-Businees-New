import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import {
  createMailTransporter,
  getMailConfig,
  getRecipientEmail,
  validateEmail,
  validatePhone,
  sanitizeHeader,
  sanitizeText,
  escapeHtml,
  isHoneypotTriggered,
  checkLeadRateLimit,
  logSafeMailError
} from "./mailConfig";

/**
 * SERVER-ONLY lead-submission handlers shared by the Netlify Functions
 * (netlify/functions/send-email.ts, netlify/functions/book-consultation.ts).
 * Ported from the Express handlers in server.ts so production behavior,
 * validation, and messages match the frontend's existing /api/... payloads.
 *
 * Never import this module from browser code: it reads SMTP credentials
 * from server-side environment variables via mailConfig.
 */

export interface LeadRequest {
  method: string;
  /** Raw request body text (unparsed). */
  bodyText: string;
  /** Best-effort client IP for the (best-effort) in-memory rate limiter. */
  ip: string;
}

export interface LeadResponse {
  status: number;
  json: Record<string, unknown>;
}

export interface LeadHandlerDeps {
  /** Override for tests; defaults to the real Hostinger SMTP transporter. */
  createTransporter?: () => Transporter;
}

const MAX_BODY_BYTES = 32768;
const BUSINESS_PHONE = "817-231-2962";

function json(status: number, body: Record<string, unknown>): LeadResponse {
  return { status, json: body };
}

/**
 * Default transporter factory.
 * MAIL_TRANSPORT=json is honored ONLY outside production (CONTEXT !==
 * "production") so local / Netlify-Dev tests can exercise the full handler
 * path through nodemailer's in-memory jsonTransport without any network
 * delivery. It can never activate in a production deploy context.
 */
function defaultTransporter(): Transporter {
  if (process.env.MAIL_TRANSPORT === "json" && process.env.CONTEXT !== "production") {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  return createMailTransporter();
}

interface ParsedBody {
  ok: boolean;
  body?: Record<string, any>;
  response?: LeadResponse;
}

function parseRequest(req: LeadRequest, endpoint: string): ParsedBody {
  if (req.method !== "POST") {
    return {
      ok: false,
      response: json(405, {
        success: false,
        error: "Method not allowed. Please use the form on our website or call us at " + BUSINESS_PHONE + "."
      })
    };
  }
  if (req.bodyText && Buffer.byteLength(req.bodyText, "utf8") > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: json(413, {
        success: false,
        error: "Submission is too large. Please shorten your message or call us at " + BUSINESS_PHONE + "."
      })
    };
  }
  try {
    const parsed = req.bodyText ? JSON.parse(req.bodyText) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    return { ok: true, body: parsed as Record<string, any> };
  } catch {
    logSafeMailError(endpoint, "E_BAD_JSON", "Request body was not valid JSON");
    return {
      ok: false,
      response: json(400, {
        success: false,
        error: "We could not read your submission. Please try again or call us at " + BUSINESS_PHONE + "."
      })
    };
  }
}

function preflight(req: LeadRequest, endpoint: string): ParsedBody {
  const parsed = parseRequest(req, endpoint);
  if (!parsed.ok) return parsed;

  // Best-effort in-memory rate limiting: 10 requests per 10 minutes per IP.
  // NOTE: this counter lives in one function instance and is NOT a reliable
  // distributed rate limit across serverless instances.
  const rateCheck = checkLeadRateLimit(req.ip || "unknown", endpoint, 10, 600000);
  if (!rateCheck.allowed) {
    logSafeMailError(endpoint, "E_RATE_LIMIT", "Too many submission attempts from IP", { ip: req.ip || "unknown" });
    return {
      ok: false,
      response: json(429, {
        success: false,
        error: "Too many submission attempts. Please wait a few minutes or call us directly at " + BUSINESS_PHONE + "."
      })
    };
  }

  if (isHoneypotTriggered(parsed.body)) {
    logSafeMailError(endpoint, "E_HONEYPOT", "Honeypot field triggered");
    return {
      ok: false,
      response: json(400, {
        success: false,
        error: "Automated submission detected and blocked."
      })
    };
  }

  return parsed;
}

function configGate(endpoint: string, offlineMessage: string): LeadResponse | null {
  const mailConfig = getMailConfig();
  if (!mailConfig.isConfigured) {
    logSafeMailError(endpoint, "E_SMTP_NOT_CONFIGURED", "SMTP credentials missing", {
      missing: mailConfig.missingVars.join(",")
    });
    return json(503, { success: false, error: offlineMessage });
  }
  return null;
}

/** POST /api/send-email — contact form + quote popup payloads. */
export async function handleSendEmail(req: LeadRequest, deps: LeadHandlerDeps = {}): Promise<LeadResponse> {
  const endpoint = "/api/send-email";
  const parsed = preflight(req, endpoint);
  if (!parsed.ok || !parsed.body) return parsed.response as LeadResponse;
  const body = parsed.body;

  const {
    name, email, phone, company, message, subject,
    userCount, industry, currentSystem, service,
    companySize, timeline, sourcePage
  } = body;

  const cleanName = sanitizeHeader(name, 80);
  if (!cleanName) {
    return json(400, { success: false, error: "Please provide your name." });
  }

  // Require at least ONE valid contact method (email or phone).
  const hasValidEmail = validateEmail(email);
  const hasValidPhone = validatePhone(phone);
  if (!hasValidEmail && !hasValidPhone) {
    return json(400, {
      success: false,
      error: "Please provide at least one valid contact method (email address or phone number) so our team can reach you."
    });
  }

  const cleanEmail = hasValidEmail ? (email as string).trim() : "";
  const cleanPhone = hasValidPhone ? (phone as string).trim() : sanitizeHeader(phone, 30);
  const cleanCompany = sanitizeHeader(company, 100);
  const cleanUserCount = sanitizeHeader(userCount || companySize, 50);
  const cleanIndustry = sanitizeHeader(industry, 50);
  const cleanSystem = sanitizeHeader(currentSystem, 50);
  const cleanService = sanitizeHeader(service, 80);
  const cleanTimeline = sanitizeHeader(timeline, 50);
  const cleanSource = sanitizeHeader(sourcePage, 150) || "/contact";
  const cleanMessage = sanitizeText(message, 4000);

  const isQuote = Boolean(cleanUserCount || cleanIndustry || cleanSystem || /quote/i.test(subject || "") || /quote/i.test(cleanService));
  const defaultSubject = isQuote
    ? `QUOTE REQUEST: ${cleanCompany || cleanName} (${cleanUserCount || "Business Phone"})`
    : `CONTACT MESSAGE: ${cleanCompany || cleanName}`;
  const cleanSubject = sanitizeHeader(subject, 120) || defaultSubject;

  const gate = configGate(endpoint, "Our messaging system is temporarily offline for maintenance. Please call us directly at " + BUSINESS_PHONE + " for immediate assistance.");
  if (gate) return gate;

  const mailConfig = getMailConfig();
  const recipient = getRecipientEmail(isQuote ? "quote" : "contact");

  // All user content is HTML-escaped before it enters the email body.
  const e = escapeHtml;
  const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
            <h2 style="margin: 0; font-size: 20px;">${isQuote ? "💼 New Quote Request" : "📨 New Contact Message"}</h2>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #94a3b8;">Dallas Fort Worth Zultys Lead Router</p>
          </div>
          <div style="padding: 24px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 140px; color: #64748b;">Full Name:</td><td style="padding: 8px 0; font-weight: bold;">${e(cleanName)}</td></tr>
              ${cleanEmail ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Email Address:</td><td style="padding: 8px 0;"><a href="mailto:${e(cleanEmail)}" style="color: #00872e; font-weight: bold;">${e(cleanEmail)}</a></td></tr>` : ""}
              ${cleanPhone ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Phone Number:</td><td style="padding: 8px 0;"><a href="tel:${e(cleanPhone)}" style="color: #00872e; font-weight: bold;">${e(cleanPhone)}</a></td></tr>` : ""}
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Company:</td><td style="padding: 8px 0;">${e(cleanCompany) || "Not specified"}</td></tr>
              ${cleanService ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Service Needed:</td><td style="padding: 8px 0;">${e(cleanService)}</td></tr>` : ""}
              ${cleanUserCount ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Extensions / Users:</td><td style="padding: 8px 0;">${e(cleanUserCount)}</td></tr>` : ""}
              ${cleanIndustry ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Industry:</td><td style="padding: 8px 0;">${e(cleanIndustry)}</td></tr>` : ""}
              ${cleanSystem ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Current System:</td><td style="padding: 8px 0;">${e(cleanSystem)}</td></tr>` : ""}
              ${cleanTimeline ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Timeline:</td><td style="padding: 8px 0;">${e(cleanTimeline)}</td></tr>` : ""}
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Source Page:</td><td style="padding: 8px 0; font-size: 12px; color: #64748b;">${e(cleanSource)}</td></tr>
            </table>
            <div style="margin-top: 20px; padding: 16px; background-color: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0;">
              <h4 style="margin: 0 0 8px 0; font-size: 14px; color: #334155;">Customer Message / Notes:</h4>
              <p style="margin: 0; font-size: 14px; white-space: pre-wrap; color: #1e293b;">${e(cleanMessage) || "No extra notes provided."}</p>
            </div>
          </div>
          <div style="background-color: #f1f5f9; padding: 12px 24px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
            Direct Telecom Specialist Hotline: (817) 231-2962 • DFW Metroplex
          </div>
        </div>
      `;

  try {
    const transporter = (deps.createTransporter || defaultTransporter)();
    // Success is reported ONLY after the mail provider accepts the message
    // (sendMail resolves). SMTP acceptance does not prove inbox delivery.
    await transporter.sendMail({
      from: mailConfig.from,
      to: recipient,
      replyTo: hasValidEmail ? cleanEmail : mailConfig.user || recipient,
      subject: cleanSubject,
      html: emailHtml
    });
    console.log(`[MAIL_SENT] endpoint=${endpoint} hasEmail=${hasValidEmail} hasPhone=${hasValidPhone}`);
    return json(200, {
      success: true,
      message: "Your message has been sent successfully. A DFW specialist will follow up shortly."
    });
  } catch (error: any) {
    logSafeMailError(endpoint, "E_SMTP_DISPATCH_FAILED", error, { recipientDomain: recipient.split("@")[1] || "unknown" });
    return json(500, {
      success: false,
      error: "We were unable to deliver your message online at this moment. Please call our team directly at " + BUSINESS_PHONE + "."
    });
  }
}

/** POST /api/book-consultation — concierge consultation REQUESTS (not confirmed appointments). */
export async function handleBookConsultation(req: LeadRequest, deps: LeadHandlerDeps = {}): Promise<LeadResponse> {
  const endpoint = "/api/book-consultation";
  const parsed = preflight(req, endpoint);
  if (!parsed.ok || !parsed.body) return parsed.response as LeadResponse;
  const body = parsed.body;

  const {
    serviceType, userCount, company, name, email, phone,
    city, consultationType, preferredTime, notes, sourcePage, aiIntent
  } = body;

  const cleanName = sanitizeHeader(name, 80);
  if (!cleanName) {
    return json(400, { success: false, error: "Please provide your contact name." });
  }

  const hasValidEmail = validateEmail(email);
  const hasValidPhone = validatePhone(phone);
  if (!hasValidEmail && !hasValidPhone) {
    return json(400, {
      success: false,
      error: "Please provide at least one valid contact method (phone number or email address) to schedule your consultation."
    });
  }

  const cleanEmail = hasValidEmail ? (email as string).trim() : "";
  const cleanPhone = hasValidPhone ? (phone as string).trim() : sanitizeHeader(phone, 30);
  const cleanCompany = sanitizeHeader(company, 100);
  const cleanService = sanitizeHeader(serviceType, 80) || "Zultys Business Phone Solution";
  const cleanSeats = sanitizeHeader(userCount, 40) || "Not specified";
  const cleanCity = sanitizeHeader(city, 80) || "Dallas / Fort Worth Metroplex";
  const cleanFormat = sanitizeHeader(consultationType, 80) || "On-site Survey & Demo";
  const cleanTiming = sanitizeHeader(preferredTime, 80) || "As soon as possible";
  const cleanSource = sanitizeHeader(sourcePage, 150) || "/book";
  const cleanAiIntent = sanitizeHeader(aiIntent, 80);
  const cleanNotes = sanitizeText(notes, 4000);

  const bookingId = `DFW-${Math.floor(100000 + Math.random() * 900000)}`;

  const gate = configGate(endpoint, "Online booking is temporarily undergoing scheduled maintenance. Please call or text " + BUSINESS_PHONE + " to book immediately.");
  if (gate) return gate;

  const mailConfig = getMailConfig();
  const recipient = getRecipientEmail("booking");

  const e = escapeHtml;
  const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
            <h2 style="margin: 0; font-size: 20px;">📅 New Consultation Request</h2>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #94a3b8;">Ref ID: ${e(bookingId)}</p>
          </div>
          <div style="padding: 24px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 150px; color: #64748b;">Contact Name:</td><td style="padding: 8px 0; font-weight: bold;">${e(cleanName)}</td></tr>
              ${cleanPhone ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Phone Number:</td><td style="padding: 8px 0;"><a href="tel:${e(cleanPhone)}" style="color: #00872e; font-weight: bold;">${e(cleanPhone)}</a></td></tr>` : ""}
              ${cleanEmail ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Email Address:</td><td style="padding: 8px 0;"><a href="mailto:${e(cleanEmail)}" style="color: #00872e; font-weight: bold;">${e(cleanEmail)}</a></td></tr>` : ""}
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Company / Org:</td><td style="padding: 8px 0;">${e(cleanCompany) || "Individual / Small Business"}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Metroplex Location:</td><td style="padding: 8px 0;">${e(cleanCity)}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Requested System:</td><td style="padding: 8px 0;">${e(cleanService)}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Phone Extensions:</td><td style="padding: 8px 0;">${e(cleanSeats)}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Format:</td><td style="padding: 8px 0;">${e(cleanFormat)}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Preferred Date/Time:</td><td style="padding: 8px 0;">${e(cleanTiming)}</td></tr>
              ${cleanAiIntent ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">AI Concierge Intent:</td><td style="padding: 8px 0; font-size: 12px; color: #64748b;">${e(cleanAiIntent)}</td></tr>` : ""}
              <tr><td style="padding: 8px 0; font-weight: bold; color: #64748b;">Source Page:</td><td style="padding: 8px 0; font-size: 12px; color: #64748b;">${e(cleanSource)}</td></tr>
            </table>
            <div style="margin-top: 20px; padding: 16px; background-color: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0;">
              <h4 style="margin: 0 0 8px 0; font-size: 14px; color: #334155;">Requirements & Notes:</h4>
              <p style="margin: 0; font-size: 14px; white-space: pre-wrap; color: #1e293b;">${e(cleanNotes) || "None specified."}</p>
            </div>
          </div>
          <div style="background-color: #f1f5f9; padding: 12px 24px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
            Action Item: Contact customer to confirm appointment window • (817) 231-2962
          </div>
        </div>
      `;

  const cleanSubject = sanitizeHeader(`BOOKING REQUEST: ${cleanCompany || cleanName} - ${cleanService} (${cleanSeats})`);

  try {
    const transporter = (deps.createTransporter || defaultTransporter)();
    await transporter.sendMail({
      from: mailConfig.from,
      to: recipient,
      replyTo: hasValidEmail ? cleanEmail : mailConfig.user || recipient,
      subject: cleanSubject,
      html: emailHtml
    });
    console.log(`[BOOKING_REQUEST_SENT] bookingId=${bookingId} hasEmail=${hasValidEmail} hasPhone=${hasValidPhone}`);
    return json(200, {
      success: true,
      // Honest wording: this is a REQUEST. No calendar appointment exists
      // until a specialist contacts the visitor and confirms a time.
      message: "Consultation request received. This request is not a confirmed appointment yet — our DFW telecom specialist will contact you to confirm a time.",
      bookingId
    });
  } catch (error: any) {
    logSafeMailError(endpoint, "E_SMTP_DISPATCH_FAILED", error, { recipientDomain: recipient.split("@")[1] || "unknown" });
    return json(500, {
      success: false,
      error: "We were unable to submit your consultation request online. Please call or text our DFW specialist directly at " + BUSINESS_PHONE + "."
    });
  }
}

/** Any other /api/* path: JSON 404 (never the SPA HTML page). */
export function handleApiNotFound(): LeadResponse {
  return json(404, {
    success: false,
    error: "API endpoint not found. Please call us at " + BUSINESS_PHONE + " for assistance."
  });
}

/* ---------- Netlify Functions (v1 handler) adapters ---------- */

export interface NetlifyFunctionEvent {
  httpMethod?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
}

export function toLeadRequest(event: NetlifyFunctionEvent): LeadRequest {
  const headers = event.headers || {};
  const forwarded = headers["x-forwarded-for"] || headers["X-Forwarded-For"] || "";
  const ip = forwarded.split(",")[0].trim() || "unknown";
  let bodyText = event.body || "";
  if (event.isBase64Encoded && bodyText) {
    try {
      bodyText = Buffer.from(bodyText, "base64").toString("utf8");
    } catch {
      bodyText = "";
    }
  }
  return { method: (event.httpMethod || "GET").toUpperCase(), bodyText, ip };
}

export function toNetlifyResponse(res: LeadResponse) {
  return {
    statusCode: res.status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify(res.json)
  };
}
