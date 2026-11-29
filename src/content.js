const ALLOWED_TYPES = new Set(["caption", "hook", "script", "hashtag"]);
function clean(value, max = 3000) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
async function generateContent(input = {}) {
  const topic = clean(input.topic || input.prompt || input.text || input.description, 2000);
  const style = clean(input.style, 120), extra = clean(input.extra, 1500);
  const language = clean(input.language || "Burmese", 40);
  const type = clean(input.type || input.contentType || "caption", 30).toLowerCase();
  const image = input.image || input.imageData || input.dataUrl || null;\n  const images = Array.isArray(input.images) && input.images.length ? input.images : (image ? [image] : []);\n  const mediaType = clean(input.mediaType, 20);
  if (!ALLOWED_TYPES.has(type)) { const e = new Error("type must be caption, hook, script, or hashtag"); e.statusCode = 400; throw e; }
  if (!topic && !images.length) { const e = new Error("Please provide a topic or media"); e.statusCode = 400; throw e; }
  if (images.length > 3 || images.some(item => typeof item !== "string" || !/^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(item) || item.length > 4500000) || images.reduce((sum,item)=>sum+item.length,0)>9000000) {
    const e = new Error("Invalid media frames. Use up to 3 JPEG, PNG or WebP frames within the upload limit."); e.statusCode = 400; throw e;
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
    images.length ? (mediaType === "video" ? "The supplied images are sampled frames from a user-uploaded video. Analyze the visible scenes and sequence only; do not infer or claim anything about audio." : "Use the supplied image or images as visual context. Describe only relevant visible details.") : "",
    "Return only useful content. Do not claim anything was published."
  ].filter(Boolean).join("\n");
  const userContent = [];
  if (topic) userContent.push({ type: "text", text: topic });
  for (const frame of images) userContent.push({ type: "image_url", image_url: { url: frame, detail: "auto" } });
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