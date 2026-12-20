import { catalog, getProduct } from "./catalogue.js";
import { compareCards } from "./engine.js";
import { checkOfferEligibility } from "./eligibility.js";
import { enrichOffer } from "./offers.js";
import { getRewardBalance } from "./rewards.js";
import { getWalletView } from "./wallet.js";

function merchantName(merchantId) {
  return catalog.merchants.find((item) => item.merchant_id === merchantId)?.name || merchantId;
}

function decorateOffer(offer, userId) {
  const enriched = enrichOffer(offer);
  const product = getProduct(offer.card_id);
  const merchant = merchantName(offer.merchant_id);
  const merchantRow = catalog.merchants.find((item) => item.merchant_id === offer.merchant_id);
  const eligibility = userId
    ? checkOfferEligibility({
        offer_id: offer.offer_id,
        card_id: offer.card_id,
        merchant: offer.merchant_id,
        amount: offer.min_transaction_inr || 0,
        user_id: userId,
      })
    : null;
  return {
    id: offer.offer_id,
    offer_id: offer.offer_id,
    merchant,
    merchant_id: offer.merchant_id,
    cat: offer.category || "shopping",
    text: offer.terms,
    card_id: offer.card_id,
    card_name: product?.name || offer.bank,
    bank: offer.bank,
    bank_id: product?.bank_id || "",
    ends: offer.ends || "Ongoing",
    urgent: Boolean(offer.urgent),
    mono: (merchant[0] || "P").toUpperCase(),
    logo: merchantRow?.logo || offer.logo || `/media/merchant/${offer.merchant_id}`,
    image: merchantRow?.image || `/media/merchant/${offer.merchant_id}/cover`,
    bank_logo: product?.logo || offer.bank_logo || "",
    source_url: enriched.verification_source,
    live_snippet: offer.live_snippet || "",
    checked_at: offer.checked_at || enriched.last_verified,
    verified: Boolean(enriched.independently_verified),
    discount_type: offer.discount_type,
    discount_percent: enriched.discount_percent,
    max_discount_inr: enriched.max_discount_inr,
    min_transaction_inr: enriched.min_transaction_inr,
    last_verified: offer.checked_at || enriched.last_verified,
    source_confidence: enriched.source_confidence,
    status: enriched.status,
    expired: enriched.expired,
    eligible: eligibility ? eligibility.eligible : Boolean(offer.verified) && !enriched.expired,
    eligibility_reasons: eligibility?.reasons || [],
  };
}

export function listOffers({ user_id, q = "", cat = "all", savedOnly = false } = {}) {
  const wallet = user_id ? getWalletView(user_id) : null;
  const owned = new Set((wallet?.cards || []).filter((card) => card.active).map((card) => card.product_id));
  const saved = new Set(wallet?.saved_offers || []);
  const needle = String(q || "").toLowerCase();
  let offers = catalog.offers.map((offer) => decorateOffer(offer, user_id));
  if (user_id) offers = offers.filter((offer) => owned.has(offer.card_id));
  if (cat && cat !== "all") offers = offers.filter((offer) => offer.cat === cat);
  if (savedOnly) offers = offers.filter((offer) => saved.has(offer.id));
  if (needle) {
    offers = offers.filter((offer) => `${offer.merchant} ${offer.text} ${offer.card_name}`.toLowerCase().includes(needle));
  }
  return {
    offers: offers.map((offer) => ({ ...offer, saved: saved.has(offer.id) })),
    matched_to_wallet: owned.size > 0,
  };
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function monthBars(bookings) {
  const now = new Date();
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const stamp = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push({
      label: stamp.toLocaleString("en-IN", { month: "short" }),
      key: `${stamp.getFullYear()}-${stamp.getMonth()}`,
      value: 0,
    });
  }
  for (const booking of bookings) {
    const parsed = Date.parse(booking.created_at || "");
    const stamp = Number.isNaN(parsed) ? now : new Date(parsed);
    const key = `${stamp.getFullYear()}-${stamp.getMonth()}`;
    const bucket = months.find((month) => month.key === key);
    if (bucket) bucket.value += Number(booking.saved) || 0;
  }
  return months.map((month) => [month.label, month.value]);
}

export function homeDashboard(userId) {
  const wallet = getWalletView(userId);
  const offers = listOffers({ user_id: userId }).offers;
  const savedMonth = (wallet.bookings || []).reduce((sum, booking) => sum + (Number(booking.saved) || 0), 0);
  const feed = [];

  if (!wallet.cards.length) {
    feed.push({
      id: "add-card",
      icon: "wallet",
      tone: "accent",
      title: "Add the cards you already carry",
      body: "Scan, upload or search. Perky never asks for CVV, PIN or a full card number.",
      cta: "Add a card",
      go: "add",
    });
  }

  for (const offer of offers.filter((item) => item.urgent).slice(0, 2)) {
    feed.push({
      id: offer.id,
      icon: offer.cat === "travel" ? "plane" : "tag",
      tone: "warn",
      title: `${offer.merchant}: ${offer.ends}`,
      body: `${offer.card_name} qualifies. ${offer.text}`,
      cta: "Ask Perky",
      scenario: offer.cat === "travel" ? "flight" : offer.cat === "food" ? "food" : "shop",
    });
  }

  if (wallet.cards.some((card) => card.product_id === "icici-amazon-pay" || card.product_id === "hdfc-regalia")) {
    feed.push({
      id: "laptop",
      icon: "bag",
      tone: "save",
      title: "Laptop deal: compare Amazon, Croma and Flipkart",
      body: "Perky ranks your cards by effective cost after verified offers, cashback and rewards.",
      cta: "Compare now",
      scenario: "shop",
    });
  }

  const unused = wallet.cards
    .flatMap((card) => (card.product?.benefits || []).map((benefit) => ({ card, benefit })))
    .filter((item) => /lounge|unused|complimentary/i.test(item.benefit))
    .slice(0, 2);
  for (const item of unused) {
    if (feed.length >= 3) break;
    feed.push({
      id: `benefit-${item.card.id}`,
      icon: "spark",
      tone: "accent",
      title: item.benefit,
      body: `${item.card.product.name} still has this benefit on the catalogue.`,
      cta: "Ask Perky",
      scenario: "flight",
    });
  }

  return {
    greeting: greeting(),
    name: wallet.name || "there",
    date: new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }),
    saved_month: savedMonth,
    months: monthBars(wallet.bookings || []),
    feed: feed.slice(0, 3),
    cards: wallet.cards,
    inbound_number: "",
  };
}

export function activityView(userId) {
  const wallet = getWalletView(userId);
  return {
    talks: (wallet.activity || []).filter((item) => item.kind !== "booking"),
    bookings: wallet.bookings || [],
    watch: {
      route: "Laptop price watch",
      date: "Amazon · Croma · Flipkart",
      airline: "Best effective cost",
      target: 76000,
      now: 76000,
      series: [80000, 79499, 79200, 78500, 77800, 76800, 76000],
    },
  };
}

export function alertsView(userId) {
  const wallet = getWalletView(userId);
  const offers = listOffers({ user_id: userId }).offers;
  const alerts = [];
  for (const offer of offers.filter((item) => item.urgent)) {
    alerts.push({
      id: offer.id,
      group: "Today",
      icon: "tag",
      title: `${offer.merchant} · ${offer.ends}`,
      body: `${offer.card_name}: ${offer.text}`,
      time: "Now",
      unread: true,
    });
  }
  for (const card of wallet.cards.filter((item) => item.verification !== "verified")) {
    alerts.push({
      id: `verify-${card.id}`,
      group: "Today",
      icon: "wallet",
      title: `${card.product?.name || "Card"} is identified`,
      body: "Ownership is still unverified. You can simulate bank consent from the wallet.",
      time: "Wallet",
      unread: true,
    });
  }
  for (const booking of (wallet.bookings || []).slice(0, 2)) {
    alerts.push({
      id: booking.id,
      group: "Earlier",
      icon: "check",
      title: "Booking recorded",
      body: `${booking.title}. Ref ${booking.ref}.`,
      time: booking.when,
      unread: false,
    });
  }
  if (!alerts.length) {
    alerts.push({
      id: "ready",
      group: "Today",
      icon: "spark",
      title: "Perky is ready",
      body: "Ask which card to use, or add another card to the wallet.",
      time: "Now",
      unread: false,
    });
  }
  return { alerts };
}

export function insightsView(userId) {
  const wallet = getWalletView(userId);
  const bookings = wallet.bookings || [];
  const total = bookings.reduce((sum, booking) => sum + (Number(booking.saved) || 0), 0);
  const byCardMap = new Map();
  for (const booking of bookings) {
    const key = booking.card_label || booking.card_id || "Wallet";
    byCardMap.set(key, (byCardMap.get(key) || 0) + (Number(booking.saved) || 0));
  }
  const comparison = wallet.cards.length
    ? compareCards({ user_id: userId, category: "laptop", amount: 80000 })
    : null;
  const rewards = getRewardBalance({ user_id: userId });
  const laptopSave = comparison?.winner
    ? Math.max(0, (comparison.ranking.at(-1)?.effective_cost_inr || 80000) - comparison.winner.effective_cost_inr)
    : 0;
  return {
    total_saved: total,
    months: monthBars(bookings),
    by_card: [...byCardMap.entries()],
    by_cat: [
      ["Shopping", bookings.filter((item) => item.kind === "shop").reduce((sum, item) => sum + item.saved, 0)],
      ["Travel", bookings.filter((item) => item.kind === "flight" || item.kind === "hotel").reduce((sum, item) => sum + item.saved, 0)],
      ["Mobility", bookings.filter((item) => item.kind === "cab").reduce((sum, item) => sum + item.saved, 0)],
    ],
    tip: comparison?.spoken_recommendation || "Add a card so Perky can compare effective cost across your wallet.",
    laptop_save: laptopSave,
    winner: comparison?.winner || null,
    rewards,
  };
}
