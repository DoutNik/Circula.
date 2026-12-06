const LEGAL_VERSION = "2026-12-05";
function validateAcceptance(input = {}) {
  if (input.termsAccepted !== true || input.termsVersion !== LEGAL_VERSION) {
    throw Object.assign(new Error("Leé y aceptá los términos y la política de privacidad para continuar."), { code: "LEGAL_ACCEPTANCE_REQUIRED", status: 428 });
  }
}
async function ensureAcceptance(userId, input, LegalAcceptance, transaction) {
  const where = { userId, version: LEGAL_VERSION };
  if (await LegalAcceptance.findOne({ where, transaction })) return;
  validateAcceptance(input);
  await LegalAcceptance.findOrCreate({ where, defaults: { acceptedAt: new Date() }, transaction });
}
module.exports = { LEGAL_VERSION, validateAcceptance, ensureAcceptance };
