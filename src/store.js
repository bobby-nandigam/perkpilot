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

const TOOL_EVENTS = {
  "user-wallet": "wallet_context_ready",
  "card-details": "card_details_ready",
  "card-benefits": "card_benefits_ready",
  "search-offers": "offers_ready",
  "offer-eligibility": "eligibility_checked",
  "compare-cards": "offer_comparison_ready",
  "best-payment": "offer_comparison_ready",
  "reward-balance": "rewards_ready",
  "reward-value": "rewards_ready",
  "plan-conversation": "intent_planned",
  "search-travel": "travel_options_ready",
  "search-cabs": "travel_options_ready",
  "friend-compare": "friend_comparison_ready",
  "request-approval": "approval_needed",
  "orchestrate-discovery": "workflow_ready",
};

export function recordToolCall(name, request, response) {
  const entry = {
    at: new Date().toISOString(),
    name,
    request: redactSecrets(request),
    response: redactSecrets(response),
    user_id: request?.user_id || response?.user_id || null,
  };
  pushLimited(state.tool_calls, entry);
  emit("tool_call", entry);
  const mapped = TOOL_EVENTS[name];
  if (mapped) {
    emit(mapped, {
      event: mapped,
      conversation_id: request?.conversation_id || request?.user_id || "live",
      user_id: entry.user_id,
      tool: name,
      payload: entry.response,
    });
  }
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
