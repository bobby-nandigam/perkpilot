import crypto from "node:crypto";
import { isVercel } from "./paths.js";
import { findUserByPhone, normalizePhone, upsertUserFromPhone } from "./wallet.js";

const otps = new Map();
const fallbackKey = crypto.randomBytes(32).toString("hex");
const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEMO_OTP = "123456";

function signingKey() {
  const configured = process.env.TOOL_SECRET || process.env.SESSION_SECRET;
  if (configured) return configured;
  if (isVercel) {
    const seed = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || "perkpilot";
    return crypto.createHash("sha256").update(`perkpilot-demo:${seed}`).digest("hex");
  }
  return fallbackKey;
}

function signPayload(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", signingKey()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyPayload(token) {
  if (!token || typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", signingKey()).update(encoded).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (parsed.expires_at && parsed.expires_at < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function codesMatch(a, b) {
  const left = Buffer.from(String(a || "").trim(), "utf8");
  const right = Buffer.from(String(b || "").trim(), "utf8");
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

function cookieAttrs(maxAge) {
  const secure = isVercel ? "; Secure" : "";
  return `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

export function startOtp(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error("Enter a valid 10-digit Indian mobile number.");
  otps.set(normalized, { code: DEMO_OTP, expires_at: Date.now() + OTP_TTL_MS });
  return {
    phone: normalized,
    expires_in: 300,
    demo_otp: DEMO_OTP,
    delivery: "simulated",
    message: "Hackathon demo: SMS is simulated. Use 123456 to continue.",
  };
}

export function otpCookie(phone, code) {
  const token = signPayload({
    phone: normalizePhone(phone),
    code: String(code || ""),
    expires_at: Date.now() + OTP_TTL_MS,
  });
  return `pp_otp=${token}; ${cookieAttrs(300)}`;
}

export function clearOtpCookie() {
  return `pp_otp=; ${cookieAttrs(0)}`;
}

export function verifyOtp(phone, otp, otpCookieToken) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error("Enter a valid 10-digit Indian mobile number.");
  const memoryRecord = otps.get(normalized);
  const cookieRecord = verifyPayload(otpCookieToken);
  const record =
    memoryRecord && memoryRecord.expires_at >= Date.now()
      ? memoryRecord
      : cookieRecord && cookieRecord.phone === normalized
        ? cookieRecord
        : null;

  const accepted = codesMatch(otp, DEMO_OTP) || (record && codesMatch(otp, record.code));
  if (!accepted) {
    throw new Error("That code does not match. Use 123456 for this demo.");
  }
  otps.delete(normalized);
  const user = findUserByPhone(normalized) || upsertUserFromPhone(normalized);
  const token = signPayload({
    user_id: user.user_id,
    phone: user.phone,
    nonce: crypto.randomBytes(12).toString("hex"),
    expires_at: Date.now() + SESSION_TTL_MS,
  });
  return { user, token };
}

export function verifySessionToken(token) {
  const parsed = verifyPayload(token);
  if (!parsed?.user_id) return null;
  return { user_id: parsed.user_id, phone: parsed.phone || "" };
}

export function parseCookies(header) {
  const out = {};
  String(header || "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const index = part.indexOf("=");
      if (index < 0) return;
      out[part.slice(0, index)] = decodeURIComponent(part.slice(index + 1));
    });
  return out;
}

export function sessionCookie(token) {
  return `pp_session=${token}; ${cookieAttrs(604800)}`;
}

export function clearCookie() {
  return `pp_session=; ${cookieAttrs(0)}`;
}
