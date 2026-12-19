import { runLaptopDemo, getUserWallet } from "../src/engine.js";
import { identifyCard } from "../src/identify.js";
import { persistWebhook } from "../src/calls.js";
import { detectLanguageFromTranscript, resolveAgentLanguage } from "../src/language.js";
import {
  addCard,
  getWalletView,
  removeCard,
  upsertUserFromPhone,
  verifyCard,
} from "../src/wallet.js";

const result = runLaptopDemo();
console.log(JSON.stringify(result.comparison.winner, null, 2));
console.log(result.comparison.spoken_recommendation);

if (result.comparison.winner.card_id !== "icici-amazon-pay") {
  throw new Error("Expected ICICI Amazon Pay to win the demo laptop comparison.");
}
if (result.comparison.winner.merchant_id !== "amazon") {
  throw new Error("Expected Amazon to be the winning merchant.");
}

const identified = identifyCard({
  ocr_text: "HDFC BANK REGALIA CREDIT CARD VISA 4412 8899 1020 3344",
});
if (identified.product?.card_id !== "hdfc-regalia") {
  throw new Error("Expected OCR text to identify HDFC Regalia.");
}
if (identified.last4 !== "3344") {
  throw new Error("Expected last four digits to be extracted.");
}
if (JSON.stringify(identified).includes("4412889910203344")) {
  throw new Error("Full card number leaked from identification.");
}

const user = upsertUserFromPhone("9888877776");
const before = getWalletView(user.user_id).cards.length;
const added = addCard(user.user_id, {
  product_id: "sbi-elite",
  last4: "2291",
  source: "manual",
});
verifyCard(user.user_id, added.id);
const wallet = getUserWallet({ user_id: user.user_id });
if (!wallet.cards.some((card) => card.card_id === "sbi-elite" && card.last4 === "2291")) {
  throw new Error("Added card did not appear in the live wallet.");
}
if (wallet.cards.find((card) => card.card_id === "sbi-elite")?.verification !== "verified") {
  throw new Error("Simulated verification did not update card status.");
}
removeCard(user.user_id, added.id);
if (getWalletView(user.user_id).cards.length !== before) {
  throw new Error("Card removal did not restore the wallet.");
}

if (resolveAgentLanguage("hl") !== "hi") {
  throw new Error("Hinglish should start the Hindi Bolna language.");
}
if (detectLanguageFromTranscript("assistant: Hello\nuser: मुझे लैपटॉप के लिए कार्ड बताओ\nassistant: ठीक है") !== "hi") {
  throw new Error("Hindi caller speech should be detected as Hindi.");
}

persistWebhook({
  id: "test-call-language",
  status: "in-progress",
  user_data: { user_id: "demo", agent_language: "en" },
});
persistWebhook({
  id: "test-call-language",
  status: "completed",
  conversation_duration: 42,
  user_data: { user_id: "demo", agent_language: "en" },
  transcript: "assistant: Which card should I check?\nuser: मुझे लैपटॉप खरीदना है, कौन सा कार्ड लगाऊँ?\nassistant: ICICI Amazon Pay कार्ड लगाइए।",
  summary: "Rahul asked in Hindi which card to use for a laptop.",
});
const persisted = getWalletView("demo");
if (persisted.prefs.last_language !== "hi") {
  throw new Error("Completed Hindi call should persist last_language as Hindi.");
}
if (!persisted.activity.some((item) => item.execution_id === "test-call-language" && item.lang === "hi")) {
  throw new Error("Completed call transcript was not saved to activity.");
}
if (!String(persisted.last_conversation || "").includes("laptop") && !String(persisted.last_conversation || "").includes("Hindi")) {
  throw new Error("Call summary was not kept as conversation context.");
}

console.log("Phase 1 wallet and tool engine passed.");
await import("./eval-agent.mjs");
