import { catalog, getProduct } from "./catalogue.js";

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function merchantRow(merchantId) {
  return catalog.merchants.find((item) => item.merchant_id === merchantId) || null;
}

function parseDay(text, fallbackYear) {
  const value = String(text || "");
  const iso = value.match(/(20\d{2})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 23, 59, 59);
  const named = value.match(/(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+(20\d{2}))?/i);
  if (named) {
    const year = named[3] ? Number(named[3]) : fallbackYear;
    return new Date(year, MONTHS[named[2].toLowerCase().slice(0, 3)], Number(named[1]), 23, 59, 59);
  }
  const monthOnly = value.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(20\d{2})/i);
  if (monthOnly) {
    return new Date(Number(monthOnly[2]), MONTHS[monthOnly[1].toLowerCase().slice(0, 3)] + 1, 0, 23, 59, 59);
  }
  return null;
}

export function offerWindow(offer, now = new Date()) {
  const ends = String(offer.ends || "Ongoing");
  const expiredLabel = /expired/i.test(ends);
  const parsedEnd = parseDay(ends, now.getFullYear());
  const daysLeft = ends.match(/(\d+)\s+days?\s+left/i);
  let endDate = parsedEnd;
  if (!endDate && daysLeft) {
    endDate = new Date(now.getTime() + Number(daysLeft[1]) * 86400000);
  }
  const expired = expiredLabel || (endDate ? endDate.getTime() < now.getTime() : false);
  return {
    start_date: offer.start_date || "2026-01-01",
    end_date: endDate ? endDate.toISOString().slice(0, 10) : null,
    ends,
    expired,
    ongoing: !endDate && !expiredLabel,
  };
}

export function enrichOffer(offer, now = new Date()) {
  if (!offer) return null;
  const product = getProduct(offer.card_id);
  const merchant = merchantRow(offer.merchant_id);
  const window = offerWindow(offer, now);
  const verified = Boolean(offer.verified);
  return {
    ...offer,
    bank: offer.bank || product?.bank || "",
    card_name: product?.name || offer.card_id,
    merchant: merchant?.name || offer.merchant_id,
    category: offer.category || merchant?.category || "shopping",
    discount_type: offer.discount_type || "instant",
    discount_percent: Number(offer.discount_percent) || 0,
    max_discount_inr: offer.max_discount_inr ?? null,
    min_transaction_inr: Number(offer.min_transaction_inr) || 0,
    restrictions: offer.restrictions || offer.terms || "",
    verification_source: offer.verification_source || offer.source_url || merchant?.website || product?.website || "PerkPilot catalogue",
    last_verified: offer.last_verified || catalog.live?.synced_at || "2026-12-19T00:00:00.000Z",
    source_confidence: offer.source_confidence ?? (verified ? 0.92 : 0.28),
    independently_verified: offer.independently_verified ?? verified,
    combinable: offer.combinable !== false,
    usage_limit: offer.usage_limit ?? 3,
    fee_inr: Number(offer.fee_inr) || 0,
    ...window,
    status: window.expired ? "expired" : verified ? "verified" : "unverified",
  };
}

export function listEnrichedOffers() {
  return (catalog.offers || []).map((offer) => enrichOffer(offer));
}

export function getEnrichedOffer(offerId) {
  const offer = (catalog.offers || []).find((item) => item.offer_id === offerId);
  return enrichOffer(offer);
}

export function offerValue(offer, amount) {
  const raw = (Number(amount) * (Number(offer.discount_percent) || 0)) / 100;
  const capped = offer.max_discount_inr ? Math.min(raw, Number(offer.max_discount_inr)) : raw;
  return Math.round(capped);
}
