import { catalog, normalize, publicProduct, resolveCard, resolveMerchant } from "./catalogue.js";
import { conversationContext } from "./calls.js";
import { checkOfferEligibility } from "./eligibility.js";
import { enrichOffer, offerValue } from "./offers.js";
import { calculateRewardValue, getRewardBalance } from "./rewards.js";
import { getActiveProducts, getWalletView } from "./wallet.js";

const DEFAULT_USER_ID = process.env.DEMO_USER_ID || "demo";
const DEFAULT_LAPTOP_AMOUNT = 80000;
const OBJECTIVES = new Set(["lowest_payable", "max_cashback", "max_rewards", "travel", "overall"]);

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

function matchingOffers(cardId, merchantId, amount, userId, category) {
  return catalog.offers
    .map((offer) => enrichOffer(offer))
    .filter((offer) => offer.card_id === cardId && (!merchantId || offer.merchant_id === merchantId))
    .filter((offer) => !(String(category || "").toLowerCase() === "hotel" && /flight/i.test(offer.terms || "")))
    .map((offer) => {
      const eligibility = checkOfferEligibility({
        offer_id: offer.offer_id,
        card_id: cardId,
        merchant: merchantId,
        amount,
        user_id: userId,
      });
      return {
        ...offer,
        eligible: eligibility.eligible,
        eligibility_reasons: eligibility.reasons,
        savings_inr: eligibility.eligible ? offerValue(offer, amount) : 0,
      };
    });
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

function resolveObjective(objective, userId) {
  const requested = String(objective || "").toLowerCase().replace(/\s+/g, "_");
  if (OBJECTIVES.has(requested)) return requested;
  const preference = getWalletView(userId || DEFAULT_USER_ID).preference;
  if (preference === "cashback") return "max_cashback";
  if (preference === "rewards") return "max_rewards";
  if (preference === "travel") return "travel";
  if (preference === "lowest_payable") return "lowest_payable";
  return "overall";
}

function merchantFee(merchant, amount) {
  if (merchant?.booking_fee_inr) return money(merchant.booking_fee_inr);
  if (merchant?.category === "travel" && amount >= 5000) return 0;
  return 0;
}

export function getUserWallet({ user_id } = {}) {
  const view = getWalletView(user_id || DEFAULT_USER_ID);
  const context = conversationContext(view.user_id);
  const rewards = getRewardBalance({ user_id: view.user_id });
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
        lounge: card.product?.lounge || null,
      })),
    reward_balances: rewards.balances,
    note: "PerkPilot never stores card numbers, CVV, PIN or OTP. If the customer wants to add a card, guide them to the Add card screen in the app. Continue in last_language unless the caller clearly switches.",
  };
}

export function getCardDetails({ card_name, card_id, user_id } = {}) {
  const card = resolveCard(card_id || card_name);
  if (!card) {
    const wallet = getUserWallet({ user_id });
    return {
      found: false,
      message: "Card not recognised. Ask the customer to pick the card from their PerkPilot wallet.",
      wallet_cards: wallet.cards,
    };
  }
  const product = publicProduct(card);
  const owned = getActiveProducts(user_id || DEFAULT_USER_ID).some((item) => item.card_id === card.card_id);
  return {
    found: true,
    in_wallet: owned,
    ...product,
  };
}

export function getCardBenefits({ card_name, card_id, user_id } = {}) {
  const details = getCardDetails({ card_name, card_id, user_id });
  if (!details.found) return details;
  return {
    found: true,
    card_id: details.card_id,
    bank: details.bank,
    name: details.name,
    network: details.network,
    type: details.type,
    annual_fee_inr: details.annual_fee_inr,
    benefits: details.benefits,
    lounge: details.lounge,
    reward_program: details.reward_program,
    redemption: details.redemption,
    fees: details.fees,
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
  const rejected = [];

  for (const card of cards) {
    for (const shop of merchants) {
      const price = money(amount) || shop.laptop_price_inr || spend;
      const offers = matchingOffers(card.card_id, shop.merchant_id, price, user_id || wallet.user_id, category);
      const eligible = offers.filter((offer) => offer.eligible);
      const ineligible = offers.filter((offer) => !offer.eligible);
      rejected.push(
        ...ineligible.map((offer) => ({
          offer_id: offer.offer_id,
          card_id: card.card_id,
          merchant: shop.name,
          reasons: offer.eligibility_reasons,
        }))
      );
      const rewards = rewardValue(card, price);
      const cashback = cashbackValue(card, shop, price);
      results.push({
        card_id: card.card_id,
        card_name: card.name,
        merchant: shop.name,
        merchant_id: shop.merchant_id,
        listed_price_inr: price,
        offers: eligible,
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
    rejected_offers: rejected.slice(0, 12),
    verified_only: true,
  };
}

function scoreOption(card, merchant, amount, userId, category) {
  const price = money(amount) || merchant.laptop_price_inr;
  const offers = matchingOffers(card.card_id, merchant.merchant_id, price, userId, category).filter((offer) => offer.eligible);
  const instant = offers
    .filter((offer) => offer.discount_type === "instant")
    .reduce((sum, offer) => sum + offerValue(offer, price), 0);
  const cashbackOffer = offers
    .filter((offer) => offer.discount_type === "cashback")
    .reduce((sum, offer) => sum + offerValue(offer, price), 0);
  const cashback = Math.max(cashbackOffer, cashbackValue(card, merchant, price).value_inr);
  const rewards = rewardValue(card, price - instant);
  const fees = merchantFee(merchant, price) + offers.reduce((sum, offer) => sum + (Number(offer.fee_inr) || 0), 0);
  const travelBonus = /lounge|travel|mile/i.test((card.benefits || []).join(" ")) ? 400 : 0;
  const netValue = instant + cashback + rewards.value_inr - fees;
  const payableNow = price - instant + fees;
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
    fees_inr: fees,
    travel_score: travelBonus,
    net_value_inr: netValue,
    payable_now_inr: payableNow,
    effective_cost_inr: price - netValue,
    applied_offers: offers.map((offer) => offer.terms),
    rejected_offers: matchingOffers(card.card_id, merchant.merchant_id, price, userId, category)
      .filter((offer) => !offer.eligible)
      .map((offer) => ({ offer_id: offer.offer_id, reasons: offer.eligibility_reasons })),
    explanation: [
      instant ? `Instant discount ₹${instant.toLocaleString("en-IN")}` : null,
      cashback ? `Cashback ₹${cashback.toLocaleString("en-IN")}` : null,
      rewards.value_inr ? `Reward value ₹${rewards.value_inr.toLocaleString("en-IN")}` : null,
      fees ? `Fees ₹${fees.toLocaleString("en-IN")}` : null,
    ].filter(Boolean),
  };
}

function rankOptions(options, objective) {
  const ranked = [...options];
  ranked.sort((a, b) => {
    if (objective === "max_cashback") return b.cashback_inr - a.cashback_inr || a.effective_cost_inr - b.effective_cost_inr;
    if (objective === "max_rewards") return b.reward_value_inr - a.reward_value_inr || a.effective_cost_inr - b.effective_cost_inr;
    if (objective === "travel") return b.travel_score - a.travel_score || a.effective_cost_inr - b.effective_cost_inr;
    if (objective === "overall") return b.net_value_inr - a.net_value_inr || a.effective_cost_inr - b.effective_cost_inr;
    return a.payable_now_inr - b.payable_now_inr || a.effective_cost_inr - b.effective_cost_inr || b.net_value_inr - a.net_value_inr;
  });
  return ranked;
}

export function compareCards({ merchant, amount, category, cards, user_id, objective } = {}) {
  const selectedCards = selectedProducts({ cards, user_id });
  const resolvedMerchant = resolveMerchant(merchant);
  const merchants = catalogueMerchants(resolvedMerchant, category);
  const spendHint = money(amount);
  const goal = resolveObjective(objective, user_id);
  const owner = user_id || DEFAULT_USER_ID;

  const options = [];
  for (const card of selectedCards) {
    for (const shop of merchants) {
      options.push(scoreOption(card, shop, spendHint || shop.laptop_price_inr, owner, category));
    }
  }

  const ranking = rankOptions(options, goal);
  const winner = ranking[0];
  const runnerUp = ranking[1] || null;
  const objectiveLabel = {
    lowest_payable: "lowest immediate payable amount",
    max_cashback: "maximum cashback",
    max_rewards: "maximum reward value",
    travel: "best travel benefits",
    overall: "best overall value after discounts, cashback, rewards and fees",
  }[goal];

  return {
    category: category || "laptop",
    objective: goal,
    objective_label: objectiveLabel,
    winner,
    runner_up: runnerUp,
    ranking,
    spoken_recommendation: winner
      ? `Use ${winner.card_name} at ${winner.merchant}. The listed price is ₹${winner.listed_price_inr.toLocaleString("en-IN")}, you get about ₹${winner.net_value_inr.toLocaleString("en-IN")} back, so the effective cost is ₹${winner.effective_cost_inr.toLocaleString("en-IN")}.`
      : "I could not compare cards because this wallet has no active cards yet. Ask the customer to add a card in PerkPilot.",
    disclaimer: "Confirm the offer at checkout. Bank terms, caps and eligibility can change during the day. Unverified offers are never treated as guaranteed savings.",
  };
}

export function calculateBestPayment(payload = {}) {
  const comparison = compareCards(payload);
  const winner = comparison.winner;
  return {
    ...comparison,
    best_payment: winner
      ? {
          card_id: winner.card_id,
          card_name: winner.card_name,
          merchant: winner.merchant,
          payable_now_inr: winner.payable_now_inr,
          effective_cost_inr: winner.effective_cost_inr,
          net_value_inr: winner.net_value_inr,
          fees_inr: winner.fees_inr,
          why: winner.explanation,
        }
      : null,
    reward_preview: winner ? calculateRewardValue({ card_id: winner.card_id, amount: winner.listed_price_inr }) : null,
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

export { checkOfferEligibility, getRewardBalance, calculateRewardValue };
