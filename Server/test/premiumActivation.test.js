const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

function setup(overrides = {}) {
  const calls = { payments: [], updates: [] };
  const user = { plan: "notPremium", async update(value) {
    calls.updates.push(value);
    Object.assign(this, value);
  }};
  const payment = {
    id: "456",
    status: "approved", live_mode: true, transaction_amount: 2000,
    currency_id: "ARS", external_reference: "10", ...overrides,
  };
  const dependencies = {
    "../DB_config": { User: { findByPk: async id => id === 10 ? user : null } },
    "../utils/premiumPayments": { reconcilePremiumPayment: async () => {
      if (user.plan !== "premium") await user.update({ plan: "premium" });
      return { outcome: "premium" };
    } },
    "../utils/mercadoPagoWebhook": require("../src/utils/mercadoPagoWebhook"),
    "../utils/premiumAccess": require("../src/utils/premiumAccess"),
    "../config/dotenv": { isProd: true },
    dotenv: { config() {} },
    mercadopago: {
      MercadoPagoConfig: class {},
      Preference: class {},
      Payment: class { async get({ id }) { calls.payments.push(id); return payment; } },
    },
  };
  const exports = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../src/controllers/plansController.js"), "utf8"), {
    exports, require: name => dependencies[name], process: { env: {} }, console,
  });
  return { webhook: exports.webhook, calls, user };
}

test("el body real de Mercado Pago activa Premium usando el ID firmado de la URL", async () => {
  const { webhook, calls, user } = setup();
  const body = { type: "payment", data: { id: "456" } };
  await webhook(body, { "data.id": "456", type: "payment" });
  assert.deepEqual(calls.payments, ["456"]);
  assert.equal(user.plan, "premium");
  await webhook(body, { "data.id": "456", type: "payment" });
  assert.equal(calls.updates.length, 1);
});

test("rechaza un ID alterado y un ID sin firma antes de consultar Mercado Pago", async () => {
  const { webhook, calls } = setup();
  await assert.rejects(webhook({ type: "payment", data: { id: "999" } }, { "data.id": "456" }), /coincide/);
  await assert.rejects(webhook({ type: "payment", data: { id: "456" } }), /firmado/);
  assert.equal(calls.payments.length, 0);
});

test("un pago pendiente no activa Premium", async () => {
  const { webhook, calls } = setup({ status: "pending" });
  await webhook({ type: "payment", data: { id: 456 } }, { "data.id": "456" });
  assert.equal(calls.updates.length, 0);
});

test("rechaza pagos de prueba, importes, monedas y referencias incorrectos", async () => {
  for (const override of [{ live_mode: false }, { transaction_amount: 20 }, { currency_id: "USD" }, { external_reference: "bad" }]) {
    const { webhook, calls } = setup(override);
    await assert.rejects(webhook({ type: "payment", data: { id: "456" } }, { "data.id": "456" }));
    assert.equal(calls.updates.length, 0);
  }
});
