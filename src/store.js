const listeners = new Set();

export const state = {
  started_at: new Date().toISOString(),
  public_base_url: process.env.PUBLIC_BASE_URL || "",
  agent_id: process.env.BOLNA_AGENT_ID || "",
  inbound_number: "",
  last_session: null,
  tool_calls: [],
  webhooks: [],
  events: [],
};

function pushLimited(list, item, max = 50) {
  list.unshift(item);
  if (list.length > max) list.length = max;
}

export function emit(type, payload) {
  const event = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    at: new Date().toISOString(),
    payload,
  };
  pushLimited(state.events, event, 80);
  for (const listener of listeners) listener(event);
  return event;
}

export function recordToolCall(name, request, response) {
  const entry = {
    at: new Date().toISOString(),
    name,
    request: redactSecrets(request),
    response: redactSecrets(response),
  };
  pushLimited(state.tool_calls, entry);
  emit("tool_call", entry);
  return entry;
}

function redactSecrets(value) {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, nested] of Object.entries(value)) {
      if (/secret|authorization|api[_-]?key|token|cvv|pin|otp|pan/i.test(key)) out[key] = "[redacted]";
      else out[key] = redactSecrets(nested);
    }
    return out;
  }
  if (typeof value === "string") {
    return value.replace(/\b(?:\d[ -]*?){13,19}\b/g, "[redacted-card]");
  }
  return value;
}

export function recordWebhook(body) {
  const safeBody = redactSecrets(body || {});
  const entry = {
    at: new Date().toISOString(),
    status: safeBody?.status || safeBody?.event || "unknown",
    execution_id: safeBody?.id || safeBody?.execution_id || safeBody?.run_id || null,
    transcript: safeBody?.transcript || safeBody?.conversation_transcript || null,
    body: safeBody,
  };
  pushLimited(state.webhooks, entry);
  emit("webhook", entry);
  return entry;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function snapshot() {
  return {
    ...state,
    tool_calls: state.tool_calls.slice(0, 20),
    webhooks: state.webhooks.slice(0, 10),
    events: state.events.slice(0, 30),
  };
}
