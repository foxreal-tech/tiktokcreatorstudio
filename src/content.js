const ALLOWED_TYPES = new Set(["caption", "hook", "script", "hashtag"]);
function clean(value, max = 3000) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
async function generateContent(input = {}) {
  const topic = clean(input.topic || input.prompt || input.text || input.description, 2000);
  const style = clean(input.style, 120), extra = clean(input.extra, 1500);
  const language = clean(input.language || "Burmese", 40);
  const type = clean(input.type || input.contentType || "caption", 30).toLowerCase();
  const image = input.image || input.imageData || input.dataUrl || null;
  if (!ALLOWED_TYPES.has(type)) { const e = new Error("type must be caption, hook, script, or hashtag"); e.statusCode = 400; throw e; }
  if (!topic && !image) { const e = new Error("Please provide a topic or image"); e.statusCode = 400; throw e; }
  if (image && (typeof image !== "string" || !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image) || image.length > 11000000)) {
    const e = new Error("Invalid image. Use JPEG, PNG or WebP under 8 MB."); e.statusCode = 400; throw e;
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) { const e = new Error("AI service is not configured"); e.statusCode = 503; throw e; }
  const instructions = [
    "You are TikTok Creator Studio, an original social content assistant.", "Write in " + language + ".",
    "Content type: " + type + ".", "Style: " + (style || "natural and engaging") + ".",
    "Additional context: " + (extra || "none") + ".",
    type === "caption" ? "Write one ready-to-post caption and include #fyp #foryou #tiktokmyanmar." : "",
    type === "hook" ? "Write exactly five concise opening hooks." : "",
    type === "script" ? "Write a short structured video script with timestamps, visuals and spoken lines." : "",
    type === "hashtag" ? "Suggest 10-15 relevant hashtags. Always include #fyp #foryou #tiktokmyanmar." : "",
    image ? "Use the supplied image as visual context. Describe only relevant visible details." : "",
    "Return only useful content. Do not claim anything was published."
  ].filter(Boolean).join("\n");
  const userContent = [];
  if (topic) userContent.push({ type: "text", text: topic });
  if (image) userContent.push({ type: "image_url", image_url: { url: image, detail: "auto" } });
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST", headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", messages: [{ role: "system", content: instructions }, { role: "user", content: userContent }], temperature: 0.8, max_tokens: 1200 })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const e = new Error("AI provider request failed"); e.statusCode = response.status === 429 ? 503 : 502; throw e; }
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) { const e = new Error("AI provider returned an empty response"); e.statusCode = 502; throw e; }
  return { type, text, generatedAt: new Date().toISOString() };
}
module.exports = { generateContent, ALLOWED_TYPES };