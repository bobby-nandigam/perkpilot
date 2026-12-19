import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BolnaMcpClient } from "./mcp-client.mjs";
import { buildAgentPayload } from "./agent-config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const envPath = path.join(root, ".env");

function upsertEnv(updates) {
  const current = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const lines = current ? current.split("\n") : [];
  const keys = new Set(Object.keys(updates));
  const next = lines
    .filter((line) => line.trim() && !keys.has(line.split("=")[0]))
    .concat(Object.entries(updates).map(([key, value]) => `${key}=${value}`));
  fs.writeFileSync(envPath, `${next.join("\n")}\n`);
}

function loadEnvFile() {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index < 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1);
    if (key) process.env[key] = value;
  }
}

function readPublicUrl() {
  const tunnelFile = path.join(root, ".tunnel-url");
  if (fs.existsSync(tunnelFile)) {
    const tunnel = fs.readFileSync(tunnelFile, "utf8").trim().replace(/\/$/, "");
    if (tunnel) return tunnel;
  }
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  throw new Error("PUBLIC_BASE_URL is missing. Start the tunnel and write the URL to .tunnel-url.");
}

async function main() {
  loadEnvFile();
  const apiKey = process.env.BOLNA_API_KEY;
  if (!apiKey) throw new Error("BOLNA_API_KEY is required to talk to the Bolna MCP server.");

  const publicBaseUrl = readPublicUrl();
  const toolSecret = process.env.TOOL_SECRET;
  if (!toolSecret) throw new Error("TOOL_SECRET is required.");

  const mcp = new BolnaMcpClient(apiKey);
  await mcp.connect();
  const tools = await mcp.listTools();
  console.log(`Bolna MCP connected. ${tools.length} tools available.`);

  const existing = await mcp.callTool("list_agents", {});
  console.log("Existing agents:", JSON.stringify(existing).slice(0, 500));

  const payload = buildAgentPayload({ publicBaseUrl, toolSecret });
  let agentId = process.env.BOLNA_AGENT_ID;

  if (agentId) {
    console.log(`Updating existing agent ${agentId} through MCP...`);
    await mcp.callTool("update_agent", {
      agent_id: agentId,
      agent_config: {
        agent_name: payload.agent_config.agent_name,
        agent_welcome_message: payload.agent_config.agent_welcome_message,
        webhook_url: payload.agent_config.webhook_url,
      },
      agent_prompts: payload.agent_prompts,
    });
  } else {
    console.log("Creating Perky through Bolna MCP create_agent...");
    const created = await mcp.callTool("create_agent", payload);
    agentId = created.agent_id || created.id;
    if (!agentId) throw new Error(`create_agent did not return an id: ${JSON.stringify(created)}`);
    console.log("Created agent:", agentId);
  }

  // MCP patch updates cannot persist api_tools, task_config or the full prompt.
  console.log("Applying a full REST update so tools, prompt and webhook stay in sync...");
  const current = await fetch(`https://api.bolna.ai/v2/agent/${agentId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  }).then((res) => res.json());
  const merged = {
    agent_config: {
      ...(current.agent_config || current),
      ...payload.agent_config,
      tasks: payload.agent_config.tasks,
    },
    agent_prompts: payload.agent_prompts,
  };
  const update = await fetch(`https://api.bolna.ai/v2/agent/${agentId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(merged),
  });
  const updateBody = await update.text();
  if (!update.ok) {
    throw new Error(`Full agent update failed (${update.status}): ${updateBody.slice(0, 500)}`);
  }
  console.log("Full agent update succeeded.");

  const agent = await mcp.callTool("get_agent", { agent_id: agentId });
  const configuredTools =
    agent?.tasks?.[0]?.tools_config?.api_tools?.tools ||
    agent?.agent_config?.tasks?.[0]?.tools_config?.api_tools?.tools ||
    [];
  console.log(`Agent tools configured: ${configuredTools.length || "unknown"}`);

  const numbers = await mcp.callTool("list_phone_numbers", {});
  const list = Array.isArray(numbers) ? numbers : numbers?.phone_numbers || numbers?.data || [];
  let inboundNumber = "";
  if (list.length) {
    const number = list[0];
    const phoneNumberId = number.id || number.phone_number_id;
    console.log(`Linking inbound number ${number.phone_number} (${phoneNumberId})...`);
    await mcp.callTool("setup_inbound_agent", {
      agent_id: agentId,
      phone_number_id: phoneNumberId,
    });
    inboundNumber = number.phone_number || "";
  } else {
    console.log("No phone number on the account. Web calls still work; inbound needs a Bolna number.");
  }

  upsertEnv({
    BOLNA_API_KEY: apiKey,
    BOLNA_AGENT_ID: agentId,
    PUBLIC_BASE_URL: publicBaseUrl,
    TOOL_SECRET: toolSecret,
    PORT: process.env.PORT || "8787",
    DEMO_USER_ID: process.env.DEMO_USER_ID || "demo",
    DEMO_PHONE: process.env.DEMO_PHONE || "",
  });

  const runtime = {
    agent_id: agentId,
    inbound_number: inboundNumber,
    public_base_url: publicBaseUrl,
    updated_at: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(root, "data", "runtime.json"), JSON.stringify(runtime, null, 2));
  console.log(JSON.stringify(runtime, null, 2));
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
