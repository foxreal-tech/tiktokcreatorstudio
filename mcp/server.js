const express = require("express");
const crypto = require("node:crypto");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");
const { generateContent } = require("../src/content");
const app = express(); app.use(express.json({ limit: "12mb" }));
const windows = new Map();
function authenticate(header) {
  const expected = process.env.MCP_API_TOKEN || "";
  const supplied = header && header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function rateLimited() {
  const now = Date.now(), entry = windows.get("mcp-client");
  if (!entry || now - entry.start > 60000) { windows.set("mcp-client", { start: now, count: 1 }); return false; }
  return ++entry.count > 120;
}
function makeServer() {
  const server = new McpServer({ name: "tiktok-creator-studio", version: "1.0.0" });
  const inputSchema = {
    topic: z.string().max(2000).optional(),
    image: z.string().max(4500000).optional(),\n    images: z.array(z.string().max(4500000)).max(3).optional(),\n    mediaType: z.enum(["image","video"]).optional(),
    style: z.string().max(120).optional(),
    extra: z.string().max(1500).optional(),
    language: z.string().max(40).default("Burmese")
  };
  for (const type of ["caption", "hook", "script", "hashtag"]) server.registerTool("generate_" + type, {
    title: "Generate TikTok " + type,
    description: "Generate TikTok " + type + " using the shared Creator Studio backend.",
    inputSchema
  }, async args => {
    if (!args.topic && !args.image && !args.images?.length) throw new Error("Please provide a topic or media");
    const result = await generateContent({ ...args, type });
    return { content: [{ type: "text", text: result.text }], structuredContent: result };
  });
  return server;
}
app.get("/health", (_req, res) => res.json({ ok: true, service: "tiktok-creator-studio-mcp" }));
app.post("/mcp", async (req, res) => {
  let server, transport;
  try {
    if (!authenticate(req.headers.authorization)) return res.status(401).json({ error: "Unauthorized" });
    if (rateLimited()) return res.status(429).json({ error: "Rate limit exceeded" });
    server = makeServer();
    transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => { transport.close(); server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch {
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
  }
});
app.get("/mcp", (_req, res) => res.status(405).json({ error: "Use POST for stateless MCP requests" }));
app.delete("/mcp", (_req, res) => res.status(405).json({ error: "Sessions are disabled" }));
const port = Number(process.env.PORT || 8787);
if (require.main === module) app.listen(port, () => process.stdout.write("MCP server listening on " + port + "\n"));
module.exports = app;
