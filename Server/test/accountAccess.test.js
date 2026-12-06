const test = require("node:test");
const assert = require("node:assert/strict");
const { ageInYears, accessError, assertAccountAccess } = require("../src/utils/accountAccess");
const date = new Date("2026-12-05T15:00:00Z");
test("age is private server policy using the Argentine calendar and real dates", () => {
  assert.equal(ageInYears("2008-12-05", date), 18);
  assert.equal(ageInYears("2008-12-06", date), 17);
  assert.equal(ageInYears("2008-12-05", new Date("2026-12-05T01:00:00Z")), 17);
  for (const invalid of [undefined, "2026-12-06", "2020-02-30", "1900-01-01", "2000-1-1"]) assert.equal(ageInYears(invalid, date), null);
});
test("a minor needs approval; revocation blocks and adulthood ends the guardian requirement", () => {
  assert.equal(accessError(null, date).code, "AGE_DETAILS_REQUIRED");
  for (const status of ["pending", "revoked", "adult", undefined]) assert.equal(accessError({ birthDate: "2014-01-01", status }, date).code, "GUARDIAN_REQUIRED");
  assert.equal(accessError({ birthDate: "2014-01-01", status: "approved" }, date), null);
  assert.equal(accessError({ birthDate: "2000-01-01", status: "revoked" }, date), null);
});
test("deleted accounts and missing access records fail closed", async () => {
  await assert.rejects(assertAccountAccess(1, { User: { findByPk: async () => null }, AccountAccess: { findByPk: async () => ({ birthDate: "2000-01-01" }) } }), { status: 401 });
  await assert.rejects(assertAccountAccess(1, { User: { findByPk: async () => ({ id: 1 }) }, AccountAccess: { findByPk: async () => null } }), { status: 428 });
});
