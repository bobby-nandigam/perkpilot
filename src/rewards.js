import { catalog, getProduct, resolveCard } from "./catalogue.js";
import { getActiveProducts, getUser, getWalletView } from "./wallet.js";

function seededBalance(userId, cardId) {
  const intel = catalog.intel?.reward_balances || {};
  return intel[userId]?.[cardId] || intel.demo?.[cardId] || null;
}

function estimateBalance(card) {
  if (card.reward_rule) {
    return {
      points: 4200,
      unit: `${card.bank} reward points`,
      program: card.reward_program?.name || `${card.bank} rewards`,
      estimated: true,
    };
  }
  if (card.cashback) {
    return {
      points: 0,
      unit: "cashback rupees",
      program: card.reward_program?.name || `${card.bank} cashback`,
      cashback_inr: 0,
      estimated: true,
    };
  }
  return {
    points: 0,
    unit: "none",
    program: "No reward programme",
    estimated: true,
  };
}

export function getRewardBalance({ user_id, card_id, card_name } = {}) {
  const wallet = getWalletView(user_id);
  const user = getUser(wallet.user_id);
  const requested = resolveCard(card_id || card_name);
  const cards = requested
    ? getActiveProducts(wallet.user_id).filter((card) => card.card_id === requested.card_id)
    : getActiveProducts(wallet.user_id);

  const balances = cards.map((card) => {
    const stored = user?.reward_balances?.[card.card_id] || seededBalance(wallet.user_id, card.card_id);
    const base = stored || estimateBalance(card);
    const pointValue = card.reward_rule?.point_value_inr || 0;
    const value = card.reward_rule ? Math.round((Number(base.points) || 0) * pointValue) : Number(base.cashback_inr || base.points || 0);
    return {
      card_id: card.card_id,
      card_name: card.name,
      bank: card.bank,
      points: Number(base.points) || 0,
      unit: base.unit,
      program: base.program,
      estimated: Boolean(base.estimated),
      point_value_inr: pointValue || null,
      estimated_value_inr: value,
    };
  });

  return {
    user_id: wallet.user_id,
    balances,
    total_estimated_value_inr: balances.reduce((sum, item) => sum + item.estimated_value_inr, 0),
    note: "Reward balances are demo figures unless a bank feed is connected. PerkPilot never asks for internet banking passwords.",
  };
}

export function calculateRewardValue({ card_id, card_name, points, amount } = {}) {
  const card = resolveCard(card_id || card_name);
  if (!card) {
    return { found: false, message: "Card not recognised. Pick a card from the wallet." };
  }
  const product = getProduct(card.card_id);
  const spend = Math.round(Number(amount) || 0);
  const givenPoints = Number(points);

  if (product.reward_rule) {
    const earned = Number.isFinite(givenPoints) && givenPoints > 0
      ? givenPoints
      : Math.floor(spend / 150) * product.reward_rule.points_per_150;
    const value = Math.round(earned * product.reward_rule.point_value_inr);
    return {
      found: true,
      card_id: product.card_id,
      card_name: product.name,
      kind: "points",
      points: earned,
      point_value_inr: product.reward_rule.point_value_inr,
      value_inr: value,
      label: `${earned} reward points ≈ ₹${value.toLocaleString("en-IN")}`,
      redemption: product.redemption,
    };
  }

  if (product.cashback) {
    const percent = product.cashback.default_percent ?? product.cashback.other_percent ?? 0;
    let value = (spend * percent) / 100;
    if (product.cashback.cap_inr) value = Math.min(value, product.cashback.cap_inr);
    return {
      found: true,
      card_id: product.card_id,
      card_name: product.name,
      kind: "cashback",
      percent,
      value_inr: Math.round(value),
      label: `${percent}% cashback ≈ ₹${Math.round(value).toLocaleString("en-IN")}`,
      redemption: product.redemption,
    };
  }

  return {
    found: true,
    card_id: product.card_id,
    card_name: product.name,
    kind: "none",
    value_inr: 0,
    label: "No extra reward value on this variant.",
    redemption: product.redemption,
  };
}
