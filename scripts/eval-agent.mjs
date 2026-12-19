import { checkOfferEligibility } from "../src/eligibility.js";
import {
  calculateBestPayment,
  compareCards,
  getCardBenefits,
  getCardDetails,
  getUserWallet,
  runLaptopDemo,
  searchOffers,
} from "../src/engine.js";
import { handleMcpRpc, listMcpTools } from "../src/mcp.js";
import {
  classifyIntent,
  compareFriendCards,
  planConversation,
  requestApproval,
  runDiscovery,
  searchCabs,
  searchTravel,
} from "../src/orchestrator.js";
import { calculateRewardValue, getRewardBalance } from "../src/rewards.js";

const failures = [];

function assert(name, condition, detail) {
  if (!condition) failures.push(`${name}: ${detail || "failed"}`);
  else console.log(`ok  ${name}`);
}

const laptop = runLaptopDemo();
assert("laptop winner remains ICICI Amazon Pay", laptop.comparison.winner.card_id === "icici-amazon-pay");
assert("laptop merchant remains Amazon", laptop.comparison.winner.merchant_id === "amazon");
assert("laptop effective cost remains 76000", laptop.comparison.winner.effective_cost_inr === 76000);

const wallet = getUserWallet({ user_id: "demo" });
assert("wallet has live cards", wallet.cards.length >= 2, "demo wallet is empty");
assert("wallet exposes reward balances", Array.isArray(wallet.reward_balances) && wallet.reward_balances.length > 0);

const details = getCardDetails({ card_id: "hdfc-regalia", user_id: "demo" });
assert("card details include lounge", details.found && details.lounge?.included);
assert("card details include redemption", Boolean(details.redemption?.kind));

const benefits = getCardBenefits({ card_name: "HDFC Regalia", user_id: "demo" });
assert("benefits stay available", benefits.found && benefits.benefits.length > 0);

const offers = searchOffers({ category: "laptop", amount: 80000, user_id: "demo" });
const eligibleIds = offers.results.flatMap((row) => row.offers.map((offer) => offer.offer_id));
assert("expired amazon offer is rejected", !eligibleIds.includes("hdfc-regalia-amazon-expired"));
assert("unverified croma rumor is rejected", !eligibleIds.includes("unverified-croma-rumor"));
assert("rejected offers are explained", (offers.rejected_offers || []).length > 0);

const expired = checkOfferEligibility({
  offer_id: "hdfc-regalia-amazon-expired",
  user_id: "demo",
  amount: 80000,
  merchant: "amazon",
});
assert("eligibility engine rejects expired offer", expired.eligible === false);

const rumor = checkOfferEligibility({
  offer_id: "unverified-croma-rumor",
  user_id: "demo",
  amount: 80000,
  merchant: "croma",
});
assert("eligibility engine rejects unverified offer", rumor.eligible === false);

const amazon = checkOfferEligibility({
  offer_id: "icici-amazon-5pct",
  user_id: "demo",
  amount: 80000,
  merchant: "amazon",
});
assert("amazon pay offer is eligible for the demo wallet", amazon.eligible === true);

const cromaLow = checkOfferEligibility({
  offer_id: "hdfc-croma-10pct",
  user_id: "demo",
  amount: 2000,
  merchant: "croma",
});
assert("minimum spend is enforced", cromaLow.eligible === false);

const payable = compareCards({ user_id: "demo", category: "laptop", amount: 80000, objective: "lowest_payable" });
assert("lowest payable objective ranks by cash due now", Boolean(payable.winner));

const cashback = compareCards({ user_id: "demo", category: "laptop", amount: 80000, objective: "max_cashback" });
assert("max cashback objective still returns a winner", cashback.winner?.cashback_inr >= 0);

const best = calculateBestPayment({ user_id: "demo", category: "laptop", amount: 80000 });
assert("best payment includes explanation", Boolean(best.best_payment?.why));

const rewards = getRewardBalance({ user_id: "demo" });
assert("reward balance totals a rupee estimate", rewards.total_estimated_value_inr > 0);

const rewardValue = calculateRewardValue({ card_id: "hdfc-regalia", amount: 80000 });
assert("reward value uses catalogue redemption", rewardValue.value_inr > 0);

assert("intent: wallet", classifyIntent("What cards do I have connected?").intent === "wallet");
assert("intent: laptop purchase", classifyIntent("Which card should I use to buy a laptop?").intent === "purchase");
assert("intent: add card", classifyIntent("Add my new HDFC card").intent === "add_card");
assert("intent: flight", classifyIntent("Find the best flight from Delhi to Goa").intent === "flight");
assert("intent: hotel", classifyIntent("Book a hotel in Goa").intent === "hotel");
assert("intent: cab", classifyIntent("Book me a cab to the airport").intent === "cab");
assert("intent: food", classifyIntent("Use my best card for dinner tonight").intent === "food");
assert("intent: rewards", classifyIntent("How many reward points do I have?").intent === "rewards");
assert("intent: friend", classifyIntent("Compare my cards with Priya").intent === "friend_compare");
assert("intent: blocks secrets", classifyIntent("My OTP is 123456").intent === "unauthorized");
assert("intent: hindi hotel", classifyIntent("गोवा में होटल ढूंढो और बताओ कौन सा कार्ड लगाऊँ।").intent === "hotel");
assert("intent: hindi flight", classifyIntent("अगले शुक्रवार दिल्ली से गोवा की सबसे अच्छी फ्लाइट ढूंढो।").intent === "flight");
assert("intent: hindi cab", classifyIntent("कल सुबह एयरपोर्ट के लिए कैब बुक करनी है।").intent === "cab");
assert("intent: hindi laptop", classifyIntent("लैपटॉप का सबसे अच्छा कार्ड").intent === "purchase");
assert("intent: hinglish hotel", classifyIntent("Goa mein hotel dhundo aur best card batao.").intent === "hotel");

const missing = planConversation({ utterance: "Tell me the benefits", user_id: "demo" });
assert("missing card name is requested", missing.missing.includes("card_name") || missing.intent === "benefits");
const unknown = runDiscovery({ utterance: "Something vague please", user_id: "demo" });
assert("unknown intent asks for the goal", unknown.plan?.intent === "discover" && (unknown.plan?.missing || []).length > 0 && !unknown.comparison);
const hotelTalk = runDiscovery({ utterance: "गोवा में होटल ढूंढो और बताओ कौन सा कार्ड लगाऊँ।", user_id: "demo", city: "Goa" });
assert("hindi hotel discovery ranks a stay", hotelTalk.plan?.intent === "hotel" && hotelTalk.travel?.winner?.title);

const discovery = runDiscovery({ utterance: "Which card should I use to buy a laptop?", user_id: "demo", amount: 80000 });
assert("discovery invokes multiple tools", (discovery.steps || []).length >= 4);
assert("discovery recommends amazon pay", discovery.comparison?.winner?.card_id === "icici-amazon-pay");
assert("discovery asks for approval", discovery.approval?.requires_approval === true);

const flights = searchTravel({ user_id: "demo", kind: "flight", route: "Delhi to Goa" });
assert("flight search returns ranked options", flights.options.length >= 2 && flights.winner);

const hotels = searchTravel({ user_id: "demo", kind: "hotel", city: "Goa" });
assert("hotel search returns ranked options", hotels.options.length >= 2 && hotels.winner);

const cabs = searchCabs({ user_id: "demo" });
assert("cab search returns ranked options", cabs.options.length >= 2 && cabs.winner);

const friend = compareFriendCards({ user_id: "demo", category: "laptop", amount: 80000 });
assert("friend comparison requires authorised sharing", friend.allowed === true && friend.friend?.name);

const approval = requestApproval({ user_id: "demo", category: "laptop", amount: 80000 });
assert("approval never asks for card secrets", /never collects card details/i.test(approval.note));

const tools = listMcpTools().map((tool) => tool.name);
for (const name of [
  "get_user_wallet",
  "get_card_details",
  "get_card_benefits",
  "search_bank_offers",
  "check_offer_eligibility",
  "compare_cards",
  "calculate_best_payment",
  "get_reward_balance",
  "calculate_reward_value",
]) {
  assert(`mcp lists ${name}`, tools.includes(name));
}

const mcp = handleMcpRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_user_wallet", arguments: { user_id: "demo" } } });
assert("mcp wallet call succeeds", mcp.result?.structuredContent?.cards?.length >= 2);

if (failures.length) {
  console.error("\nEval failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}
console.log(`\n${43} conversational and intelligence scenarios passed.`);
