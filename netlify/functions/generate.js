const { verifyBearer } = require("../../src/auth");
const { generateContent } = require("../../src/content");
const hits = new Map();
const WINDOW_MS = 60000, MAX_REQUESTS = 20, MAX_BODY = 12000000;
const TYPES = ["caption", "hook", "script", "hashtag"];
function cors(origin) {
  const allowed = (process.env.ALLOWED_ORIGINS || process.env.SITE_URL || "").split(",").map(x => x.trim()).filter(Boolean);
  return origin && allowed.includes(origin) ? {
    "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "600", Vary: "Origin"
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
exports.handler = async event => {
  const origin = event.headers?.origin || event.headers?.Origin || "", headers = cors(origin);
  if (event.httpMethod === "OPTIONS") return headers["Access-Control-Allow-Origin"] ? { statusCode: 204, headers, body: "" } : response(403, { success: false, error: "Origin not allowed" });
  if (event.httpMethod !== "POST") return response(405, { success: false, error: "POST method only" }, headers);
  if (origin && !headers["Access-Control-Allow-Origin"]) return response(403, { success: false, error: "Origin not allowed" });
  if (Buffer.byteLength(event.body || "", "utf8") > MAX_BODY) return response(413, { success: false, error: "Request too large" }, headers);
  try {
    const user = await verifyBearer(event.headers?.authorization || event.headers?.Authorization);
    if (limited(user.uid)) return response(429, { success: false, error: "Rate limit exceeded. Try again shortly." }, headers);
    const body = JSON.parse(event.body || "{}");
    let data;
    if ((body.type || body.contentType) === "all") {
      const pairs = await Promise.all(TYPES.map(async type => [type, (await generateContent({ ...body, type })).text]));
      const output = Object.fromEntries(pairs);
      data = { idea: "Topic: " + (body.topic || body.prompt || ""), hook: output.hook, script: output.script, caption: output.caption, hashtags: output.hashtag, cover: (body.topic || "TikTok") + " ✨" };
    } else data = await generateContent(body);
    return response(200, { success: true, data, ...data }, headers);
  } catch (error) {
    const status = error.statusCode || (error instanceof SyntaxError ? 400 : 500);
    return response(status, { success: false, error: status >= 500 ? "Request could not be completed" : error.message }, headers);
  }
};