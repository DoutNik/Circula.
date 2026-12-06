const test = require("node:test");
const assert = require("node:assert/strict");
const { Sequelize } = require("sequelize");
const { randomUUID } = require("node:crypto");
const { submitRequest } = require("../src/utils/consumerRequests");
const { ensureAcceptance, LEGAL_VERSION } = require("../src/utils/legalAcceptance");
test("isolated Postgres: consumer requests and legal acceptance survive retries without duplicate rows", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = new Sequelize(process.env.TEST_DATABASE_URL, { logging: false, dialectOptions: { ssl: { require: true, rejectUnauthorized: true } } });
  try {
    require("../src/models/ConsumerRequest")(db); require("../src/models/LegalAcceptance")(db); require("../src/models/User")(db);
    const { ConsumerRequest, LegalAcceptance, User } = db.models;
    await ConsumerRequest.sync(); await LegalAcceptance.sync(); await ConsumerRequest.sync(); await LegalAcceptance.sync();
    const name = `legal-test-${randomUUID()}`;
    const user = await User.create({ username: name, email: `${name}@example.com`, password: "test-only", ubication: "Test" });
    await Promise.all([1, 2, 3].map(() => ensureAcceptance(user.id, { termsAccepted: true, termsVersion: LEGAL_VERSION }, LegalAcceptance)));
    assert.equal(await LegalAcceptance.count({ where: { userId: user.id } }), 1);
    let deliveries = 0;
    const body = { id: randomUUID(), email: "qa@example.com", kind: "withdrawal" };
    const deps = { ConsumerRequest, sendMail: async () => { deliveries++; throw Error("simulated outage, no email sent"); } };
    const receipts = await Promise.all([submitRequest(body, deps), submitRequest(body, deps)]);
    assert.equal(receipts[0].id, receipts[1].id);
    assert.equal(await ConsumerRequest.count({ where: { id: body.id } }), 1);
    assert.equal(deliveries, 2); assert.equal(receipts[0].receiptSent, false);
  } finally { await db.close(); }
});
