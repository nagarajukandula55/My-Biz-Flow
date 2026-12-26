const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
function load(fetch) {
  const mod = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/bizFlowLogistics.ts"), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const env = { AN_LOGISTICS_URL: "https://logistics.example.com", AN_LOGISTICS_INTEGRATION_KEY: "a".repeat(32) };
  vm.runInNewContext(code, { module: mod, exports: mod.exports, process: { env }, URL, AbortSignal, fetch });
  return { api: mod.exports, env };
}
test("server requests bind the authenticated partner ID and never put the key in the URL", async () => {
  let call;
  const { api } = load(async (url, options) => { call = { url: String(url), options }; return { ok: true }; });
  await api.bizFlowFetch("booking", "VND1234", { partnerRef: "OTHER", details: "test" });
  assert.equal(call.url, "https://logistics.example.com/api/integrations/my-biz-flow/booking");
  assert.equal(JSON.parse(call.options.body).partnerRef, "VND1234");
  assert.equal(call.options.headers["x-biz-flow-key"], "a".repeat(32));
  assert.equal(call.options.redirect, "error");
});
test("unconfigured or insecure origins and invalid partner IDs are rejected", async () => {
  const { api, env } = load(async () => { throw new Error("Unexpected fetch"); });
  env.AN_LOGISTICS_URL = "http://logistics.example.com";
  await assert.rejects(api.bizFlowFetch("overview", "VND1234"), /not configured/);
  env.AN_LOGISTICS_URL = "https://logistics.example.com";
  await assert.rejects(api.bizFlowFetch("overview", "../OTHER"), /Invalid partner/);
});
