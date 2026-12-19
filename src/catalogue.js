import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "data/catalog.json");
const livePath = path.join(root, "data/live.json");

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

function loadCatalog() {
  const base = readJson(catalogPath, { banks: [], cards: {}, merchants: [], offers: [], users: {} });
  return applyLive(base, readJson(livePath, null));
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
    annual_fee_inr: card.annual_fee_inr,
    benefits: card.benefits,
    status: card.status || "open",
    theme: bank?.theme || ["#1c2430", "#4a5568"],
    logo: card.logo || bank?.logo || `/media/bank/${card.bank_id}`,
    image: card.image || `/media/card/${card.card_id}`,
    website: card.website || bank?.website || "",
  };
}

export function searchProducts({ q = "", bank_id = "", type = "" } = {}) {
  const needle = normalize(q);
  return Object.values(catalog.cards)
    .filter((card) => {
      if (bank_id && card.bank_id !== bank_id) return false;
      if (type && card.type !== type) return false;
      if (!needle) return true;
      const haystack = normalize([card.name, card.bank, card.network, card.type, ...(card.aliases || [])].join(" "));
      return needle.split(" ").every((part) => haystack.includes(part));
    })
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, bank_id || needle ? 120 : 40)
    .map(publicProduct);
}

export function resolveCard(query) {
  if (!query) return null;
  const needle = normalize(query);
  return (
    Object.values(catalog.cards).find((card) => card.card_id === query) ||
    Object.values(catalog.cards).find((card) =>
      (card.aliases || []).some((alias) => needle.includes(normalize(alias)) || normalize(alias).includes(needle))
    ) ||
    null
  );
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
