const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseTestLink } = require("../link");
test("reads the test link", () => {
  assert.deepEqual(parseTestLink(" https://phone-flip-academy.vercel.app/test/0123456789abcdef0123456789abcdef "), { origin: "https://phone-flip-academy.vercel.app", token: "0123456789abcdef0123456789abcdef" });
  assert.ok(parseTestLink("http://evil.example/test/0123456789abcdef0123456789abcdef").error);
  assert.ok(parseTestLink("https://phone-flip-academy.vercel.app/report/0123456789abcdef0123456789abcdef").error);
  assert.ok(parseTestLink("not a link").error);
  assert.equal(parseTestLink("http://localhost:3123/test/0123456789abcdef0123456789abcdef").origin, "http://localhost:3123");
});
