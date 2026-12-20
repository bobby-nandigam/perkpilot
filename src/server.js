import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  clearCookie,
  clearOtpCookie,
  otpCookie,
  parseCookies,
  sessionCookie,
  startOtp,
  verifyOtp,
  verifySessionToken,
} from "./auth.js";
import { bundledDataDir, ensureRuntimeData, isVercel } from "./paths.js";
import { listBanks, liveStatus, publicProduct, searchProducts, getProduct } from "./catalogue.js";
import { getMedia } from "./media.js";
import { refreshLiveCatalog, startLiveSync } from "./sync.js";
import {
  calculateBestPayment,
  compareCards,
  getCardBenefits,
  getCardDetails,
  getUserWallet,
  searchOffers,
} from "./engine.js";
import { checkOfferEligibility } from "./eligibility.js";
import { handleMcpRpc } from "./mcp.js";
import {
  compareFriendCards,
  planConversation,
  requestApproval,
  runDiscovery,
  searchCabs,
  searchTravel,
} from "./orchestrator.js";
import { calculateRewardValue, getRewardBalance } from "./rewards.js";
import { conversationContext, persistWebhook, rememberSession } from "./calls.js";
import { activityView, alertsView, homeDashboard, insightsView, listOffers } from "./dashboard.js";
import { identifyCard } from "./identify.js";
import { resolveAgentLanguage } from "./language.js";
import { emit, recordToolCall, recordWebhook, snapshot, state, subscribe } from "./store.js";
import {
  addActivity,
  addBooking,
  addCard,
  clearSession,
  findUserByPhone,
  getUser,
  getWalletView,
  readSession,
  removeCard,
  saveSession,
  toggleSavedOffer,
  updateCard,
  updateProfile,
  upsertUserFromPhone,
  verifyCard,
} from "./wallet.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 8787);
const toolSecret = process.env.TOOL_SECRET || "";
const runtimePath = path.join(bundledDataDir, "runtime.json");

function loadRuntime() {
  if (!fs.existsSync(runtimePath)) return;
  try {
    const runtime = JSON.parse(fs.readFileSync(runtimePath, "utf8"));
    state.agent_id = runtime.agent_id || state.agent_id;
    state.inbound_number = runtime.inbound_number || "";
    state.public_base_url = runtime.public_base_url || state.public_base_url;
  } catch {
    // Ignore a partial runtime file during first boot.
  }
}

function currentAgentId() {
  loadRuntime();
  return state.agent_id || process.env.BOLNA_AGENT_ID || "";
}

ensureRuntimeData();
loadRuntime();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "../public")));

function readPayload(req) {
  return { ...(req.query || {}), ...(req.body || {}) };
}

function requireToolSecret(req, res, next) {
  if (!toolSecret) return next();
  const header = req.get("x-perkpilot-secret") || req.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  if (token === toolSecret) return next();
  return res.status(401).json({ error: "Unauthorized tool call" });
}

function sessionUser(req) {
  const cookies = parseCookies(req.get("cookie"));
  const token = cookies.pp_session;
  const stored = readSession(token);
  if (stored) return stored;
  const signed = verifySessionToken(token);
  if (!signed) return null;
  return getUser(signed.user_id) || (signed.phone ? findUserByPhone(signed.phone) || upsertUserFromPhone(signed.phone) : null);
}

function requireUser(req, res, next) {
  const user = sessionUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to continue." });
  req.user = user;
  next();
}

function handleTool(name, fn) {
  return (req, res) => {
    const payload = readPayload(req);
    if (!payload.user_id) payload.user_id = process.env.DEMO_USER_ID || "demo";
    try {
      const result = fn(payload);
      recordToolCall(name, payload, result);
      res.json(result);
    } catch (error) {
      const failure = { error: error.message || "Tool failed" };
      recordToolCall(name, payload, failure);
      res.status(500).json(failure);
    }
  };
}

function sendError(res, error, status = 400) {
  res.status(status).json({ error: error.message || "Request failed" });
}

app.get("/health", (_req, res) => {
  loadRuntime();
  res.json({
    ok: true,
    phase: 3,
    agent_id: currentAgentId() || null,
    public_base_url: state.public_base_url || process.env.PUBLIC_BASE_URL || null,
    inbound_number: state.inbound_number || null,
  });
});

app.get("/api/state", (_req, res) => {
  loadRuntime();
  res.json(snapshot());
});

app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: "hello", payload: snapshot() })}\n\n`);
  const unsubscribe = subscribe((event) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  });
  req.on("close", unsubscribe);
});

app.post("/api/auth/start", (req, res) => {
  try {
    const result = startOtp(req.body?.phone);
    res.setHeader("Set-Cookie", otpCookie(result.phone, result.demo_otp));
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/auth/verify", (req, res) => {
  try {
    const cookies = parseCookies(req.get("cookie"));
    const { user, token } = verifyOtp(req.body?.phone, req.body?.otp, cookies.pp_otp);
    saveSession(token, user.user_id);
    res.setHeader("Set-Cookie", [clearOtpCookie(), sessionCookie(token)]);
    res.json({ user: getWalletView(user.user_id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/auth/logout", (req, res) => {
  const cookies = parseCookies(req.get("cookie"));
  clearSession(cookies.pp_session);
  res.setHeader("Set-Cookie", clearCookie());
  res.json({ ok: true });
});

app.get("/api/session", (req, res) => {
  const user = sessionUser(req);
  if (!user) return res.json({ user: null });
  res.json({ user: getWalletView(user.user_id) });
});

app.get("/api/me", requireUser, (req, res) => {
  res.json(getWalletView(req.user.user_id));
});

app.patch("/api/me", requireUser, (req, res) => {
  try {
    updateProfile(req.user.user_id, req.body || {});
    const view = getWalletView(req.user.user_id);
    emit("wallet_updated", { user_id: req.user.user_id });
    res.json(view);
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/catalogue/banks", (_req, res) => {
  res.json({ banks: listBanks(), live: liveStatus() });
});

app.get("/api/catalogue/live", (_req, res) => {
  res.json(liveStatus());
});

app.post("/api/catalogue/refresh", async (_req, res) => {
  try {
    const live = await refreshLiveCatalog({ prefetch: !isVercel });
    res.json({ ok: true, live: liveStatus(), synced_at: live.synced_at });
  } catch (error) {
    sendError(res, error, 500);
  }
});

app.get("/media/:kind/:id/:variant", async (req, res) => {
  try {
    const image = await getMedia(req.params.kind, req.params.id, req.params.variant);
    res.setHeader("Content-Type", image.type);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(image.buffer);
  } catch (error) {
    res.status(404).json({ error: "Logo unavailable" });
  }
});

app.get("/media/:kind/:id", async (req, res) => {
  try {
    const image = await getMedia(req.params.kind, req.params.id, "logo");
    res.setHeader("Content-Type", image.type);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(image.buffer);
  } catch (error) {
    res.status(404).json({ error: "Logo unavailable" });
  }
});

app.get("/api/catalogue/cards", (req, res) => {
  res.json({
    cards: searchProducts({
      q: req.query.q,
      bank_id: req.query.bank_id,
      type: req.query.type,
    }),
  });
});

app.get("/api/catalogue/cards/:cardId", (req, res) => {
  const product = publicProduct(getProduct(req.params.cardId));
  if (!product) return res.status(404).json({ error: "Card not found." });
  res.json(product);
});

app.post("/api/cards/identify", requireUser, (req, res) => {
  try {
    res.json(identifyCard(req.body || {}));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/cards", requireUser, (req, res) => {
  try {
    const card = addCard(req.user.user_id, req.body || {});
    emit("wallet_updated", { user_id: req.user.user_id, card_id: card.id });
    res.json({ card, wallet: getWalletView(req.user.user_id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.patch("/api/cards/:cardId", requireUser, (req, res) => {
  try {
    const card = updateCard(req.user.user_id, req.params.cardId, req.body || {});
    emit("wallet_updated", { user_id: req.user.user_id, card_id: card.id });
    res.json({ card, wallet: getWalletView(req.user.user_id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete("/api/cards/:cardId", requireUser, (req, res) => {
  try {
    removeCard(req.user.user_id, req.params.cardId);
    emit("wallet_updated", { user_id: req.user.user_id });
    res.json({ ok: true, wallet: getWalletView(req.user.user_id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/offers", requireUser, (req, res) => {
  res.json(listOffers({
    user_id: req.user.user_id,
    q: req.query.q,
    cat: req.query.cat,
    savedOnly: req.query.saved === "1",
  }));
});

app.post("/api/offers/:offerId/save", requireUser, (req, res) => {
  try {
    res.json(toggleSavedOffer(req.user.user_id, req.params.offerId));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/compare", requireUser, (req, res) => {
  try {
    res.json(calculateBestPayment({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/cards/:cardId/details", requireUser, (req, res) => {
  try {
    res.json(getCardDetails({ card_id: req.params.cardId, user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/eligibility", requireUser, (req, res) => {
  try {
    res.json(checkOfferEligibility({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/rewards", requireUser, (req, res) => {
  try {
    res.json(getRewardBalance({ user_id: req.user.user_id, card_id: req.query.card_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/rewards/value", requireUser, (req, res) => {
  try {
    res.json(calculateRewardValue(req.body || {}));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/orchestrate", requireUser, (req, res) => {
  try {
    res.json(runDiscovery({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/travel", requireUser, (req, res) => {
  try {
    res.json(searchTravel({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/cabs", requireUser, (req, res) => {
  try {
    res.json(searchCabs({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/friend-compare", requireUser, (req, res) => {
  try {
    res.json(compareFriendCards({ ...(req.body || {}), user_id: req.user.user_id }));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/mcp", requireToolSecret, (req, res) => {
  res.json(handleMcpRpc(req.body || {}));
});

app.get("/api/home", requireUser, (req, res) => {
  loadRuntime();
  const home = homeDashboard(req.user.user_id);
  home.inbound_number = state.inbound_number || "";
  res.json(home);
});

app.get("/api/activity", requireUser, (req, res) => {
  res.json(activityView(req.user.user_id));
});

app.post("/api/activity", requireUser, (req, res) => {
  try {
    res.json(addActivity(req.user.user_id, req.body || {}));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/bookings", requireUser, (req, res) => {
  try {
    const booking = addBooking(req.user.user_id, req.body || {});
    emit("wallet_updated", { user_id: req.user.user_id });
    res.json({ booking, wallet: getWalletView(req.user.user_id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/alerts", requireUser, (req, res) => {
  res.json(alertsView(req.user.user_id));
});

app.get("/api/insights", requireUser, (req, res) => {
  res.json(insightsView(req.user.user_id));
});

app.post("/api/cards/:cardId/verify", requireUser, (req, res) => {
  try {
    const card = verifyCard(req.user.user_id, req.params.cardId);
    emit("wallet_updated", { user_id: req.user.user_id, card_id: card.id });
    res.json({
      card,
      wallet: getWalletView(req.user.user_id),
      note: "Ownership verification is simulated for the hackathon. No card OTP, CVV or PIN was collected.",
    });
  } catch (error) {
    sendError(res, error);
  }
});

async function mintVoiceSession(req, res) {
  const apiKey = process.env.BOLNA_API_KEY;
  const agentId = currentAgentId();
  if (!apiKey || !agentId) {
    return res.status(500).json({
      error: "BOLNA_API_KEY and BOLNA_AGENT_ID must be set before starting a web call.",
    });
  }

  const signedIn = sessionUser(req);
  const wallet = signedIn ? getWalletView(signedIn.user_id) : getWalletView(process.env.DEMO_USER_ID || "demo");
  const context = conversationContext(wallet.user_id);
  const userData = {
    user_id: wallet.user_id,
    name: wallet.name || "Guest",
    ...(req.body?.user_data || {}),
  };
  userData.user_id = wallet.user_id;
  userData.name = wallet.name || userData.name;
  const followLanguage = userData.follow_language !== false && wallet.prefs?.autolang !== false;
  const language = resolveAgentLanguage(
    req.body?.agent_data?.language ||
      userData.agent_language ||
      (followLanguage ? context.last_language : wallet.prefs?.lang) ||
      "hi"
  );
  userData.agent_language = language;
  userData.last_language = followLanguage ? context.last_language || language : language;
  userData.recent_context = context.recent_context || "none";
  userData.follow_language = followLanguage;

  const response = await fetch("https://api.bolna.ai/web-call/session", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent_id: agentId,
      user_data: userData,
      agent_data: { language },
    }),
  });

  const body = await response.json().catch(() => ({}));
  state.last_session = {
    at: new Date().toISOString(),
    status: response.status,
    run_id: body.run_id || null,
    user_id: wallet.user_id,
    language,
  };
  if (body.run_id) {
    rememberSession({
      run_id: body.run_id,
      user_id: wallet.user_id,
      language,
      mode: "web",
    });
  }
  emit("voice_session", state.last_session);
  if (!response.ok) {
    return res.status(response.status).json({ error: bolnaError(body, "Could not start a Bolna web call.") });
  }
  return res.status(response.status).json(body);
}

function bolnaError(body, fallback) {
  const detail = body?.error || body?.detail || body?.message || "";
  if (/invalid access token|api key has expired|expired/i.test(String(detail))) {
    return "Bolna API key is invalid or expired. Update BOLNA_API_KEY and retry.";
  }
  return detail || fallback;
}

app.post("/voice/session", mintVoiceSession);
app.post("/api/bolna-session", mintVoiceSession);

app.post("/voice/webhook", (req, res) => {
  const payload = req.body || {};
  recordWebhook(payload);
  try {
    persistWebhook(payload);
  } catch (error) {
    console.error("Could not persist Bolna webhook:", error.message);
  }
  res.json({ ok: true });
});

app.post("/tools/user-wallet", requireToolSecret, handleTool("user-wallet", getUserWallet));
app.get("/tools/user-wallet", requireToolSecret, handleTool("user-wallet", getUserWallet));

app.post("/tools/card-benefits", requireToolSecret, handleTool("card-benefits", getCardBenefits));
app.get("/tools/card-benefits", requireToolSecret, handleTool("card-benefits", getCardBenefits));

app.post("/tools/search-offers", requireToolSecret, handleTool("search-offers", searchOffers));
app.get("/tools/search-offers", requireToolSecret, handleTool("search-offers", searchOffers));

app.post("/tools/compare-cards", requireToolSecret, handleTool("compare-cards", compareCards));
app.get("/tools/compare-cards", requireToolSecret, handleTool("compare-cards", compareCards));

app.post("/tools/card-details", requireToolSecret, handleTool("card-details", getCardDetails));
app.get("/tools/card-details", requireToolSecret, handleTool("card-details", getCardDetails));

app.post("/tools/offer-eligibility", requireToolSecret, handleTool("offer-eligibility", checkOfferEligibility));
app.get("/tools/offer-eligibility", requireToolSecret, handleTool("offer-eligibility", checkOfferEligibility));

app.post("/tools/best-payment", requireToolSecret, handleTool("best-payment", calculateBestPayment));
app.get("/tools/best-payment", requireToolSecret, handleTool("best-payment", calculateBestPayment));

app.post("/tools/reward-balance", requireToolSecret, handleTool("reward-balance", getRewardBalance));
app.get("/tools/reward-balance", requireToolSecret, handleTool("reward-balance", getRewardBalance));

app.post("/tools/reward-value", requireToolSecret, handleTool("reward-value", calculateRewardValue));
app.get("/tools/reward-value", requireToolSecret, handleTool("reward-value", calculateRewardValue));

app.post("/tools/plan-conversation", requireToolSecret, handleTool("plan-conversation", planConversation));
app.get("/tools/plan-conversation", requireToolSecret, handleTool("plan-conversation", planConversation));

app.post("/tools/search-travel", requireToolSecret, handleTool("search-travel", searchTravel));
app.get("/tools/search-travel", requireToolSecret, handleTool("search-travel", searchTravel));

app.post("/tools/search-cabs", requireToolSecret, handleTool("search-cabs", searchCabs));
app.get("/tools/search-cabs", requireToolSecret, handleTool("search-cabs", searchCabs));

app.post("/tools/friend-compare", requireToolSecret, handleTool("friend-compare", compareFriendCards));
app.get("/tools/friend-compare", requireToolSecret, handleTool("friend-compare", compareFriendCards));

app.post("/tools/request-approval", requireToolSecret, handleTool("request-approval", requestApproval));
app.get("/tools/request-approval", requireToolSecret, handleTool("request-approval", requestApproval));

app.post("/tools/orchestrate-discovery", requireToolSecret, handleTool("orchestrate-discovery", runDiscovery));
app.get("/tools/orchestrate-discovery", requireToolSecret, handleTool("orchestrate-discovery", runDiscovery));

app.post("/api/outbound-call", async (req, res) => {
  const apiKey = process.env.BOLNA_API_KEY;
  const agentId = currentAgentId();
  const recipient = req.body?.recipient_phone_number || process.env.DEMO_PHONE;
  const signedIn = sessionUser(req);
  const wallet = signedIn ? getWalletView(signedIn.user_id) : getWalletView(process.env.DEMO_USER_ID || "demo");
  const context = conversationContext(wallet.user_id);
  const followLanguage = wallet.prefs?.autolang !== false;
  const language = resolveAgentLanguage(
    req.body?.language || req.body?.agent_language || (followLanguage ? context.last_language : wallet.prefs?.lang) || "hi"
  );
  if (!apiKey || !agentId) {
    return res.status(500).json({ error: "Bolna agent is not configured yet." });
  }
  if (!recipient) {
    return res.status(400).json({ error: "recipient_phone_number is required." });
  }

  const response = await fetch("https://api.bolna.ai/call", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent_id: agentId,
      recipient_phone_number: recipient,
      user_data: {
        user_id: wallet.user_id,
        name: wallet.name || "Guest",
        agent_language: language,
        last_language: followLanguage ? context.last_language || language : language,
        recent_context: context.recent_context || "none",
        follow_language: followLanguage,
      },
      agent_data: { language },
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (body.execution_id || body.id || body.run_id) {
    rememberSession({
      run_id: body.execution_id || body.id || body.run_id,
      user_id: wallet.user_id,
      language,
      phone: recipient,
      mode: "outbound",
    });
  }
  emit("outbound_call", { status: response.status, body, recipient });
  if (!response.ok) {
    return res.status(response.status).json({ error: bolnaError(body, "Could not start an outbound call.") });
  }
  res.status(response.status).json(body);
});

if (!isVercel) {
  app.listen(port, () => {
    console.log(`PerkPilot listening on http://localhost:${port}`);
    startLiveSync();
  });
}

export default app;
