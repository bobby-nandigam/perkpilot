import { catalog, getBank, getProduct, normalize, publicProduct, resolveCard } from "./catalogue.js";

const PAN_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;
const FILLER_TOKENS = new Set(["bank", "card", "the", "india"]);
const OPTIONAL_TOKENS = new Set(["credit", "visa", "mastercard", "rupay"]);
const WEAK_PRODUCT_TOKENS = new Set([
  "platinum", "gold", "elite", "prime", "select", "classic", "signature", "infinite",
  "plus", "live", "first", "rewards", "reward", "cashback", "business",
]);

const BANK_ALIASES = {
  hdfc: ["hdfc", "hdfc bank"],
  icici: ["icici", "icici bank"],
  sbi: ["sbi", "sbi card", "state bank", "state bank of india", "sbicard"],
  axis: ["axis", "axis bank"],
  kotak: ["kotak", "kotak mahindra", "kotak bank"],
  yes: ["yes bank", "yesbank"],
  amex: ["amex", "american express"],
  idfc: ["idfc", "idfc first", "idfc first bank"],
  indusind: ["indusind", "indusind bank"],
  rbl: ["rbl", "rbl bank"],
  hsbc: ["hsbc"],
  sc: ["standard chartered", "stanchart"],
  bob: ["bank of baroda", "bob"],
  pnb: ["pnb", "punjab national"],
  canara: ["canara", "canara bank"],
  federal: ["federal bank", "federal"],
  au: ["au bank", "au small finance"],
};

const OCR_FIXES = [
  [/\b8ank\b/g, "bank"],
  [/\bban k\b/g, "bank"],
  [/\bvlsa\b/g, "visa"],
  [/\bv1sa\b/g, "visa"],
  [/\bcredlt\b/g, "credit"],
  [/\bdeb1t\b/g, "debit"],
  [/\bregalla\b/g, "regalia"],
  [/\bregal ia\b/g, "regalia"],
  [/\bregal1a\b/g, "regalia"],
  [/\bamaz0n\b/g, "amazon"],
  [/\bamazom\b/g, "amazon"],
  [/\bmillennla\b/g, "millennia"],
  [/\bone card\b/g, "onecard"],
];

let tokenIndexCatalog = null;
let rareTokenIndex = new Map();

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

function ocrNormalize(value) {
  let text = normalize(value);
  for (const [pattern, replacement] of OCR_FIXES) text = text.replace(pattern, replacement);
  return text.replace(/\s+/g, " ").trim();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let left = i - 1;
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const next = a[i - 1] === b[j - 1] ? left : Math.min(left, prev[j], prev[j - 1]) + 1;
      left = prev[j];
      prev[j] = next;
    }
  }
  return prev[b.length];
}

function tokenClose(token, part) {
  if (token === part) return true;
  if (part.length >= 5 && token.length >= 5 && levenshtein(token, part) <= 1 && Math.abs(token.length - part.length) <= 1) return true;
  return false;
}

function hayTokens(haystack) {
  return ocrNormalize(haystack).split(" ").filter(Boolean);
}

function hasToken(haystack, part) {
  return hayTokens(haystack).some((token) => tokenClose(token, part));
}

function hasPhrase(haystack, phrase) {
  const needle = ocrNormalize(phrase);
  if (!needle) return false;
  return (` ${ocrNormalize(haystack)} `).includes(` ${needle} `);
}

function matchTokens(phrase) {
  return ocrNormalize(phrase)
    .split(" ")
    .filter((part) => part && !FILLER_TOKENS.has(part) && !OPTIONAL_TOKENS.has(part));
}

function fuzzyHas(haystack, needle) {
  const phrase = ocrNormalize(needle);
  if (!phrase) return false;
  if (hasPhrase(haystack, phrase)) return true;
  const parts = matchTokens(phrase);
  if (!parts.length) return false;
  return parts.every((part) => hasToken(haystack, part));
}

function bankTokenSet() {
  const tokens = new Set(["bank"]);
  for (const bank of catalog.banks) {
    for (const word of ocrNormalize(bank.name).split(" ")) tokens.add(word);
    tokens.add(ocrNormalize(bank.bank_id));
    for (const alias of BANK_ALIASES[bank.bank_id] || []) {
      for (const word of ocrNormalize(alias).split(" ")) tokens.add(word);
    }
  }
  return tokens;
}

function productTokens(card) {
  const banks = bankTokenSet();
  return ocrNormalize(card.name)
    .split(" ")
    .filter((word) => word && !FILLER_TOKENS.has(word) && !OPTIONAL_TOKENS.has(word) && word !== "debit" && !banks.has(word));
}

function distinctiveAliases(card) {
  const bankName = ocrNormalize(card.bank);
  const bankId = ocrNormalize(card.bank_id);
  const banks = bankTokenSet();
  return [card.name, ...(card.aliases || [])]
    .map(ocrNormalize)
    .filter((alias) => {
      if (!alias || alias === bankName || alias === bankId) return false;
      return alias.split(" ").some((word) => word && !FILLER_TOKENS.has(word) && !OPTIONAL_TOKENS.has(word) && !banks.has(word));
    });
}

function rareTokens() {
  if (tokenIndexCatalog === catalog) return rareTokenIndex;
  const index = new Map();
  const banks = bankTokenSet();
  for (const card of Object.values(catalog.cards)) {
    const words = new Set(
      [card.name, ...(card.aliases || [])]
        .flatMap((value) => ocrNormalize(value).split(" "))
        .filter((word) => word && word.length >= 3 && !FILLER_TOKENS.has(word) && !OPTIONAL_TOKENS.has(word) && !banks.has(word) && !WEAK_PRODUCT_TOKENS.has(word)),
    );
    for (const word of words) {
      if (!index.has(word)) index.set(word, new Set());
      index.get(word).add(card.card_id);
    }
  }
  rareTokenIndex = index;
  tokenIndexCatalog = catalog;
  return rareTokenIndex;
}

function familyKey(card) {
  return `${card.bank_id}|${card.type}|${productTokens(card).slice().sort().join(" ")}`;
}

function offerBearing(cardId) {
  return (catalog.offers || []).some((offer) => offer.card_id === cardId);
}

function canonicalRank(card) {
  return (offerBearing(card.card_id) ? 8 : 0) + (card.card_id.split("-").length <= 3 ? 4 : 0) - card.name.length / 40;
}

export function extractHints(text) {
  const raw = String(text || "");
  const digits = raw.replace(/\D/g, "");
  const panMatch = raw.match(PAN_PATTERN);
  const panDigits = panMatch ? panMatch[0].replace(/\D/g, "") : "";
  const masked = raw.match(/(?:•|\*|x){2,}\s*(\d{4})\b/i);
  const last4 = panDigits.length >= 13 ? panDigits.slice(-4) : masked ? masked[1] : digits.length === 4 ? digits : "";
  const networks = [
    ["visa", "Visa"],
    ["vlsa", "Visa"],
    ["mastercard", "Mastercard"],
    ["master card", "Mastercard"],
    ["rupay", "RuPay"],
    ["american express", "Amex"],
    ["amex", "Amex"],
  ];
  const lowered = ocrNormalize(raw);
  const network = networks.find(([alias]) => hasPhrase(lowered, alias) || lowered.includes(alias))?.[1] || "";
  const type = /\bdebit\b/.test(lowered) ? "debit" : /\bcredit\b/.test(lowered) ? "credit" : "";
  return {
    redacted_text: redactCardText(raw),
    last4,
    network,
    type,
    bank_id: detectBank(lowered),
  };
}

function detectBank(haystack) {
  const text = ocrNormalize(haystack);
  let best = "";
  let bestLen = 0;
  for (const bank of catalog.banks) {
    const aliases = new Set([
      ocrNormalize(bank.name),
      ocrNormalize(bank.bank_id),
      ...(BANK_ALIASES[bank.bank_id] || []).map(ocrNormalize),
    ]);
    for (const alias of aliases) {
      if (alias && (hasPhrase(text, alias) || fuzzyHas(text, alias)) && alias.length > bestLen) {
        best = bank.bank_id;
        bestLen = alias.length;
      }
    }
  }
  return best;
}

function rareTokenHits(haystack) {
  const index = rareTokens();
  const hits = new Map();
  for (const token of hayTokens(haystack)) {
    const cards = index.get(token);
    if (!cards || cards.size > 8) continue;
    for (const cardId of cards) hits.set(cardId, (hits.get(cardId) || 0) + 1);
  }
  return hits;
}

function scoreProduct(card, hints) {
  const haystack = ocrNormalize([hints.text, hints.query === hints.text ? "" : hints.query, hints.bank, hints.network, hints.type].filter(Boolean).join(" "));
  if (!haystack) return 0;
  if (card.type === "debit" && hints.type !== "debit" && !/\bdebit\b/.test(haystack)) return 0;
  const detectedBank = hints.bank_id || detectBank(haystack);
  let identity = 0;
  let matchedAlias = "";
  for (const alias of distinctiveAliases(card)) {
    if (!fuzzyHas(haystack, alias)) continue;
    const words = matchTokens(alias);
    const value = 6 + words.length * 4 + Math.min(alias.length, 18) / 6;
    if (value > identity) {
      identity = value;
      matchedAlias = alias;
    }
  }
  const tokens = productTokens(card);
  const overlap = tokens.filter((token) => hasToken(haystack, token));
  const rareHits = hints.rareHits?.get(card.card_id) || 0;
  if (!identity && detectedBank === card.bank_id && tokens.length && tokens.every((token) => hasToken(haystack, token))) {
    identity = 8 + tokens.length * 4;
    matchedAlias = tokens.join(" ");
  }
  if (!identity && detectedBank === card.bank_id && overlap.length) {
    identity = 5 + overlap.length * 3;
    matchedAlias = overlap.join(" ");
  }
  if (!identity && rareHits) {
    identity = 7 + rareHits * 4;
    matchedAlias = "rare";
  }
  if (!identity) return 0;

  const matchedTokens = matchTokens(matchedAlias).filter((token) => !bankTokenSet().has(token));
  const strong = matchedTokens.some((token) => !WEAK_PRODUCT_TOKENS.has(token) && token.length >= 3);
  if (!strong && detectedBank && detectedBank !== card.bank_id) return 0;
  if (!strong && !detectedBank) identity -= 2;

  let score = identity;
  if (detectedBank && card.bank_id === detectedBank) score += 6;
  if (detectedBank && card.bank_id !== detectedBank) score -= 10;
  if (hints.network && normalize(card.network) === normalize(hints.network)) score += 3;
  if (hints.type && card.type === hints.type) score += 2;
  if (!hints.type && card.type === "debit") score -= 2;
  const extraNameTokens = tokens.filter((token) => !hasToken(haystack, token));
  score -= extraNameTokens.length * 4;
  const nameTokens = ocrNormalize(card.name).split(" ").filter(Boolean);
  if (nameTokens.every((token) => hasToken(haystack, token) || FILLER_TOKENS.has(token) || OPTIONAL_TOKENS.has(token) || token === "bank")) score += 5;
  score -= Math.max(0, nameTokens.length - 3);
  if (card.status === "legacy") score -= 2;
  if (offerBearing(card.card_id)) score += 4;
  score += canonicalRank(card);
  if (!strong) score -= 3;
  return score;
}

function collapseDuplicates(ranked) {
  const kept = [];
  const seen = new Map();
  for (const item of ranked) {
    const key = familyKey(item.card);
    const previous = seen.get(key);
    if (!previous) {
      seen.set(key, item);
      kept.push(item);
      continue;
    }
    if (canonicalRank(item.card) > canonicalRank(previous.card) || (canonicalRank(item.card) === canonicalRank(previous.card) && item.score > previous.score)) {
      const index = kept.indexOf(previous);
      kept[index] = item;
      seen.set(key, item);
    }
  }
  return kept.sort((a, b) => b.score - a.score || canonicalRank(b.card) - canonicalRank(a.card) || a.card.name.length - b.card.name.length);
}

function bankChoices(bankId, type) {
  return collapseDuplicates(
    Object.values(catalog.cards)
      .filter((card) => card.bank_id === bankId && (!type || card.type === type))
      .map((card) => ({ card, score: canonicalRank(card) })),
  )
    .slice(0, 8)
    .map((item) => publicProduct(item.card));
}

function matchedOnlyWeakTokens(haystack, card) {
  const overlap = productTokens(card).filter((token) => hasToken(haystack, token));
  return overlap.length > 0 && overlap.every((token) => WEAK_PRODUCT_TOKENS.has(token));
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

  const extracted = extractHints(input.ocr_text || input.query || "");
  const hints = {
    text: extracted.redacted_text,
    query: input.query || "",
    bank: input.bank || "",
    bank_id: input.bank_id || extracted.bank_id,
    network: input.network || extracted.network,
    type: input.type || extracted.type,
  };
  const haystack = ocrNormalize([hints.text, hints.query === hints.text ? "" : hints.query, hints.bank].filter(Boolean).join(" "));
  hints.rareHits = rareTokenHits(haystack);

  const ranked = collapseDuplicates(
    Object.values(catalog.cards)
      .map((card) => ({ card, score: scoreProduct(card, hints) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || canonicalRank(b.card) - canonicalRank(a.card) || a.card.name.length - b.card.name.length),
  );

  const queryNeedle = ocrNormalize(input.query || input.ocr_text || "");
  const fallback = input.card_id
    ? getProduct(input.card_id)
    : ranked.length || !queryNeedle || queryNeedle.split(" ").length < 2
      ? null
      : resolveCard(input.query);
  const best = ranked[0]?.card || fallback;
  const runnerUp = ranked[1]?.score || 0;
  const confidence = ranked[0]
    ? Math.min(0.98, Math.max(0.42, ranked[0].score / 28) + (ranked[0].score - runnerUp >= 4 ? 0.12 : 0))
    : fallback
      ? 0.55
      : 0;
  const bankOnly = !best && Boolean(hints.bank_id);
  const closeRace = Boolean(ranked[0] && ranked[1] && ranked[0].score - ranked[1].score < 3);
  const namedExactly = Boolean(best && distinctiveAliases(best).some((alias) => hasPhrase(haystack, alias)));
  const weakMatch = Boolean(
    best
    && !namedExactly
    && matchedOnlyWeakTokens(haystack, best)
    && ranked.filter((item) => item.card.bank_id === best.bank_id).length > 1,
  );
  const bankOptions = bankOnly ? bankChoices(hints.bank_id, hints.type) : [];
  const alternatives = ranked.length
    ? ranked.slice(1, 5).map((item) => publicProduct(item.card))
    : bankOptions;

  return {
    matched: Boolean(best) || bankOptions.length > 0,
    needs_choice: bankOnly || weakMatch || (best && confidence < 0.62) || closeRace || (!best && bankOptions.length > 0),
    confidence: Number((best ? confidence : bankOptions.length ? 0.4 : 0).toFixed(2)),
    last4: String(input.last4 || extracted.last4 || "").replace(/\D/g, "").slice(-4),
    network: hints.network || best?.network || "",
    type: hints.type || best?.type || "",
    bank_id: hints.bank_id || best?.bank_id || "",
    bank: getBank(hints.bank_id || best?.bank_id)?.name || best?.bank || "",
    product: bankOnly ? null : publicProduct(best),
    alternatives,
    redacted_text: extracted.redacted_text,
    stored_image: false,
    note: "Images are processed in the browser and discarded. Full card numbers, CVV and PIN are never stored.",
  };
}
