const { verifyBearer } = require("../../src/auth");
const { callMcpTool } = require("../../src/mcp-client");
const hits = new Map();
const WINDOW_MS = 60000, MAX_REQUESTS = 20, MAX_BODY = 12000000;
const TYPES = ["caption", "hook", "script", "hashtag"];

function cors(origin) {
  const allowed = (process.env.ALLOWED_ORIGINS || process.env.SITE_URL || "").split(",").map(x => x.trim()).filter(Boolean);
  return origin && allowed.includes(origin) ? {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "600",
    Vary: "Origin"
  } : {};
}
function response(statusCode, data, headers = {}) {
  return { statusCode, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }, body: JSON.stringify(data) };
}
function limited(uid) {
  const now = Date.now(), entry = hits.get(uid);
  if (!entry || now - entry.start >= WINDOW_MS) { hits.set(uid, { start: now, count: 1 }); return false; }
  return ++entry.count > MAX_REQUESTS;
}
function clean(value, max = 3000) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
async function runTool(type, args) {
  const result = await callMcpTool("generate_" + type, args);
  return result.text;
}

exports.handler = async event => {
  const origin = event.headers?.origin || event.headers?.Origin || "", headers = cors(origin);
  if (event.httpMethod === "OPTIONS") return headers["Access-Control-Allow-Origin"] ? { statusCode: 204, headers, body: "" } : response(403, { success: false, error: "Origin not allowed" });
  if (event.httpMethod !== "POST") return response(405, { success: false, error: "POST method only" }, headers);
  if (origin && !headers["Access-Control-Allow-Origin"]) return response(403, { success: false, error: "Origin not allowed" }, headers);
  if (Buffer.byteLength(event.body || "", "utf8") > MAX_BODY) return response(413, { success: false, error: "Request too large" }, headers);

  try {
    const user = await verifyBearer(event.headers?.authorization || event.headers?.Authorization);
    if (limited(user.uid)) return response(429, { success: false, error: "Rate limit exceeded. Try again shortly." }, headers);
    const body = JSON.parse(event.body || "{}");
    const topic = clean(body.topic || body.prompt || body.text || body.description, 2000);
    const image = body.image || body.imageData || body.dataUrl || null;
    const suppliedImages = Array.isArray(body.images) ? body.images : [];
    const allImages = suppliedImages.length ? suppliedImages : (image ? [image] : []);
    if (!topic && !allImages.length) return response(400, { success: false, error: "Please provide a topic or media" }, headers);
    if (allImages.length > 3 || allImages.some(item => typeof item !== "string" || !/^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(item) || item.length > 4500000) || allImages.reduce((sum,item)=>sum+item.length,0)>9000000) {
      return response(400, { success: false, error: "Invalid media frames. Use up to 3 JPEG, PNG or WebP frames within the upload limit." }, headers);
    }
    const args = {
      topic,
      style: clean(body.style, 120),
      extra: clean(body.extra, 1500),
      language: clean(body.language || "Burmese", 40),
      ...(allImages.length ? { images: allImages } : {}),\n      mediaType: clean(body.mediaType, 20)
    };
    const type = clean(body.type || body.contentType || "caption", 30).toLowerCase();
    let data;
    if (type === "all") {
      const pairs = await Promise.all(TYPES.map(async name => [name, await runTool(name, args)]));
      const output = Object.fromEntries(pairs);
      data = {
        idea: "Topic: " + (topic || "Uploaded photo"),
        hook: output.hook,
        script: output.script,
        caption: output.caption,
        hashtags: output.hashtag,
        cover: (topic || "TikTok") + " ✨"
      };
    } else {
      if (!TYPES.includes(type)) return response(400, { success: false, error: "type must be caption, hook, script, hashtag, or all" }, headers);
      data = { type, text: await runTool(type, args) };
    }
    return response(200, { success: true, data, ...data }, headers);
  } catch (error) {
    const status = error.statusCode || (error instanceof SyntaxError ? 400 : 502);
    return response(status, { success: false, error: status >= 500 ? "MCP request could not be completed. Check server configuration and deployment logs." : error.message }, headers);
  }
};
