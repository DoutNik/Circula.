const test = require("node:test");
const assert = require("node:assert/strict");
const { LEGAL_VERSION, validateAcceptance, ensureAcceptance } = require("../src/utils/legalAcceptance");
test("acceptance is explicit, current and cannot be substituted by a truthy value", () => {
  for (const payload of [{}, { termsAccepted: "true", termsVersion: LEGAL_VERSION }, { termsAccepted: true, termsVersion: "old" }]) assert.throws(() => validateAcceptance(payload), { code: "LEGAL_ACCEPTANCE_REQUIRED" });
  assert.doesNotThrow(() => validateAcceptance({ termsAccepted: true, termsVersion: LEGAL_VERSION }));
});
test("existing acceptance is reused and new consent gets a server timestamp", async () => {
  await ensureAcceptance(1, {}, { findOne: async () => ({ acceptedAt: new Date() }), findOrCreate: () => assert.fail("do not rewrite") });
  let saved;
  const model = { findOne: async () => null, findOrCreate: async input => { saved = input; } };
  await assert.rejects(ensureAcceptance(1, {}, model), { status: 428 });
  await ensureAcceptance(1, { termsAccepted: true, termsVersion: LEGAL_VERSION }, model);
  assert.equal(saved.where.userId, 1); assert.ok(saved.defaults.acceptedAt instanceof Date);
});
