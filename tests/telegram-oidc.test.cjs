const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const load = require("./loadModule.cjs");
let payload;
const api = load("src/lib/telegramOidc.ts", {
  "node:crypto": crypto,
  jose: {
    createRemoteJWKSet: () => ({}),
    jwtVerify: async (_token, _keys, options) => {
      assert.equal(options.issuer, "https://oauth.telegram.org");
      assert.equal(options.audience, "123");
      return { payload };
    },
  },
}, { process: { env: {} }, Buffer });

test("Telegram authorization requests use fresh state, nonce and S256 PKCE", () => {
  const a = api.createTelegramOidcRequest("login"), b = api.createTelegramOidcRequest("login");
  assert.notEqual(a.state, b.state);
  assert.notEqual(a.nonce, b.nonce);
  assert.equal(a.challenge, crypto.createHash("sha256").update(a.verifier).digest("base64url"));
  assert.equal(api.sameTelegramState(a.state, b.state), false);
});
test("only a verified identity with the expected nonce is accepted", async () => {
  payload = { id: 123456, nonce: "expected" };
  assert.equal(await api.verifyTelegramIdToken("signed", "123", "expected"), "123456");
  await assert.rejects(api.verifyTelegramIdToken("signed", "123", "other"));
  payload = { nonce: "expected", sub: "other" };
  await assert.rejects(api.verifyTelegramIdToken("signed", "123", "expected"));
});
