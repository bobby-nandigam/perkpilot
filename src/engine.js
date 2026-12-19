import { catalog, normalize, resolveCard, resolveMerchant } from "./catalogue.js";
import { conversationContext } from "./calls.js";
import { getActiveProducts, getWalletView } from "./wallet.js";

const DEFAULT_USER_ID = process.env.DEMO_USER_ID || "demo";
const DEFAULT_LAPTOP_AMOUNT = 80000;

function money(value) {
  return Math.round(Number(value) || 0);
}

export function resolveUser(userId) {
  const view = getWalletView(userId && userId !== "undefined" ? userId : DEFAULT_USER_ID);
  return {
    user_id: view.user_id,
    name: view.name,
    city: view.city,
    cards: view.cards.filter((card) => card.active).map((card) => card.product_id),
  };
}

function rewardValue(card, amount) {
  if (card.reward_rule) {
    const points = Math.floor(amount / 150) * card.reward_rule.points_per_150;
    return {
      kind: "rewards",
      label: `${points} reward points`,
      value_inr: money(points * card.reward_rule.point_value_inr),
    };
  }
  return { kind: "none", label: "No extra rewards", value_inr: 0 };
}

function cashbackValue(card, merchant, amount) {
  if (!card.cashback) return { kind: "none", label: "No cashback", value_inr: 0 };
  const merchantId = merchant?.merchant_id;
  let percent = card.cashback.default_percent ?? card.cashback.other_percent ?? 0;
  if (merchantId && card.cashback.merchant_percent?.[merchantId] != null) {
    percent = card.cashback.merchant_percent[merchantId];
  } else if (merchantId === "amazon" && card.cashback.amazon_percent != null) {
    percent = card.cashback.amazon_percent;
  }
  let value = (amount * percent) / 100;
  const cap =
    merchantId === "amazon" && card.cashback.amazon_cap_inr
      ? card.cashback.amazon_cap_inr
      : card.cashback.cap_merchant_id && card.cashback.cap_merchant_id !== merchantId
        ? null
        : card.cashback.cap_inr;
  if (cap) value = Math.min(value, cap);
  return {
    kind: "cashback",
    label: `${percent}% cashback`,
    value_inr: money(value),
  };
}

function matchingOffers(cardId, merchantId, amount) {
  return catalog.offers.filter((offer) => {
    if (offer.card_id !== cardId) return false;
    if (merchantId && offer.merchant_id !== merchantId) return false;
    if (amount < (offer.min_transaction_inr || 0)) return false;
    return true;
  });
}

function offerValue(offer, amount) {
  const raw = (amount * (offer.discount_percent || 0)) / 100;
  const capped = offer.max_discount_inr ? Math.min(raw, offer.max_discount_inr) : raw;
  return money(capped);
}

function catalogueMerchants(resolvedMerchant, category) {
  if (resolvedMerchant) return [resolvedMerchant];
  const cat = String(category || "").toLowerCase();
  if (!cat || cat === "laptop" || cat === "shopping") {
    return catalog.merchants.filter((merchant) => merchant.laptop_price_inr);
  }
  const matched = catalog.merchants.filter((merchant) => merchant.category === cat);
  return matched.length ? matched : catalog.merchants.filter((merchant) => merchant.laptop_price_inr);
}

function selectedProducts({ cards, user_id }) {
  const walletProducts = getActiveProducts(user_id || DEFAULT_USER_ID);
  const requestedCards = String(cards || "")
    .split(/,| and | & /i)
    .map((item) => resolveCard(item))
    .filter(Boolean);
  if (!requestedCards.length) return walletProducts;
  const walletIds = new Set(walletProducts.map((card) => card.card_id));
  const owned = requestedCards.filter((card) => walletIds.has(card.card_id));
  return owned.length ? owned : requestedCards;
}

export function getUserWallet({ user_id } = {}) {
  const view = getWalletView(user_id || DEFAULT_USER_ID);
  const context = conversationContext(view.user_id);
  return {
    user_id: view.user_id,
    name: view.name || "Guest",
    city: view.city,
    last_language: context.last_language,
    recent_context: context.recent_context,
    cards: view.cards
      .filter((card) => card.active)
      .map((card) => ({
        card_id: card.product_id,
        bank: card.product?.bank,
        name: card.product?.name,
        network: card.product?.network,
        type: card.product?.type,
        last4: card.last4 || null,
        identification: card.identification,
        verification: card.verification,
      })),
    note: "PerkPilot never stores card numbers, CVV, PIN or OTP. If the customer wants to add a card, guide them to the Add card screen in the app. Continue in last_language unless the caller clearly switches.",
  };
}

export function getCardBenefits({ card_name, card_id, user_id } = {}) {
  const card = resolveCard(card_id || card_name);
  if (!card) {
    const wallet = getUserWallet({ user_id });
    return {
      found: false,
      message: "Card not recognised. Ask the customer to pick the card from their PerkPilot wallet.",
      wallet_cards: wallet.cards,
    };
  }
  return {
    found: true,
    card_id: card.card_id,
    bank: card.bank,
    name: card.name,
    network: card.network,
    type: card.type,
    annual_fee_inr: card.annual_fee_inr,
    benefits: card.benefits,
  };
}

export function searchOffers({ merchant, category, amount, card_name, user_id } = {}) {
  const resolvedMerchant = resolveMerchant(merchant);
  const spend = money(amount) || (normalize(category) === "laptop" || !amount ? DEFAULT_LAPTOP_AMOUNT : money(amount));
  const wallet = getUserWallet({ user_id });
  const cards = card_name
    ? [resolveCard(card_name)].filter(Boolean)
    : wallet.cards.map((card) => catalog.cards[card.card_id]).filter(Boolean);

  const merchants = catalogueMerchants(resolvedMerchant, category);
  const results = [];

  for (const card of cards) {
    for (const shop of merchants) {
      const price = money(amount) || shop.laptop_price_inr;
      const offers = matchingOffers(card.card_id, shop.merchant_id, price).map((offer) => ({
        ...offer,
        savings_inr: offerValue(offer, price),
      }));
      const rewards = rewardValue(card, price);
      const cashback = cashbackValue(card, shop, price);
      results.push({
        card_id: card.card_id,
        card_name: card.name,
        merchant: shop.name,
        merchant_id: shop.merchant_id,
        listed_price_inr: price,
        offers,
        rewards,
        cashback,
      });
    }
  }

  return {
    query: {
      merchant: resolvedMerchant?.name || merchant || "any laptop merchant",
      category: category || "laptop",
      amount_inr: spend,
    },
    results,
    verified_only: true,
  };
}

function scoreOption(card, merchant, amount) {
  const price = money(amount) || merchant.laptop_price_inr;
  const offers = matchingOffers(card.card_id, merchant.merchant_id, price);
  const instant = offers
    .filter((offer) => offer.discount_type === "instant")
    .reduce((sum, offer) => sum + offerValue(offer, price), 0);
  const cashbackOffer = offers
    .filter((offer) => offer.discount_type === "cashback")
    .reduce((sum, offer) => sum + offerValue(offer, price), 0);
  const cashback = Math.max(cashbackOffer, cashbackValue(card, merchant, price).value_inr);
  const rewards = rewardValue(card, price - instant);
  const netValue = instant + cashback + rewards.value_inr;
  return {
    card_id: card.card_id,
    card_name: card.name,
    bank: card.bank,
    merchant: merchant.name,
    merchant_id: merchant.merchant_id,
    listed_price_inr: price,
    instant_discount_inr: instant,
    cashback_inr: cashback,
    reward_value_inr: rewards.value_inr,
    reward_label: rewards.label,
    net_value_inr: netValue,
    effective_cost_inr: price - netValue,
    applied_offers: offers.map((offer) => offer.terms),
  };
}

export function compareCards({ merchant, amount, category, cards, user_id } = {}) {
  const selectedCards = selectedProducts({ cards, user_id });
  const resolvedMerchant = resolveMerchant(merchant);
  const merchants = catalogueMerchants(resolvedMerchant, category);
  const spendHint = money(amount);

  const options = [];
  for (const card of selectedCards) {
    for (const shop of merchants) {
      options.push(scoreOption(card, shop, spendHint || shop.laptop_price_inr));
    }
  }

  options.sort((a, b) => a.effective_cost_inr - b.effective_cost_inr || b.net_value_inr - a.net_value_inr);
  const winner = options[0];
  const runnerUp = options[1] || null;

  return {
    category: category || "laptop",
    objective: "lowest effective cost after verified discounts, cashback and reward value",
    winner,
    runner_up: runnerUp,
    ranking: options,
    spoken_recommendation: winner
      ? `Use ${winner.card_name} at ${winner.merchant}. The laptop is ₹${winner.listed_price_inr.toLocaleString("en-IN")}, you get about ₹${winner.net_value_inr.toLocaleString("en-IN")} back, so the effective cost is ₹${winner.effective_cost_inr.toLocaleString("en-IN")}.`
      : "I could not compare cards because this wallet has no active cards yet. Ask the customer to add a card in PerkPilot.",
    disclaimer: "Confirm the offer at checkout. Bank terms, caps and eligibility can change during the day.",
  };
}

export function runLaptopDemo() {
  const wallet = getUserWallet({ user_id: "demo" });
  const benefits = wallet.cards.map((card) => getCardBenefits({ card_id: card.card_id }));
  const offers = searchOffers({ category: "laptop", amount: 80000, user_id: "demo" });
  const comparison = compareCards({
    category: "laptop",
    amount: 80000,
    cards: "HDFC Regalia, ICICI Amazon Pay",
    user_id: "demo",
  });
  return { wallet, benefits, offers, comparison };
}
