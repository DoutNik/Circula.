const test = require("node:test");
const assert = require("node:assert/strict");
const { createReadinessProbe } = require("../src/utils/readiness");
test("database readiness deduplicates probes and reports connection failures", async () => {
  let calls = 0;
  const probe = createReadinessProbe(async () => { calls++; });
  assert.deepEqual(await Promise.all([probe(), probe(), probe()]), [true, true, true]);
  assert.equal(calls, 1);
  assert.equal(await createReadinessProbe(async () => { throw Error("offline"); })(), false);
});
test("a stuck connection returns unavailable without spawning more queries", async () => {
  let calls = 0;
  const probe = createReadinessProbe(() => { calls++; return new Promise(() => {}); }, { timeoutMs: 5 });
  assert.equal(await probe(), false); assert.equal(await probe(), false);
  assert.equal(calls, 1);
});
