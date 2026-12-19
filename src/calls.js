import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectLanguageFromTranscript, resolveAgentLanguage } from "./language.js";
import { ensureParentDir, runtimeDataDir } from "./paths.js";
import {
  findUserByPhone,
  getUser,
  rememberConversation,
  upsertTalk,
} from "./wallet.js";

const callsPath = path.join(runtimeDataDir, "calls.json");
const TERMINAL = new Set([
  "completed",
  "no-answer",
  "busy",
  "failed",
  "canceled",
  "cancelled",
  "stopped",
  "error",
  "balance-low",
]);

function now() {
  return new Date().toISOString();
}

function emptyStore() {
  return { sessions: {}, calls: [] };
}

function readStore() {
  if (!fs.existsSync(callsPath)) {
    const seeded = emptyStore();
    writeStore(seeded);
    return seeded;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(callsPath, "utf8"));
    if (!parsed.sessions) parsed.sessions = {};
    if (!Array.isArray(parsed.calls)) parsed.calls = [];
    return parsed;
  } catch (error) {
    throw new Error(`Could not read call store: ${error.message}`);
  }
}

function writeStore(store) {
  ensureParentDir(callsPath);
  fs.writeFileSync(callsPath, JSON.stringify(store, null, 2));
}

function mutate(fn) {
  const store = readStore();
  const result = fn(store);
  writeStore(store);
  return result;
}

function clip(text, max = 280) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function parseTranscriptLines(transcript) {
  return String(transcript || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-12);
}

function recipientData(payload) {
  return {
    ...(payload?.user_data || {}),
    ...(payload?.context_details?.recipient_data || {}),
    ...(payload?.recipient_data || {}),
  };
}

function resolveUser(payload, session) {
  const data = recipientData(payload);
  const userId = data.user_id || session?.user_id;
  if (userId && getUser(userId)) return getUser(userId);
  const phone =
    payload?.user_number ||
    payload?.telephony_data?.from_number ||
    payload?.context_details?.recipient_phone_number ||
    session?.phone;
  return findUserByPhone(phone) || getUser(process.env.DEMO_USER_ID || "demo");
}

function durationLabel(seconds) {
  const value = Math.max(0, Math.round(Number(seconds) || 0));
  if (!value) return "";
  const mins = Math.floor(value / 60);
  const secs = value % 60;
  return mins ? `${mins}m ${secs}s` : `${secs}s`;
}

function usableSummary(summary) {
  const text = String(summary || "").trim();
  if (!text) return "";
  if (/no user turn/i.test(text)) return "";
  return text;
}

export function conversationContext(userId) {
  const user = getUser(userId) || getUser(process.env.DEMO_USER_ID || "demo");
  const lastTalk = (user?.activity || []).find((item) => item.kind !== "booking");
  const lastLanguage = resolveAgentLanguage(user?.prefs?.last_language || user?.prefs?.lang, "hi");
  const recent = clip(
    user?.last_conversation ||
      lastTalk?.summary ||
      lastTalk?.outcome ||
      (lastTalk?.lines || []).join(" ") ||
      "none",
    320
  );
  return {
    last_language: lastLanguage,
    recent_context: recent || "none",
    last_call_id: lastTalk?.execution_id || "",
  };
}

export function rememberSession({ run_id, user_id, language, phone, mode }) {
  if (!run_id) return null;
  return mutate((store) => {
    store.sessions[run_id] = {
      run_id,
      user_id,
      language: resolveAgentLanguage(language, "hi"),
      phone: phone || "",
      mode: mode || "web",
      started_at: now(),
    };
    const ids = Object.keys(store.sessions);
    if (ids.length > 80) {
      ids
        .sort((a, b) => String(store.sessions[a].started_at).localeCompare(String(store.sessions[b].started_at)))
        .slice(0, ids.length - 80)
        .forEach((id) => delete store.sessions[id]);
    }
    return store.sessions[run_id];
  });
}

export function persistWebhook(payload = {}) {
  const executionId = payload.id || payload.execution_id || payload.run_id || null;
  const status = String(payload.status || payload.event || "unknown").toLowerCase();
  const store = readStore();
  const session = (executionId && store.sessions[executionId]) || null;
  const user = resolveUser(payload, session);
  const startedLanguage = resolveAgentLanguage(
    recipientData(payload).agent_language || session?.language || user?.prefs?.lang,
    "hi"
  );
  const transcript = payload.transcript || payload.conversation_transcript || "";
  const detected = detectLanguageFromTranscript(
    transcript,
    resolveAgentLanguage(payload?.usage_breakdown?.transcriber_language, startedLanguage)
  );
  const record = {
    execution_id: executionId,
    user_id: user?.user_id || session?.user_id || "demo",
    status,
    language: detected,
    started_language: startedLanguage,
    duration: Number(payload.conversation_duration || payload.telephony_data?.duration || 0),
    transcript: clip(transcript, 4000),
    summary: usableSummary(payload.summary),
    updated_at: now(),
    mode: payload?.telephony_data?.call_type === "inbound" ? "Phone" : session?.mode === "outbound" ? "Phone" : "In app",
  };

  mutate((next) => {
    const index = next.calls.findIndex((item) => item.execution_id && item.execution_id === executionId);
    if (index >= 0) next.calls[index] = { ...next.calls[index], ...record };
    else next.calls.unshift(record);
    next.calls = next.calls.slice(0, 120);
    return record;
  });

  if (!TERMINAL.has(status)) return record;
  if (!user) return record;

  const spoke = /^user\s*:/im.test(transcript);
  if (!spoke && record.duration <= 0) return record;

  const lines = parseTranscriptLines(transcript);
  const outcome = record.summary || clip(lines.filter((line) => /^user\s*:/i.test(line)).slice(-1)[0] || "Conversation ended", 160);
  upsertTalk(user.user_id, {
    execution_id: executionId,
    title: "Talked with Perky",
    outcome,
    summary: record.summary,
    mode: record.mode,
    lang: detected,
    dur: durationLabel(record.duration),
    lines,
    tools: ["get_user_wallet"],
  });
  rememberConversation(user.user_id, {
    last_language: detected,
    last_conversation: record.summary || clip(lines.join(" "), 320),
    follow_language: user.prefs?.autolang !== false,
  });
  return record;
}

export function listCalls(userId, limit = 20) {
  return readStore()
    .calls.filter((item) => !userId || item.user_id === userId)
    .slice(0, limit);
}
