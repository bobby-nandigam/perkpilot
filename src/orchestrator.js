import { catalog } from "./catalogue.js";
import {
  calculateBestPayment,
  compareCards,
  getCardBenefits,
  getCardDetails,
  getUserWallet,
  searchOffers,
} from "./engine.js";
import { checkOfferEligibility } from "./eligibility.js";
import { calculateRewardValue, getRewardBalance } from "./rewards.js";
import { emit } from "./store.js";

const DEFAULT_USER_ID = process.env.DEMO_USER_ID || "demo";

function money(value) {
  return Math.round(Number(value) || 0);
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

export function classifyIntent(utterance = "") {
  const text = String(utterance || "").toLowerCase();
  if (includesAny(text, ["cvv", "pin", "otp", "password", "card number", "full card"])) {
    return { intent: "unauthorized", category: "security", missing: [], tools: [] };
  }
  if (includesAny(text, ["add my", "add a card", "scan", "new card", "link card"])) {
    return { intent: "add_card", category: "cards", missing: [], tools: ["get_user_wallet"] };
  }
  if (includesAny(text, ["which cards", "what cards", "wallet", "connected"])) {
    return { intent: "wallet", category: "cards", missing: [], tools: ["get_user_wallet"] };
  }
  if (includesAny(text, ["friend", "priya", "family card", "shared"])) {
    return { intent: "friend_compare", category: "circle", missing: [], tools: ["get_user_wallet", "compare_friend_cards"] };
  }
  if (includesAny(text, ["reward point", "points balance", "how many points", "redeem"])) {
    return { intent: "rewards", category: "rewards", missing: [], tools: ["get_user_wallet", "get_reward_balance", "calculate_reward_value"] };
  }
  if (includesAny(text, ["benefit", "lounge", "what does", "annual fee"])) {
    return { intent: "benefits", category: "cards", missing: ["card_name"], tools: ["get_user_wallet", "get_card_details", "get_card_benefits"] };
  }
  if (includesAny(text, ["hotel", "stay", "resort", "room"])) {
    return { intent: "hotel", category: "travel", missing: ["city"], tools: ["get_user_wallet", "search_travel", "calculate_best_payment"] };
  }
  if (includesAny(text, ["flight", "goa", "fly", "airport to", "delhi to"])) {
    return { intent: "flight", category: "travel", missing: ["route"], tools: ["get_user_wallet", "search_travel", "calculate_best_payment"] };
  }
  if (includesAny(text, ["cab", "uber", "ola", "ride", "taxi"])) {
    return { intent: "cab", category: "mobility", missing: [], tools: ["get_user_wallet", "search_cabs", "calculate_best_payment"] };
  }
  if (includesAny(text, ["dinner", "food", "swiggy", "zomato", "eat"])) {
    return { intent: "food", category: "food", missing: [], tools: ["get_user_wallet", "search_offers", "compare_cards"] };
  }
  if (includesAny(text, ["offer", "discount", "cashback", "deal"])) {
    return { intent: "offers", category: "offers", missing: [], tools: ["get_user_wallet", "search_offers", "check_offer_eligibility"] };
  }
  if (includesAny(text, ["laptop", "buy", "which card", "pay", "macbook", "shop"])) {
    return {
      intent: "purchase",
      category: includesAny(text, ["laptop", "macbook"]) ? "laptop" : "shopping",
      missing: [],
      tools: ["get_user_wallet", "get_card_benefits", "search_offers", "check_offer_eligibility", "compare_cards", "calculate_best_payment"],
    };
  }
  return {
    intent: "discover",
    category: "shopping",
    missing: ["what they want to buy or book"],
    tools: ["get_user_wallet"],
  };
}

function missingFor(plan, payload) {
  const missing = [];
  if (plan.intent === "benefits" && !payload.card_name && !payload.card_id) missing.push("card_name");
  if (plan.intent === "hotel" && !payload.city && !payload.merchant) missing.push("city");
  if (plan.intent === "flight" && !payload.route && !payload.merchant) missing.push("route");
  if (plan.intent === "purchase" && !payload.amount && plan.category !== "laptop") missing.push("amount");
  return missing;
}

function rankInventory(items, userId, objective) {
  return items.map((item) => {
    const comparison = calculateBestPayment({
      merchant: item.merchant_id,
      amount: item.price_inr,
      category: item.category,
      user_id: userId,
      objective,
    });
    const winner = comparison.winner;
    const fees = money(item.fee_inr) + money(winner?.fees_inr);
    const net = money(winner?.net_value_inr);
    return {
      ...item,
      card_id: winner?.card_id || null,
      card_name: winner?.card_name || null,
      discount_inr: money(winner?.instant_discount_inr) + money(winner?.cashback_inr),
      reward_value_inr: money(winner?.reward_value_inr),
      fees_inr: fees,
      net_value_inr: net,
      effective_cost_inr: money(item.price_inr) + fees - net,
      applied_offers: winner?.applied_offers || [],
      spoken: winner
        ? `${item.title} with ${winner.card_name} comes to about ₹${(money(item.price_inr) + fees - net).toLocaleString("en-IN")}.`
        : `${item.title} is listed at ₹${money(item.price_inr).toLocaleString("en-IN")}.`,
    };
  }).sort((a, b) => a.effective_cost_inr - b.effective_cost_inr);
}

export function searchTravel({ user_id, kind, city, route, objective } = {}) {
  const userId = user_id || DEFAULT_USER_ID;
  const travelKind = String(kind || (city ? "hotel" : "flight")).toLowerCase();
  const inventory = travelKind === "hotel" ? catalog.intel?.travel?.hotels || [] : catalog.intel?.travel?.flights || [];
  const options = rankInventory(inventory, userId, objective);
  const result = {
    kind: travelKind,
    route: route || (travelKind === "hotel" ? city || "Goa" : "Delhi to Goa"),
    options,
    winner: options[0] || null,
    spoken_recommendation: options[0]?.spoken || "I could not find a travel option just now.",
    note: "Fares are a hackathon catalogue. Payment stays on the partner checkout after you approve.",
  };
  emit("travel_options_ready", { user_id: userId, conversation_id: userId, payload: result });
  return result;
}

export function searchCabs({ user_id, objective } = {}) {
  const userId = user_id || DEFAULT_USER_ID;
  const options = rankInventory(catalog.intel?.cabs || [], userId, objective);
  const result = {
    kind: "cab",
    route: "Indiranagar to Kempegowda Airport",
    options,
    winner: options[0] || null,
    spoken_recommendation: options[0]?.spoken || "I could not find a cab just now.",
    note: "Cab search is simulated. You approve before any booking handoff.",
  };
  emit("travel_options_ready", { user_id: userId, conversation_id: userId, payload: result });
  return result;
}

export function compareFriendCards({ user_id, category, amount, merchant } = {}) {
  const own = getUserWallet({ user_id });
  const friend = catalog.intel?.friend;
  if (!friend?.share_benefits) {
    return { allowed: false, message: "The other person has not authorised sharing card benefits." };
  }
  const ownCompare = compareCards({ user_id, category: category || "laptop", amount: amount || 80000, merchant });
  const friendCompare = compareCards({
    user_id: friend.user_id,
    category: category || "laptop",
    amount: amount || 80000,
    merchant,
    cards: friend.cards.join(", "),
  });
  const result = {
    allowed: true,
    you: { name: own.name, winner: ownCompare.winner, cards: own.cards },
    friend: { name: friend.name, winner: friendCompare.winner, cards: friend.cards, note: friend.note },
    spoken_recommendation:
      ownCompare.winner && friendCompare.winner
        ? `Your best option is ${ownCompare.winner.card_name}. ${friend.name}'s shared cards would use ${friendCompare.winner.card_name}.`
        : "I need both wallets to compare.",
  };
  emit("friend_comparison_ready", { user_id: user_id || DEFAULT_USER_ID, payload: result });
  return result;
}

export function planConversation(payload = {}) {
  const utterance = payload.utterance || payload.query || payload.text || "";
  const plan = classifyIntent(utterance);
  const missing = missingFor(plan, payload);
  const result = {
    utterance,
    ...plan,
    missing,
    ask: missing.length
      ? `I still need ${missing.join(" and ")} before I can recommend a card.`
      : plan.intent === "unauthorized"
        ? "I will never ask for CVV, PIN, OTP or a full card number."
        : "I have enough to check the wallet and verified offers.",
    requires_approval: ["purchase", "flight", "hotel", "cab", "food"].includes(plan.intent),
  };
  emit("intent_planned", { user_id: payload.user_id || DEFAULT_USER_ID, payload: result });
  return result;
}

export function requestApproval(payload = {}) {
  const userId = payload.user_id || DEFAULT_USER_ID;
  const comparison = payload.winner
    ? payload
    : calculateBestPayment({
        user_id: userId,
        merchant: payload.merchant,
        amount: payload.amount,
        category: payload.category || "laptop",
        objective: payload.objective,
      });
  const winner = comparison.winner || comparison.best_payment;
  const result = {
    requires_approval: true,
    approved: false,
    action: payload.action || "checkout_handoff",
    winner,
    spoken: winner
      ? `The effective price is ₹${money(winner.effective_cost_inr).toLocaleString("en-IN")} with ${winner.card_name}. Shall I open the secure checkout?`
      : "I need a recommendation before asking for approval.",
    note: "PerkPilot never collects card details, OTPs or payment authorization. Checkout stays with the merchant or bank.",
  };
  emit("approval_needed", { user_id: userId, conversation_id: userId, payload: result });
  return result;
}

export function runDiscovery(payload = {}) {
  const userId = payload.user_id || DEFAULT_USER_ID;
  const plan = planConversation({ ...payload, user_id: userId });
  const steps = [];
  const wallet = getUserWallet({ user_id: userId });
  steps.push({ tool: "get_user_wallet", ok: true });
  emit("wallet_context_ready", { user_id: userId, payload: wallet });

  if (plan.intent === "unauthorized") {
    return { plan, wallet, steps, blocked: true, spoken: plan.ask };
  }
  if (plan.intent === "add_card") {
    emit("add_card_prompt", { user_id: userId, payload: { screen: "add" } });
    return {
      plan,
      wallet,
      steps,
      spoken: "Open PerkPilot, tap Add card, then scan, upload or search. I will stay on the call.",
    };
  }
  if (plan.missing.length && plan.intent !== "purchase") {
    return { plan, wallet, steps, spoken: plan.ask };
  }
  if (plan.intent === "wallet") {
    return { plan, wallet, steps, spoken: wallet.cards.map((card) => card.name).join(", ") || "No cards are connected yet." };
  }
  if (plan.intent === "rewards") {
    const balances = getRewardBalance({ user_id: userId });
    steps.push({ tool: "get_reward_balance", ok: true });
    const preview = calculateRewardValue({ card_id: wallet.cards[0]?.card_id, amount: payload.amount || 80000 });
    steps.push({ tool: "calculate_reward_value", ok: true });
    return { plan, wallet, balances, preview, steps, spoken: `Estimated reward value across the wallet is ₹${balances.total_estimated_value_inr.toLocaleString("en-IN")}.` };
  }
  if (plan.intent === "benefits") {
    const cardName = payload.card_name || wallet.cards[0]?.name;
    const details = getCardDetails({ card_name: cardName, user_id: userId });
    const benefits = getCardBenefits({ card_name: cardName, user_id: userId });
    steps.push({ tool: "get_card_details", ok: details.found }, { tool: "get_card_benefits", ok: benefits.found });
    return { plan, wallet, details, benefits, steps, spoken: benefits.found ? `${benefits.name}: ${(benefits.benefits || [])[0]}` : benefits.message };
  }
  if (plan.intent === "friend_compare") {
    const comparison = compareFriendCards({ user_id: userId, category: payload.category, amount: payload.amount, merchant: payload.merchant });
    steps.push({ tool: "compare_friend_cards", ok: comparison.allowed });
    return { plan, wallet, comparison, steps, spoken: comparison.spoken_recommendation };
  }
  if (plan.intent === "flight" || plan.intent === "hotel") {
    const travel = searchTravel({ user_id: userId, kind: plan.intent, city: payload.city, route: payload.route, objective: payload.objective });
    steps.push({ tool: "search_travel", ok: true });
    const approval = requestApproval({ user_id: userId, winner: travel.winner, action: "travel_handoff" });
    return { plan, wallet, travel, approval, steps, spoken: travel.spoken_recommendation };
  }
  if (plan.intent === "cab") {
    const cabs = searchCabs({ user_id: userId, objective: payload.objective });
    steps.push({ tool: "search_cabs", ok: true });
    const approval = requestApproval({ user_id: userId, winner: cabs.winner, action: "cab_handoff" });
    return { plan, wallet, cabs, approval, steps, spoken: cabs.spoken_recommendation };
  }

  const benefits = wallet.cards.map((card) => getCardBenefits({ card_id: card.card_id, user_id: userId }));
  steps.push({ tool: "get_card_benefits", ok: true });
  const offers = searchOffers({
    user_id: userId,
    merchant: payload.merchant,
    category: payload.category || plan.category,
    amount: payload.amount || (plan.category === "laptop" ? 80000 : payload.amount),
  });
  steps.push({ tool: "search_offers", ok: true });
  emit("offers_ready", { user_id: userId, payload: offers });
  const sampleOffer = offers.results.flatMap((row) => row.offers)[0];
  const eligibility = sampleOffer
    ? checkOfferEligibility({
        offer_id: sampleOffer.offer_id,
        user_id: userId,
        amount: payload.amount || 80000,
        merchant: sampleOffer.merchant_id,
      })
    : { eligible: false, reasons: ["No verified offer matched this wallet."] };
  steps.push({ tool: "check_offer_eligibility", ok: true });
  const comparison = calculateBestPayment({
    user_id: userId,
    merchant: payload.merchant,
    category: payload.category || plan.category,
    amount: payload.amount || (plan.category === "laptop" ? 80000 : undefined),
    objective: payload.objective,
    cards: payload.cards,
  });
  steps.push({ tool: "compare_cards", ok: true }, { tool: "calculate_best_payment", ok: true });
  emit("offer_comparison_ready", {
    user_id: userId,
    conversation_id: userId,
    payload: {
      category: comparison.category,
      recommendations: (comparison.ranking || []).slice(0, 5).map((item) => ({
        provider: item.merchant,
        card_name: item.card_name,
        base_price: item.listed_price_inr,
        eligible_discount: item.net_value_inr,
        effective_cost: item.effective_cost_inr,
      })),
      winner: comparison.winner,
      spoken_recommendation: comparison.spoken_recommendation,
    },
  });
  const approval = requestApproval({ user_id: userId, winner: comparison.winner });
  return {
    plan,
    wallet,
    benefits,
    offers,
    eligibility,
    comparison,
    approval,
    steps,
    spoken: comparison.spoken_recommendation,
  };
}
