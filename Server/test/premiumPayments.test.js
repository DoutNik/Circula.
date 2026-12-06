const test = require("node:test");
const assert = require("node:assert/strict");
const { reconcilePremiumPayment } = require("../src/utils/premiumPayments");

function setup(plan = "notPremium") {
  const records = [];
  const user = { plan, async update(values) { Object.assign(this, values); } };
  const payment = { id: "1", external_reference: "10", live_mode: true, status: "approved", transaction_amount: 2000, currency_id: "ARS" };
  const reconcile = (changes = {}) => reconcilePremiumPayment({ userId: 10, paymentId: String(changes.id || "1"),
    fetchPayment: async () => ({ ...payment, ...changes }), isProd: true,
    User: { findByPk: async () => user }, conn: { transaction: fn => fn({ LOCK: { UPDATE: "UPDATE" } }) },
    PremiumPayment: { findAll: async () => records, create: async values => {
      const record = { ...values, async update(update) { Object.assign(this, update); } };
      records.push(record); return record;
    } },
  });
  return { reconcile, user, records };
}

test("approval is idempotent; full refund revokes and an approved recovery restores access", async () => {
  const s = setup();
  await s.reconcile(); await s.reconcile();
  assert.equal(s.records.length, 1); assert.equal(s.user.plan, "premium");
  await s.reconcile({ status: "refunded", transaction_amount_refunded: 2000 });
  assert.equal(s.user.plan, "notPremium");
  await s.reconcile(); assert.equal(s.user.plan, "premium");
});
test("chargeback revokes; another approved purchase keeps access", async () => {
  const s = setup(); await s.reconcile();
  await s.reconcile({ status: "charged_back" }); assert.equal(s.user.plan, "notPremium");
  await s.reconcile({ id: "2" });
  await s.reconcile({ status: "charged_back" }); assert.equal(s.user.plan, "premium");
});
test("partial refunds keep access, full amounts revoke even with approved status", async () => {
  const s = setup(); await s.reconcile({ transaction_amount_refunded: 1000 });
  assert.equal(s.user.plan, "premium");
  await s.reconcile({ transaction_amount_refunded: 2000 }); assert.equal(s.user.plan, "notPremium");
});
test("legacy/manual grants are preserved and flagged for review", async () => {
  const s = setup("premium");
  const result = await s.reconcile({ status: "refunded" });
  assert.equal(s.user.plan, "premium"); assert.equal(result.legacyReviewRequired, true);
});
test("wrong identity, amount, currency or test payment cannot mutate the ledger", async () => {
  for (const change of [{ external_reference: "11" }, { transaction_amount: 1 }, { currency_id: "USD" }, { live_mode: false }]) {
    const s = setup(); await assert.rejects(s.reconcile(change));
    assert.equal(s.records.length, 0); assert.equal(s.user.plan, "notPremium");
  }
});

test("new six-month purchases retain the original deadline on replay and stop granting when expired", async () => {
  const s = setup();
  const changes = { transaction_amount: 3000, date_approved: "2020-08-31T15:00:00Z" };
  await s.reconcile(changes);
  assert.equal(s.records[0].expiresAt.toISOString(), "2021-02-28T15:00:00.000Z");
  assert.equal(s.user.plan, "notPremium");
  await s.reconcile({ ...changes, date_approved: "2030-01-01T00:00:00Z" });
  assert.equal(s.records[0].expiresAt.toISOString(), "2021-02-28T15:00:00.000Z");
  assert.equal(s.user.plan, "notPremium");
  const fresh = setup();
  await assert.rejects(fresh.reconcile({ transaction_amount: 3000 }));
  assert.equal(fresh.records.length, 0);
});
