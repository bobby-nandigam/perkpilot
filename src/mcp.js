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
import {
  compareFriendCards,
  planConversation,
  requestApproval,
  runDiscovery,
  searchCabs,
  searchTravel,
} from "./orchestrator.js";

const TOOLS = {
  get_user_wallet: {
    description: "Get connected cards and demo reward balances for the signed-in PerkPilot wallet.",
    inputSchema: { type: "object", properties: { user_id: { type: "string" } } },
    run: getUserWallet,
  },
  get_card_details: {
    description: "Get catalogue details for one card variant, including fees, lounge and redemption.",
    inputSchema: { type: "object", properties: { card_name: { type: "string" }, card_id: { type: "string" }, user_id: { type: "string" } } },
    run: getCardDetails,
  },
  get_card_benefits: {
    description: "Retrieve verified benefits for one card.",
    inputSchema: { type: "object", properties: { card_name: { type: "string" }, user_id: { type: "string" } }, required: ["card_name"] },
    run: getCardBenefits,
  },
  search_bank_offers: {
    description: "Find verified merchant offers for the wallet.",
    inputSchema: { type: "object", properties: { merchant: { type: "string" }, category: { type: "string" }, amount: { type: "number" }, card_name: { type: "string" }, user_id: { type: "string" } } },
    run: searchOffers,
  },
  check_offer_eligibility: {
    description: "Validate card variant, merchant, spend, validity, caps, usage and verification before recommending an offer.",
    inputSchema: { type: "object", properties: { offer_id: { type: "string" }, card_id: { type: "string" }, merchant: { type: "string" }, amount: { type: "number" }, user_id: { type: "string" } }, required: ["offer_id"] },
    run: checkOfferEligibility,
  },
  compare_cards: {
    description: "Compare wallet cards for a purchase.",
    inputSchema: { type: "object", properties: { merchant: { type: "string" }, amount: { type: "number" }, category: { type: "string" }, objective: { type: "string" }, user_id: { type: "string" } } },
    run: compareCards,
  },
  calculate_best_payment: {
    description: "Calculate the best payment method for the chosen objective.",
    inputSchema: { type: "object", properties: { merchant: { type: "string" }, amount: { type: "number" }, category: { type: "string" }, objective: { type: "string" }, user_id: { type: "string" } } },
    run: calculateBestPayment,
  },
  get_reward_balance: {
    description: "Get supported reward balances for the wallet.",
    inputSchema: { type: "object", properties: { user_id: { type: "string" }, card_id: { type: "string" } } },
    run: getRewardBalance,
  },
  calculate_reward_value: {
    description: "Estimate reward or cashback value for a card and spend.",
    inputSchema: { type: "object", properties: { card_name: { type: "string" }, card_id: { type: "string" }, points: { type: "number" }, amount: { type: "number" } } },
    run: calculateRewardValue,
  },
  plan_conversation: {
    description: "Classify intent, list missing details and the tools Perky should call.",
    inputSchema: { type: "object", properties: { utterance: { type: "string" }, user_id: { type: "string" } } },
    run: planConversation,
  },
  search_travel: {
    description: "Search demo flights or hotels and rank them with wallet card offers.",
    inputSchema: { type: "object", properties: { kind: { type: "string" }, city: { type: "string" }, route: { type: "string" }, user_id: { type: "string" } } },
    run: searchTravel,
  },
  search_cabs: {
    description: "Search demo cabs and rank them with wallet card offers.",
    inputSchema: { type: "object", properties: { user_id: { type: "string" } } },
    run: searchCabs,
  },
  compare_friend_cards: {
    description: "Compare the wallet with a friend who authorised sharing benefit metadata.",
    inputSchema: { type: "object", properties: { user_id: { type: "string" }, amount: { type: "number" }, category: { type: "string" } } },
    run: compareFriendCards,
  },
  request_approval: {
    description: "Ask the customer to approve a checkout handoff. Never collect card secrets.",
    inputSchema: { type: "object", properties: { user_id: { type: "string" }, merchant: { type: "string" }, amount: { type: "number" } } },
    run: requestApproval,
  },
  orchestrate_discovery: {
    description: "Run the discovery workflow for a spoken request and publish PWA events.",
    inputSchema: { type: "object", properties: { utterance: { type: "string" }, user_id: { type: "string" }, amount: { type: "number" } } },
    run: runDiscovery,
  },
};

function rpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

export function listMcpTools() {
  return Object.entries(TOOLS).map(([name, tool]) => ({
    name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
}

export function callMcpTool(name, args = {}) {
  const tool = TOOLS[name];
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  return tool.run(args);
}

export function handleMcpRpc(body = {}) {
  const { id = null, method, params } = body;
  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: "2024-11-05",
      serverInfo: { name: "perkpilot", version: "0.3.0" },
      capabilities: { tools: {} },
    });
  }
  if (method === "tools/list") {
    return rpcResult(id, { tools: listMcpTools() });
  }
  if (method === "tools/call") {
    try {
      const result = callMcpTool(params?.name, params?.arguments || {});
      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result,
      });
    } catch (error) {
      return rpcError(id, -32000, error.message || "Tool failed");
    }
  }
  if (method === "ping") return rpcResult(id, {});
  return rpcError(id, -32601, `Method not found: ${method}`);
}
