function sixMonthsAfter(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(+date)) throw new Error("El pago no tiene fecha de aprobación válida.");
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 6);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}
function activePayment(record, now = new Date()) {
  return record.grantsPremium && (!record.expiresAt || +new Date(record.expiresAt) > +now);
}
function entitlement(user, records, now = new Date()) {
  if (!records.length) return { plan: user.plan, premiumExpiresAt: null };
  const active = records.filter(record => activePayment(record, now));
  const perpetual = records.some(record => record.preserveExistingPremium) || active.some(record => !record.expiresAt);
  return { plan: perpetual || active.length ? "premium" : "notPremium",
    premiumExpiresAt: perpetual || !active.length ? null : new Date(Math.max(...active.map(record => +new Date(record.expiresAt)))).toISOString() };
}
async function getPremiumAccess(user, model) {
  const PremiumPayment = model || require("../DB_config").PremiumPayment;
  return entitlement(user, await PremiumPayment.findAll({ where: { userId: user.id } }));
}
async function ensurePremiumSchema(conn) {
  // Additive, idempotent migration also handles an existing payment ledger.
  await conn.query('ALTER TABLE "PremiumPayments" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP WITH TIME ZONE NULL');
}
module.exports = { sixMonthsAfter, activePayment, entitlement, getPremiumAccess, ensurePremiumSchema };
