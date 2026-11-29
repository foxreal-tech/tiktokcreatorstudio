const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StreamableHTTPClientTransport } = require("@modelcontextprotocol/sdk/client/streamableHttp.js");

async function callMcpTool(name, args) {
  const endpoint = process.env.MCP_SERVER_URL;
  const token = process.env.MCP_API_TOKEN;
  if (!endpoint || !token) {
    const error = new Error("MCP service is not configured");
    error.statusCode = 503;
    throw error;
  }

  let url;
  try { url = new URL(endpoint); }
  catch {
    const error = new Error("MCP_SERVER_URL is invalid");
    error.statusCode = 503;
    throw error;
  }
  if (url.protocol !== "https:") {
    const error = new Error("MCP_SERVER_URL must use HTTPS");
    error.statusCode = 503;
    throw error;
  }

  const client = new Client({ name: "tiktok-creator-studio-netlify", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: {
      headers: { Authorization: "Bearer " + token },
      redirect: "error"
    }
  });

  try {
    await client.connect(transport);
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) {
      const message = result.content?.find(item => item.type === "text")?.text;
      throw new Error(message || "MCP tool call failed");
    }
    const text = result.structuredContent?.text
      || result.content?.find(item => item.type === "text")?.text;
    if (!text) throw new Error("MCP tool returned no text");
    return { text, structuredContent: result.structuredContent || null };
  } finally {
    await client.close().catch(() => {});
  }
}

module.exports = { callMcpTool };
