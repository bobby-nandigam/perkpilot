import crypto from "node:crypto";
import { findUserByPhone, normalizePhone, upsertUserFromPhone } from "./wallet.js";

const otps = new Map();
const requestLog = new Map();

function tooManyRequests(phone) {
  const now = Date.now();
  const recent = (requestLog.get(phone) || []).filter((stamp) => now - stamp < 10 * 60 * 1000);
  requestLog.set(phone, recent);
  return recent.length >= 5;
}

export function startOtp(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error("Enter a valid 10-digit Indian mobile number.");
  if (tooManyRequests(normalized)) throw new Error("Too many OTP requests. Try again in a few minutes.");
  requestLog.set(normalized, [...(requestLog.get(normalized) || []), Date.now()]);
  const code = String(crypto.randomInt(100000, 1000000));
  otps.set(normalized, { code, expires_at: Date.now() + 5 * 60 * 1000 });
  return {
    phone: normalized,
    expires_in: 300,
    demo_otp: code,
    delivery: "simulated",
    message: "Hackathon demo: SMS is simulated. Use the on-screen code to continue.",
  };
}

export function verifyOtp(phone, otp) {
  const normalized = normalizePhone(phone);
  const record = otps.get(normalized);
  if (!record || record.expires_at < Date.now()) {
    throw new Error("This code has expired. Request a new one.");
  }
  if (String(otp || "").trim() !== record.code) {
    throw new Error("That code does not match.");
  }
  otps.delete(normalized);
  const user = findUserByPhone(normalized) || upsertUserFromPhone(normalized);
  const token = crypto.randomBytes(24).toString("hex");
  return { user, token };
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
  return `pp_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`;
}

export function clearCookie() {
  return "pp_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0";
}
