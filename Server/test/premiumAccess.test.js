const test = require("node:test");
const assert = require("node:assert/strict");
const { sixMonthsAfter, entitlement } = require("../src/utils/premiumAccess");
test("six calendar months clamp the day and preserve approval time", () => {
  assert.equal(sixMonthsAfter("2026-08-31T15:00:00Z").toISOString(), "2027-02-28T15:00:00.000Z");
  assert.equal(sixMonthsAfter("2023-08-31T15:00:00Z").toISOString(), "2024-02-29T15:00:00.000Z");
  assert.throws(() => sixMonthsAfter(null));
});
test("expired access stops at its exact deadline, without needing a webhook or scheduler", () => {
  const user = { plan: "premium" }, record = { grantsPremium: true, expiresAt: "2027-06-06T15:00:00Z" };
  assert.equal(entitlement(user, [record], new Date("2027-06-06T14:59:59Z")).plan, "premium");
  assert.equal(entitlement(user, [record], new Date(record.expiresAt)).plan, "notPremium");
  assert.equal(entitlement(user, [{ ...record, grantsPremium: false }]).plan, "notPremium");
  assert.equal(entitlement(user, [record, { grantsPremium: true, expiresAt: null }]).premiumExpiresAt, null);
  assert.equal(entitlement(user, [{ ...record, preserveExistingPremium: true }], new Date("2030-01-01")).plan, "premium");
});
