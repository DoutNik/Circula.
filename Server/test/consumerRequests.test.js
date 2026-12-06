const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRequest, submitRequest } = require("../src/utils/consumerRequests");
const body = { id: "cd8db217-e11b-4c25-91cf-4d83bd7e3aff", email: " User@example.com ", kind: "withdrawal" };
test("consumer requests need no account, reason or payment ID, but validate contact and sizes", () => {
  assert.equal(validateRequest(body).email, "user@example.com");
  for (const change of [{ email: "a@b.com,c@d.com" }, { email: "x\r\nBcc: x@example.com" }, { kind: "__proto__" }, { details: "x".repeat(2001) }, { paymentId: "abc" }, { id: "bad" }]) {
    assert.throws(() => validateRequest({ ...body, ...change }), { status: 400 });
  }
});
test("failed email delivery preserves the receipt; duplicate submissions do not resend", async () => {
  let row, deliveries = 0;
  const deps = { ConsumerRequest: { findOrCreate: async ({ defaults }) => {
    if (row) return [row, false];
    row = { ...defaults, createdAt: new Date(), update: async () => {} }; return [row, true];
  } }, sendMail: async () => { deliveries++; throw Error("offline"); } };
  const first = await submitRequest(body, deps);
  assert.equal(first.id, body.id); assert.equal(first.receiptSent, false);
  assert.equal((await submitRequest(body, deps)).id, first.id); assert.equal(deliveries, 2);
  await assert.rejects(submitRequest({ ...body, email: "different@example.com" }, deps), { status: 409 });
});
test("a persistence error never sends mail or returns a receipt", async () => {
  await assert.rejects(submitRequest(body, { ConsumerRequest: { findOrCreate: async () => { throw Error("database offline"); } }, sendMail: () => assert.fail("must not send") }), /database offline/);
});
