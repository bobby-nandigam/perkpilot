import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, getProduct, publicProduct } from "./catalogue.js";
import { ensureParentDir, runtimeDataDir } from "./paths.js";

const walletPath = path.join(runtimeDataDir, "wallet.json");

function now() {
  return new Date().toISOString();
}

function seedDemoUser() {
  const demo = catalog.users.demo;
  return {
    user_id: demo.user_id,
    name: demo.name,
    email: "rahul.sharma@example.com",
    city: demo.city,
    phone: "+919000000001",
    preference: "lowest_cost",
    setup_done: true,
    prefs: defaultPrefs(),
    saved_offers: [],
    bookings: [],
    activity: [],
    created_at: now(),
    cards: demo.cards.map((productId, index) => ({
      id: `demo-card-${index + 1}`,
      product_id: productId,
      last4: index === 0 ? "4412" : "8821",
      nickname: "",
      source: "seed",
      identification: "identified",
      verification: "identified",
      active: true,
      added_at: now(),
    })),
  };
}

function defaultPrefs() {
  return {
    mic: true,
    calls: true,
    push: true,
    cOffers: true,
    cDrops: true,
    cBenefits: true,
    cFollow: false,
    freq: 2,
    autolang: true,
    confirm: true,
    share1: true,
    share2: true,
    lang: "en",
    last_language: "en",
    voice: "aria",
    speed: 1,
  };
}

function emptyStore() {
  return { users: { demo: seedDemoUser() }, sessions: {} };
}

function hydrate(user) {
  if (!user) return null;
  if (user.setup_done == null) user.setup_done = Boolean(user.name);
  if (!user.prefs) user.prefs = defaultPrefs();
  if (!user.saved_offers) user.saved_offers = [];
  if (!user.bookings) user.bookings = [];
  if (!user.activity) user.activity = [];
  if (!user.last_conversation) user.last_conversation = "";
  if (!user.offer_usage) user.offer_usage = {};
  if (!user.reward_balances) user.reward_balances = {};
  return user;
}

function readStore() {
  if (!fs.existsSync(walletPath)) {
    const seeded = emptyStore();
    writeStore(seeded);
    return seeded;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(walletPath, "utf8"));
    if (!parsed.users) parsed.users = {};
    if (!parsed.users.demo) parsed.users.demo = seedDemoUser();
    if (!parsed.sessions) parsed.sessions = {};
    Object.values(parsed.users).forEach(hydrate);
    return parsed;
  } catch (error) {
    throw new Error(`Could not read wallet store: ${error.message}`);
  }
}

function writeStore(store) {
  ensureParentDir(walletPath);
  fs.writeFileSync(walletPath, JSON.stringify(store, null, 2));
}

function mutate(fn) {
  const store = readStore();
  const result = fn(store);
  writeStore(store);
  return result;
}

export function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (String(phone || "").startsWith("+") && digits.length >= 10) return `+${digits}`;
  return "";
}

export function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 4) return "";
  return `+91 •••••• ${digits.slice(-4)}`;
}

export function getUser(userId) {
  const store = readStore();
  return hydrate(store.users[userId] || null);
}

export function findUserByPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  return Object.values(readStore().users).find((user) => user.phone === normalized) || null;
}

export function upsertUserFromPhone(phone) {
  return mutate((store) => {
    const normalized = normalizePhone(phone);
    if (!normalized) throw new Error("Enter a valid 10-digit Indian mobile number.");
    const existing = Object.values(store.users).find((user) => user.phone === normalized);
    if (existing) return existing;
    const user = {
      user_id: `u_${normalized.slice(-10)}`,
      name: "",
      email: "",
      city: "",
      phone: normalized,
    preference: "lowest_cost",
    setup_done: false,
    prefs: defaultPrefs(),
    saved_offers: [],
    bookings: [],
    activity: [],
    created_at: now(),
    cards: [],
  };
    store.users[user.user_id] = user;
    return user;
  });
}

export function updateProfile(userId, patch = {}) {
  return mutate((store) => {
    const user = store.users[userId];
    if (!user) throw new Error("User not found.");
    if (typeof patch.name === "string") user.name = patch.name.trim().slice(0, 80);
    if (typeof patch.email === "string") user.email = patch.email.trim().slice(0, 120);
    if (typeof patch.city === "string") user.city = patch.city.trim().slice(0, 80);
    if (typeof patch.preference === "string") user.preference = patch.preference;
    if (typeof patch.setup_done === "boolean") user.setup_done = patch.setup_done;
    if (patch.prefs && typeof patch.prefs === "object") {
      user.prefs = { ...defaultPrefs(), ...user.prefs, ...patch.prefs };
    }
    return hydrate(user);
  });
}

function decorateCard(entry) {
  const product = getProduct(entry.product_id);
  return {
    id: entry.id,
    product_id: entry.product_id,
    last4: entry.last4 || "",
    nickname: entry.nickname || "",
    source: entry.source,
    identification: entry.identification,
    verification: entry.verification,
    active: entry.active !== false,
    added_at: entry.added_at,
    product: publicProduct(product),
  };
}

export function getWalletView(userId) {
  const user = getUser(userId) || getUser("demo");
  return {
    user_id: user.user_id,
    name: user.name || "",
    email: user.email || "",
    city: user.city || "",
    phone_masked: maskPhone(user.phone),
    preference: user.preference || "lowest_cost",
    setup_done: Boolean(user.setup_done),
    prefs: { ...defaultPrefs(), ...(user.prefs || {}) },
    saved_offers: user.saved_offers || [],
    bookings: user.bookings || [],
    activity: (user.activity || []).slice(0, 30),
    last_conversation: user.last_conversation || "",
    cards: user.cards.map(decorateCard),
    note: "PerkPilot stores card product metadata and an optional last four digits. CVV, PIN, OTP and full card numbers are never stored.",
  };
}

export function getActiveProducts(userId) {
  const friend = catalog.intel?.friend;
  if (friend && userId === friend.user_id) {
    return (friend.cards || []).map((cardId) => getProduct(cardId)).filter(Boolean);
  }
  const user = getUser(userId) || getUser("demo");
  return user.cards
    .filter((card) => card.active !== false)
    .map((card) => getProduct(card.product_id))
    .filter(Boolean);
}

export function addCard(userId, { product_id, last4, nickname, source }) {
  const product = getProduct(product_id);
  if (!product) throw new Error("Choose a recognised card from the catalogue.");
  const cleanedLast4 = String(last4 || "").replace(/\D/g, "").slice(-4);
  return mutate((store) => {
    const user = store.users[userId];
    if (!user) throw new Error("User not found.");
    const duplicate = user.cards.find(
      (card) => card.product_id === product_id && (card.last4 || "") === cleanedLast4 && card.active !== false
    );
    if (duplicate) throw new Error("This card is already in your wallet.");
    const entry = {
      id: `card_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`,
      product_id,
      last4: cleanedLast4,
      nickname: String(nickname || "").trim().slice(0, 40),
      source: source || "manual",
      identification: "identified",
      verification: "identified",
      active: true,
      added_at: now(),
    };
    user.cards.push(entry);
    return decorateCard(entry);
  });
}

export function updateCard(userId, cardId, patch = {}) {
  return mutate((store) => {
    const user = store.users[userId];
    if (!user) throw new Error("User not found.");
    const card = user.cards.find((item) => item.id === cardId);
    if (!card) throw new Error("Card not found.");
    if (typeof patch.nickname === "string") card.nickname = patch.nickname.trim().slice(0, 40);
    if (typeof patch.active === "boolean") card.active = patch.active;
    if (typeof patch.last4 === "string") card.last4 = patch.last4.replace(/\D/g, "").slice(-4);
    return decorateCard(card);
  });
}

export function removeCard(userId, cardId) {
  return mutate((store) => {
    const user = store.users[userId];
    if (!user) throw new Error("User not found.");
    const before = user.cards.length;
    user.cards = user.cards.filter((card) => card.id !== cardId);
    if (user.cards.length === before) throw new Error("Card not found.");
    return { ok: true };
  });
}

export function verifyCard(userId, cardId) {
  return mutate((store) => {
    const user = store.users[userId];
    if (!user) throw new Error("User not found.");
    const card = user.cards.find((item) => item.id === cardId);
    if (!card) throw new Error("Card not found.");
    card.verification = "verified";
    card.verified_at = now();
    card.verification_method = "simulated_bank_consent";
    return decorateCard(card);
  });
}

export function saveSession(token, userId) {
  mutate((store) => {
    store.sessions[token] = { user_id: userId, created_at: now() };
  });
}

export function readSession(token) {
  if (!token) return null;
  const session = readStore().sessions[token];
  if (!session) return null;
  return getUser(session.user_id);
}

export function clearSession(token) {
  if (!token) return;
  mutate((store) => {
    delete store.sessions[token];
  });
}

export function toggleSavedOffer(userId, offerId) {
  return mutate((store) => {
    const user = hydrate(store.users[userId]);
    if (!user) throw new Error("User not found.");
    const id = String(offerId || "");
    if (!id) throw new Error("Offer id is required.");
    const index = user.saved_offers.indexOf(id);
    if (index >= 0) user.saved_offers.splice(index, 1);
    else user.saved_offers.push(id);
    return { saved: index < 0, saved_offers: user.saved_offers };
  });
}

export function addBooking(userId, booking = {}) {
  return mutate((store) => {
    const user = hydrate(store.users[userId]);
    if (!user) throw new Error("User not found.");
    const entry = {
      id: booking.id || `b_${Date.now().toString(36)}`,
      kind: booking.kind || "shop",
      title: String(booking.title || "PerkPilot booking").slice(0, 80),
      when: String(booking.when || "Today").slice(0, 80),
      status: booking.status || "Upcoming",
      ref: booking.ref || `PP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      paid: Number(booking.paid) || 0,
      saved: Number(booking.saved) || 0,
      card_id: booking.card_id || "",
      card_label: String(booking.card_label || "").slice(0, 40),
      verb: booking.verb || "book",
      created_at: booking.created_at || now(),
    };
    user.bookings.unshift(entry);
    user.activity.unshift({
      id: `a_${Date.now().toString(36)}`,
      kind: "booking",
      title: entry.title,
      when: "Just now",
      mode: "In app",
      lang: user.prefs?.lang || "en",
      outcome: `Paid ₹${entry.paid.toLocaleString("en-IN")} · saved ₹${entry.saved.toLocaleString("en-IN")}`,
    });
    return entry;
  });
}

function talkEntry(user, item = {}) {
  return {
    id: item.id || item.execution_id || `t_${Date.now().toString(36)}`,
    execution_id: item.execution_id || "",
    kind: item.kind || "talk",
    title: String(item.title || "Talked with Perky").slice(0, 80),
    when: item.when || "Just now",
    mode: item.mode || "In app",
    lang: item.lang || user.prefs?.last_language || user.prefs?.lang || "en",
    dur: item.dur || "",
    outcome: String(item.outcome || "Conversation ended").slice(0, 160),
    summary: String(item.summary || "").slice(0, 280),
    tools: Array.isArray(item.tools) ? item.tools.slice(0, 8) : [],
    lines: Array.isArray(item.lines) ? item.lines.slice(0, 12) : [],
  };
}

export function addActivity(userId, item = {}) {
  return mutate((store) => {
    const user = hydrate(store.users[userId]);
    if (!user) throw new Error("User not found.");
    const entry = talkEntry(user, item);
    user.activity.unshift(entry);
    user.activity = user.activity.slice(0, 40);
    return entry;
  });
}

export function upsertTalk(userId, item = {}) {
  return mutate((store) => {
    const user = hydrate(store.users[userId]);
    if (!user) throw new Error("User not found.");
    const entry = talkEntry(user, item);
    const existingIndex = user.activity.findIndex((activity) => {
      if (entry.execution_id && activity.execution_id === entry.execution_id) return true;
      return (
        !activity.execution_id &&
        activity.kind !== "booking" &&
        activity.title === "Talked with Perky" &&
        activity.when === "Just now"
      );
    });
    if (existingIndex >= 0) user.activity[existingIndex] = { ...user.activity[existingIndex], ...entry };
    else user.activity.unshift(entry);
    user.activity = user.activity.slice(0, 40);
    return existingIndex >= 0 ? user.activity[existingIndex] : entry;
  });
}

export function rememberConversation(userId, { last_language, last_conversation, follow_language } = {}) {
  return mutate((store) => {
    const user = hydrate(store.users[userId]);
    if (!user) throw new Error("User not found.");
    if (last_language) {
      user.prefs = { ...defaultPrefs(), ...user.prefs, last_language };
      if (follow_language) user.prefs.lang = last_language === "hi" && user.prefs.lang === "hl" ? "hl" : last_language;
    }
    if (typeof last_conversation === "string") user.last_conversation = last_conversation.slice(0, 400);
    return hydrate(user);
  });
}
