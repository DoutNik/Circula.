const test = require("node:test");
const assert = require("node:assert/strict");
const { Sequelize } = require("sequelize");
const { randomUUID } = require("node:crypto");
const { reconcilePremiumPayment } = require("../src/utils/premiumPayments");

test("isolated Postgres: idempotent schema, simultaneous notifications, refund and rollback", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const conn = new Sequelize(process.env.TEST_DATABASE_URL, { logging: false, dialectOptions: { ssl: { require: true, rejectUnauthorized: true } } });
  try {
    require("../src/models/User")(conn);
    require("../src/models/PremiumPayment")(conn);
    const { User, PremiumPayment } = conn.models;
    await PremiumPayment.sync(); await PremiumPayment.sync();
    const { ensurePremiumSchema } = require("../src/utils/premiumAccess");
    await ensurePremiumSchema(conn); await ensurePremiumSchema(conn);
    const name = `payment-test-${randomUUID()}`;
    const user = await User.create({ username: name, email: `${name}@example.com`, password: "test-only", ubication: "Test" });
    const paymentId = randomUUID();
    let status = "approved";
    const reconcile = () => reconcilePremiumPayment({ userId: user.id, paymentId, User, PremiumPayment, conn, isProd: true,
      fetchPayment: async () => ({ id: paymentId, external_reference: String(user.id), status, live_mode: true,
        transaction_amount: 2000, currency_id: "ARS", transaction_amount_refunded: status === "refunded" ? 2000 : 0 }),
    });
    await Promise.all([reconcile(), reconcile(), reconcile()]);
    assert.equal(await PremiumPayment.count({ where: { userId: user.id } }), 1);
    assert.equal((await user.reload()).plan, "premium");
    status = "refunded"; await Promise.all([reconcile(), reconcile()]);
    assert.equal((await user.reload()).plan, "notPremium");
    const newPaymentId = randomUUID();
    const newOffer = () => reconcilePremiumPayment({ userId: user.id, paymentId: newPaymentId, User, PremiumPayment, conn, isProd: true,
      fetchPayment: async () => ({ id: newPaymentId, external_reference: String(user.id), status: "approved", live_mode: true,
        transaction_amount: 3000, currency_id: "ARS", date_approved: "2020-08-31T15:00:00Z" }),
    });
    await Promise.all([newOffer(), newOffer()]);
    const timed = await PremiumPayment.findByPk(newPaymentId);
    assert.equal(timed.expiresAt.toISOString(), "2021-02-28T15:00:00.000Z");
    assert.equal((await user.reload()).plan, "notPremium");
    status = "approved";
    await assert.rejects(conn.transaction(async transaction => {
      await user.update({ plan: "premium" }, { transaction });
      throw new Error("rollback-check");
    }), /rollback-check/);
    assert.equal((await user.reload()).plan, "notPremium");
  } finally { await conn.close(); }
});
