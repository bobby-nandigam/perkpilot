import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bundledDataDir, runtimeDataDir } from "./paths.js";

const catalogPath = path.join(bundledDataDir, "catalog.json");
const livePath = path.join(runtimeDataDir, "live.json");
const bundledLivePath = path.join(bundledDataDir, "live.json");
const intelPath = path.join(bundledDataDir, "intel.json");

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`Could not read ${path.basename(file)}: ${error.message}`);
  }
}

function applyLive(base, live) {
  if (!live?.offers) return base;
  const updates = new Map(live.offers.map((offer) => [offer.offer_id, offer]));
  return {
    ...base,
    offers: (base.offers || []).map((offer) => {
      const update = updates.get(offer.offer_id);
      if (!update) return offer;
      const ends = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d{2}|ongoing|statement|membership|expires|days left|monday)/i.test(update.ends || "")
        ? update.ends
        : offer.ends;
      return { ...offer, ...update, ends };
    }),
    live: {
      synced_at: live.synced_at || null,
      sources: live.sources || [],
      logo_count: live.logo_count || 0,
    },
  };
}

function mergeIntel(base) {
  const intel = readJson(intelPath, null);
  if (!intel) return base;
  const known = new Set((base.offers || []).map((offer) => offer.offer_id));
  return {
    ...base,
    offers: [...(base.offers || []), ...(intel.offers || []).filter((offer) => !known.has(offer.offer_id))],
    intel,
  };
}

function loadCatalog() {
  const base = readJson(catalogPath, { banks: [], cards: {}, merchants: [], offers: [], users: {} });
  const live = readJson(livePath, null) || readJson(bundledLivePath, null);
  return mergeIntel(applyLive(base, live));
}

export let catalog = loadCatalog();

export function reloadCatalog() {
  catalog = loadCatalog();
  return catalog;
}

export function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function listBanks() {
  return catalog.banks.map((bank) => ({
    ...bank,
    logo: bank.logo || `/media/bank/${bank.bank_id}`,
    card_count: Object.values(catalog.cards).filter((card) => card.bank_id === bank.bank_id).length,
  }));
}

export function getBank(bankId) {
  return catalog.banks.find((bank) => bank.bank_id === bankId) || null;
}

export function getProduct(cardId) {
  return catalog.cards[cardId] || null;
}

function loungeFromBenefits(card) {
  const text = (card.benefits || []).join(" ");
  if (/unlimited lounge/i.test(text)) return { included: true, visits: "unlimited", note: "Unlimited lounge access on this variant." };
  if (/lounge/i.test(text)) return { included: true, visits: "complimentary", note: "Complimentary lounge access listed on this card." };
  return { included: false, visits: "none", note: "No lounge privilege on this catalogue entry." };
}

function redemptionFromCard(card) {
  if (card.reward_rule) {
    return {
      kind: "points",
      point_value_inr: card.reward_rule.point_value_inr,
      points_per_150: card.reward_rule.points_per_150,
      note: `1 point ≈ ₹${card.reward_rule.point_value_inr} when redeemed.`,
    };
  }
  if (card.cashback) {
    return {
      kind: "cashback",
      default_percent: card.cashback.default_percent ?? card.cashback.other_percent ?? 0,
      note: "Cashback is credited as statement value or wallet balance.",
    };
  }
  return { kind: "none", note: "No published redemption rule for this variant." };
}

export function publicProduct(card) {
  if (!card) return null;
  const bank = getBank(card.bank_id);
  return {
    card_id: card.card_id,
    bank_id: card.bank_id,
    bank: card.bank,
    name: card.name,
    network: card.network,
    type: card.type,
    variant: card.variant || card.name,
    annual_fee_inr: card.annual_fee_inr,
    fees: {
      annual_fee_inr: card.annual_fee_inr || 0,
      joining_fee_inr: card.joining_fee_inr ?? card.annual_fee_inr ?? 0,
      forex_markup_percent: card.forex_markup_percent ?? (card.type === "credit" ? 3.5 : 3.5),
    },
    benefits: card.benefits,
    reward_rule: card.reward_rule || null,
    cashback: card.cashback || null,
    reward_program: card.reward_rule
      ? { name: `${card.bank} rewards`, earn: `${card.reward_rule.points_per_150} points per ₹150` }
      : card.cashback
        ? { name: `${card.bank} cashback`, earn: `${card.cashback.default_percent ?? card.cashback.other_percent ?? 0}% base cashback` }
        : { name: "None listed", earn: "No reward programme on this catalogue entry" },
    lounge: card.lounge || loungeFromBenefits(card),
    redemption: card.redemption || redemptionFromCard(card),
    eligibility: card.eligibility || {
      min_income_inr: card.type === "credit" ? 600000 : 0,
      resident_india: true,
      note: "Catalogue eligibility is indicative. The issuing bank makes the final decision.",
    },
    status: card.status || "open",
    theme: bank?.theme || ["#1c2430", "#4a5568"],
    logo: card.logo || bank?.logo || `/media/bank/${card.bank_id}`,
    image: card.image || `/media/card/${card.card_id}`,
    website: card.website || bank?.website || "",
  };
}

function tokenHit(haystack, part) {
  const tokens = haystack.split(" ").filter(Boolean);
  if (part.length <= 3) return tokens.includes(part);
  return tokens.some((token) => token === part || token.includes(part)) || haystack.includes(part);
}

function searchScore(card, needle, parts) {
  const name = normalize(card.name);
  const haystack = normalize([card.name, card.bank, card.network, card.type, ...(card.aliases || [])].join(" "));
  if (parts.length && !parts.every((part) => tokenHit(haystack, part))) return null;
  const offerBoost = (catalog.offers || []).some((offer) => offer.card_id === card.card_id) ? 12 : 0;
  const canonicalBoost = card.card_id.split("-").length <= 3 ? 6 : 0;
  const score = !needle
    ? offerBoost + canonicalBoost
    : (name === needle ? 40 : 0)
      + (name.startsWith(needle) ? 20 : 0)
      + (name.includes(needle) ? 10 : 0)
      + parts.filter((part) => name.includes(part)).length
      + offerBoost
      + canonicalBoost
      - Math.max(0, name.split(" ").length - 3);
  return score;
}

export function searchProducts({ q = "", bank_id = "", type = "" } = {}) {
  const needle = normalize(q).replace(/\bone card\b/g, "onecard");
  const parts = needle.split(" ").filter(Boolean);
  return Object.values(catalog.cards)
    .map((card) => {
      if (bank_id && card.bank_id !== bank_id) return null;
      if (type && card.type !== type) return null;
      const score = searchScore(card, needle, parts);
      if (score == null) return null;
      return { card, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name))
    .slice(0, bank_id || needle ? 120 : 40)
    .map((item) => publicProduct(item.card));
}

export function resolveCard(query) {
  if (!query) return null;
  const needle = normalize(query);
  const exact = Object.values(catalog.cards).find((card) => card.card_id === query);
  if (exact) return exact;
  let best = null;
  let bestLen = 0;
  const unique = new Map();
  for (const card of Object.values(catalog.cards)) {
    for (const alias of [card.name, ...(card.aliases || [])]) {
      const token = normalize(alias);
      if (!token || token === normalize(card.bank) || token === normalize(card.bank_id)) continue;
      if (token.split(" ").length < 2) {
        if (token.length >= 4) {
          if (!unique.has(token)) unique.set(token, new Set());
          unique.get(token).add(card);
        }
        continue;
      }
      if (needle.includes(token) && token.length > bestLen) {
        best = card;
        bestLen = token.length;
      }
    }
  }
  if (best) return best;
  for (const part of needle.split(" ").filter((item) => item.length >= 4)) {
    const cards = [...(unique.get(part) || [])];
    if (cards.length === 1) return cards[0];
  }
  return null;
}

export function resolveMerchant(query) {
  if (!query) return null;
  const needle = normalize(query);
  return (
    catalog.merchants.find((merchant) => merchant.merchant_id === query) ||
    catalog.merchants.find((merchant) =>
      (merchant.aliases || []).some((alias) => needle.includes(normalize(alias)) || normalize(alias).includes(needle))
    ) ||
    null
  );
}

export function liveStatus() {
  return {
    synced_at: catalog.live?.synced_at || null,
    banks: catalog.banks.length,
    cards: Object.keys(catalog.cards).length,
    merchants: catalog.merchants.length,
    offers: catalog.offers.length,
    experiences: (catalog.experiences || []).length,
    logo_count: catalog.live?.logo_count || 0,
    sources: catalog.sources || catalog.live?.sources || [],
  };
}
