const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const load = require("./loadModule.cjs");
const { verifyTelegramAuth } = load("src/lib/telegramLoginVerification.ts", { crypto }, { Date });
const token = "123:example";
function signed(auth_date) {
  const data = { id: 123, first_name: "Test", auth_date };
  const check = Object.keys(data).sort().map(key => key + "=" + data[key]).join("\n");
  const key = crypto.createHash("sha256").update(token).digest();
  return { ...data, hash: crypto.createHmac("sha256", key).update(check).digest("hex") };
}
test("Telegram login verifies a fresh signature and rejects tampering and expired payloads", () => {
  const now = Math.floor(Date.now() / 1000);
  const payload = signed(now);
  assert.equal(verifyTelegramAuth(payload, token), true);
  assert.equal(verifyTelegramAuth({ ...payload, id: 456 }, token), false);
  assert.equal(verifyTelegramAuth({ ...payload, hash: payload.hash + "zz" }, token), false);
  assert.equal(verifyTelegramAuth(signed(now - 301), token), false);
  assert.equal(verifyTelegramAuth(signed(now + 61), token), false);
  assert.equal(verifyTelegramAuth(payload, "other"), false);
});
