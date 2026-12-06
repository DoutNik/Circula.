const test = require("node:test");
const assert = require("node:assert/strict");
const { Sequelize } = require("sequelize");
const { randomUUID } = require("node:crypto");
const { createGuardianAuthorization } = require("../src/utils/guardianAuthorization");
const { assertAccountAccess } = require("../src/utils/accountAccess");
const { LEGAL_VERSION } = require("../src/utils/legalAcceptance");
test("isolated Postgres: guardian consent is required, single-use, retry-limited and revocable", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const conn = new Sequelize(process.env.TEST_DATABASE_URL, { logging: false, dialectOptions: { ssl: { require: true, rejectUnauthorized: true } } });
  try {
    for (const name of ["User", "AccountAccess", "GuardianDecision"]) require(`../src/models/${name}`)(conn);
    const { User, AccountAccess, GuardianDecision } = conn.models;
    await AccountAccess.sync(); await GuardianDecision.sync(); await AccountAccess.sync();
    const name = `guardian-test-${randomUUID()}`;
    const user = await User.create({ username: name, email: `${name}@example.com`, password: "test-only", ubication: "Test" });
    let time = new Date("2026-12-05T15:00:00Z"), sent = [];
    const service = createGuardianAuthorization({ conn, User, AccountAccess, GuardianDecision, secret: "test-secret", now: () => time, generateCode: () => "012345", sendMail: async mail => sent.push(mail) });
    await assert.rejects(service.saveDetails(user, { birthDate: "2014-05-20", guardianEmail: user.email, termsAccepted: true, termsVersion: LEGAL_VERSION }));
    const access = await service.saveDetails(user, { birthDate: "2014-05-20", guardianEmail: "responsible@example.com", termsAccepted: true, termsVersion: LEGAL_VERSION });
    await assert.rejects(assertAccountAccess(user.id, { User, AccountAccess }), { code: "GUARDIAN_REQUIRED" });
    const unchanged = await service.saveDetails(user, { birthDate: "1990-01-01", termsAccepted: true, termsVersion: LEGAL_VERSION });
    assert.equal(unchanged.birthDate, "2014-05-20");
    await service.sendCode(user.id);
    assert.equal(sent[0].to, "responsible@example.com");
    assert.ok(!JSON.stringify((await AccountAccess.findByPk(user.id)).toJSON()).includes("012345"));
    const input = { requestId: access.requestId, code: "012345", decision: "approve", guardianName: "Adulto de prueba", relationship: "parent", adultResponsible: true, termsAccepted: true, termsVersion: LEGAL_VERSION };
    await assert.rejects(service.decide({ ...input, adultResponsible: false }));
    await assert.rejects(service.decide({ ...input, code: "000000" }));
    assert.equal((await AccountAccess.findByPk(user.id)).attempts, 1);
    const confirmations = await Promise.allSettled([service.decide(input), service.decide(input)]);
    assert.equal(confirmations.filter(item => item.status === "fulfilled").length, 1);
    await assertAccountAccess(user.id, { User, AccountAccess });
    time = new Date(+time + 61000); await service.sendCode(user.id, "revoke");
    await assert.rejects(service.sendCode(user.id, "approve"), { status: 409 });
    await assert.rejects(service.decide(input)); // approval code cannot revoke.
    await service.decide({ ...input, decision: "revoke" });
    await assert.rejects(assertAccountAccess(user.id, { User, AccountAccess }), { code: "GUARDIAN_REQUIRED" });
    assert.equal(await GuardianDecision.count({ where: { userId: user.id } }), 2);
    time = new Date(+time + 61000); await service.sendCode(user.id);
    for (let i = 0; i < 5; i++) await assert.rejects(service.decide({ ...input, code: "000000" }));
    await assert.rejects(service.decide(input));
  } finally { await conn.close(); }
});
