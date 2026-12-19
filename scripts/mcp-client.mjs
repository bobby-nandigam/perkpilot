const MCP_URL = "https://mcp.bolna.ai/api/mcp";

function parseSseOrJson(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return JSON.parse(trimmed);
  }
  const dataLines = trimmed
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);
  if (!dataLines.length) {
    throw new Error(`Unrecognised MCP response: ${trimmed.slice(0, 300)}`);
  }
  return JSON.parse(dataLines[dataLines.length - 1]);
}

export class BolnaMcpClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.sessionId = null;
    this.nextId = 1;
  }

  headers() {
    const headers = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId;
    return headers;
  }

  async rpc(method, params) {
    const id = this.nextId++;
    const response = await fetch(MCP_URL, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    });
    const session = response.headers.get("mcp-session-id");
    if (session) this.sessionId = session;
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`MCP ${method} failed (${response.status}): ${text.slice(0, 500)}`);
    }
    const payload = parseSseOrJson(text);
    if (payload?.error) {
      throw new Error(`MCP ${method} error: ${JSON.stringify(payload.error)}`);
    }
    return payload?.result;
  }

  async notify(method, params = {}) {
    await fetch(MCP_URL, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ jsonrpc: "2.0", method, params }),
    });
  }

  async connect() {
    await this.rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "perkpilot-phase0", version: "0.1.0" },
    });
    await this.notify("notifications/initialized");
  }

  async listTools() {
    const result = await this.rpc("tools/list", {});
    return result?.tools || [];
  }

  async callTool(name, args = {}) {
    const result = await this.rpc("tools/call", { name, arguments: args });
    if (result?.isError) {
      const message = result.content?.map((item) => item.text).join("\n") || "Tool failed";
      throw new Error(`${name}: ${message}`);
    }
    const text = result?.content?.find((item) => item.type === "text")?.text;
    if (!text) return result;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
}
