const test = require("node:test");
const assert = require("node:assert/strict");
const { ALLOWED_TYPES, generateContent } = require("../src/content");

test("only the four supported content tools are enabled", () => {
  assert.deepEqual([...ALLOWED_TYPES].sort(), ["caption", "hashtag", "hook", "script"]);
});
test("rejects unsupported tool types before contacting the AI provider", async () => {
  await assert.rejects(generateContent({ topic: "test", type: "admin" }), /type must be/);
});
test("requires either a topic or a valid image", async () => {
  await assert.rejects(generateContent({ type: "caption" }), /topic or image/);
});
test("rejects malformed image data URLs", async () => {
  await assert.rejects(generateContent({ type: "caption", image: "https://example.com/image.png" }), /Invalid image/);
});
