const test = require("node:test");
const assert = require("node:assert/strict");
const { ALLOWED_TYPES } = require("../src/content");
test("only the four supported content tools are enabled", () => {
  assert.deepEqual([...ALLOWED_TYPES].sort(), ["caption", "hashtag", "hook", "script"]);
});