const test = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const loadModule = require("./loadModule.cjs");
const { verifyWalletEvent } = loadModule(require.resolve("../src/lib/wallet-event-auth.ts"), { "node:crypto": require("node:crypto") });

test("wallet webhook authenticates the exact body and rejects stale or missing credentials", () => {
  const secret = "a".repeat(32);
  const now = 1800000000000;
  const timestamp = String(now / 1000);
  const body = JSON.stringify({ partnerId: "p1", event: { id: "w:1" } });
  const signature = createHmac("sha256", secret).update(timestamp + "." + body).digest("hex");
  assert.equal(verifyWalletEvent(body, timestamp, signature, secret, now), true);
  assert.equal(verifyWalletEvent(body + " ", timestamp, signature, secret, now), false);
  assert.equal(verifyWalletEvent(body, timestamp, signature, secret, now + 301000), false);
  assert.equal(verifyWalletEvent(body, timestamp, signature, undefined, now), false);
  assert.equal(verifyWalletEvent(body, timestamp, "0".repeat(64), secret, now), false);
});
