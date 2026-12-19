import { getProduct, resolveCard, resolveMerchant } from "./catalogue.js";
import { getEnrichedOffer, listEnrichedOffers, offerValue } from "./offers.js";
import { getActiveProducts, getUser } from "./wallet.js";

function ownedCardIds(userId) {
  const friend = userId && userId.startsWith("friend_");
  if (friend) return new Set(getActiveProducts(userId).map((card) => card.card_id));
  return new Set(getActiveProducts(userId).map((card) => card.card_id));
}

function usageCount(userId, offerId) {
  const user = getUser(userId);
  return Number(user?.offer_usage?.[offerId] || 0);
}

export function checkOfferEligibility({
  offer_id,
  card_id,
  card_name,
  merchant,
  amount,
  user_id,
} = {}) {
  const offer = offer_id ? getEnrichedOffer(offer_id) : null;
  const card = resolveCard(card_id || card_name || offer?.card_id);
  const shop = resolveMerchant(merchant || offer?.merchant_id);
  const spend = Math.round(Number(amount) || 0);
  const reasons = [];
  const checks = {};

  if (!offer && !offer_id) {
    return {
      eligible: false,
      offer: null,
      checks: { offer_found: false },
      reasons: ["Name the offer, or search offers first."],
      savings_inr: 0,
    };
  }
  if (offer_id && !offer) {
    return {
      eligible: false,
      offer: null,
      checks: { offer_found: false },
      reasons: ["That offer is not in the PerkPilot catalogue."],
      savings_inr: 0,
    };
  }

  checks.offer_found = true;
  checks.verified = Boolean(offer.independently_verified && offer.status !== "unverified");
  if (!checks.verified) reasons.push("This offer is not independently verified, so it cannot be recommended as guaranteed savings.");

  checks.not_expired = !offer.expired;
  if (!checks.not_expired) reasons.push(`This offer is no longer valid (${offer.ends}).`);

  checks.card_variant = Boolean(card && card.card_id === offer.card_id);
  if (!card) reasons.push("The card variant could not be identified.");
  else if (card.card_id !== offer.card_id) reasons.push(`${card.name} is not the eligible variant for this offer.`);

  if (user_id) {
    const owned = ownedCardIds(user_id);
    checks.customer_owns_card = owned.has(offer.card_id);
    if (!checks.customer_owns_card) reasons.push("This card is not in the customer's active wallet.");
  } else {
    checks.customer_owns_card = true;
  }

  checks.merchant = !shop || shop.merchant_id === offer.merchant_id;
  if (shop && shop.merchant_id !== offer.merchant_id) {
    reasons.push(`This offer applies at ${offer.merchant}, not ${shop.name}.`);
  }

  const minSpend = Number(offer.min_transaction_inr) || 0;
  checks.minimum_spend = !spend || spend >= minSpend;
  if (spend && spend < minSpend) reasons.push(`Minimum spend is ₹${minSpend.toLocaleString("en-IN")}.`);

  const used = user_id ? usageCount(user_id, offer.offer_id) : 0;
  checks.usage_remaining = used < Number(offer.usage_limit || 3);
  if (!checks.usage_remaining) reasons.push("The usage limit for this offer has been reached.");

  checks.combinable = offer.combinable !== false;
  checks.fees_inr = Number(offer.fee_inr) || 0;
  checks.discount_cap_inr = offer.max_discount_inr ?? null;

  const product = getProduct(offer.card_id);
  checks.annual_fee_inr = product?.annual_fee_inr || 0;

  const eligible = reasons.length === 0;
  const savings = eligible && spend ? Math.max(0, offerValue(offer, spend) - (Number(offer.fee_inr) || 0)) : 0;

  return {
    eligible,
    offer_id: offer.offer_id,
    card_id: offer.card_id,
    card_name: product?.name || offer.card_name,
    merchant: offer.merchant,
    merchant_id: offer.merchant_id,
    amount_inr: spend || null,
    checks,
    reasons,
    savings_inr: savings,
    discount_type: offer.discount_type,
    terms: offer.terms,
    verification_source: offer.verification_source,
    last_verified: offer.last_verified,
    source_confidence: offer.source_confidence,
    spoken: eligible
      ? `${product?.name || "This card"} is eligible for the ${offer.merchant} offer. Estimated value is ₹${savings.toLocaleString("en-IN")}.`
      : `This offer cannot be used: ${reasons[0]}`,
  };
}

export function eligibleOffersFor({ user_id, merchant, amount, card_id } = {}) {
  const shop = resolveMerchant(merchant);
  return listEnrichedOffers()
    .filter((offer) => !card_id || offer.card_id === card_id)
    .filter((offer) => !shop || offer.merchant_id === shop.merchant_id)
    .map((offer) => ({
      offer,
      eligibility: checkOfferEligibility({
        offer_id: offer.offer_id,
        card_id: offer.card_id,
        merchant: shop?.merchant_id || offer.merchant_id,
        amount,
        user_id,
      }),
    }));
}
