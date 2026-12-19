import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BolnaMcpClient } from "./mcp-client.mjs";
import { buildAgentPayload } from "./agent-config.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseMcp(result) {
  return result;
}

async function main() {
  const publicBaseUrl = (process.env.PUBLIC_BASE_URL || fs.readFileSync(path.join(root, ".tunnel-url"), "utf8")).trim();
  const mcp = new BolnaMcpClient(process.env.BOLNA_API_KEY);
  await mcp.connect();
  console.log("MCP connected");

  const payload = buildAgentPayload({
    publicBaseUrl,
    toolSecret: process.env.TOOL_SECRET,
  });

  const created = parseMcp(await mcp.callTool("create_agent", payload));
  console.log("create_agent", JSON.stringify(created));
  const agentId = created.agent_id || created.id;
  if (!agentId) throw new Error("No agent id returned");

  const agent = await mcp.callTool("get_agent", { agent_id: agentId });
  const tools =
    agent?.tasks?.[0]?.tools_config?.api_tools?.tools ||
    agent?.agent_config?.tasks?.[0]?.tools_config?.api_tools?.tools ||
    [];
  console.log("tool_count", Array.isArray(tools) ? tools.length : 0);
  console.log("webhook", agent.webhook_url || agent.agent_config?.webhook_url || null);
  console.log("welcome", agent.agent_welcome_message || null);

  fs.writeFileSync(
    path.join(root, "data", "runtime.json"),
    JSON.stringify(
      {
        agent_id: agentId,
        inbound_number: "",
        public_base_url: publicBaseUrl,
        updated_at: new Date().toISOString(),
      },
      null,
      2
    )
  );

  const envPath = path.join(root, ".env");
  const env = fs.readFileSync(envPath, "utf8").replace(/^BOLNA_AGENT_ID=.*$/m, `BOLNA_AGENT_ID=${agentId}`);
  fs.writeFileSync(envPath, env);
  console.log("saved", agentId);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
