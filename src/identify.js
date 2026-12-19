import { catalog, getProduct, normalize, publicProduct, resolveCard } from "./catalogue.js";

const PAN_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;

export function containsFullPan(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value || {});
  return new RegExp(PAN_PATTERN.source).test(text);
}

export function redactCardText(value) {
  return String(value || "").replace(PAN_PATTERN, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length < 13) return match;
    return `•••• ${digits.slice(-4)}`;
  });
}

export function extractHints(text) {
  const raw = String(text || "");
  const digits = raw.replace(/\D/g, "");
  const panMatch = raw.match(PAN_PATTERN);
  const panDigits = panMatch ? panMatch[0].replace(/\D/g, "") : "";
  const last4 = panDigits.length >= 13 ? panDigits.slice(-4) : digits.length === 4 ? digits : "";
  const networks = [
    ["visa", "Visa"],
    ["mastercard", "Mastercard"],
    ["master card", "Mastercard"],
    ["rupay", "RuPay"],
    ["amex", "Amex"],
    ["american express", "Amex"],
  ];
  const lowered = normalize(raw);
  const network = networks.find(([alias]) => lowered.includes(alias))?.[1] || "";
  const type = /\bdebit\b/.test(lowered) ? "debit" : /\bcredit\b/.test(lowered) ? "credit" : "";
  return {
    redacted_text: redactCardText(raw),
    last4,
    network,
    type,
  };
}

function scoreProduct(card, hints) {
  const haystack = normalize([hints.text, hints.bank, hints.network, hints.type, hints.query].filter(Boolean).join(" "));
  if (!haystack) return 0;
  let identity = 0;
  const name = normalize(card.name);
  if (haystack.includes(name)) identity += 12;
  for (const alias of card.aliases || []) {
    const token = normalize(alias);
    if (token && haystack.includes(token)) identity += token.split(" ").length >= 2 ? 8 : 3;
  }
  if (hints.bank && normalize(card.bank).includes(normalize(hints.bank))) identity += 4;
  if (hints.bank_id && card.bank_id === hints.bank_id) identity += 5;
  if (!identity) return 0;
  let score = identity;
  if (hints.network && normalize(card.network) === normalize(hints.network)) score += 3;
  if (hints.type && card.type === hints.type) score += 2;
  return score;
}

export function identifyCard(input = {}) {
  if (containsFullPan(input.ocr_text) || containsFullPan(input.query) || containsFullPan(input.pan)) {
    const hints = extractHints(input.ocr_text || input.query || "");
    input = {
      ...input,
      ocr_text: hints.redacted_text,
      last4: input.last4 || hints.last4,
      pan: undefined,
    };
  }

  const extracted = extractHints(input.ocr_text || "");
  const hints = {
    text: extracted.redacted_text,
    query: input.query || "",
    bank: input.bank || "",
    bank_id: input.bank_id || "",
    network: input.network || extracted.network,
    type: input.type || extracted.type,
  };

  const ranked = Object.values(catalog.cards)
    .map((card) => ({ card, score: scoreProduct(card, hints) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const fallback = input.card_id ? getProduct(input.card_id) : resolveCard(input.query);
  const best = ranked[0]?.card || fallback;
  const confidence = ranked[0] ? Math.min(0.98, ranked[0].score / 16) : fallback ? 0.55 : 0;

  return {
    matched: Boolean(best),
    confidence: Number(confidence.toFixed(2)),
    last4: String(input.last4 || extracted.last4 || "").replace(/\D/g, "").slice(-4),
    network: hints.network || best?.network || "",
    type: hints.type || best?.type || "",
    product: publicProduct(best),
    alternatives: ranked.slice(1, 4).map((item) => publicProduct(item.card)),
    redacted_text: extracted.redacted_text,
    stored_image: false,
    note: "Images are processed in the browser and discarded. Full card numbers, CVV and PIN are never stored.",
  };
}
