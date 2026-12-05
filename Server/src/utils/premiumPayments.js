// Fetch inside the user lock: concurrent notifications cannot overwrite a new
// refund with an approved response fetched before that refund.
exports.reconcilePremiumPayment = async ({ userId, paymentId, fetchPayment, User, PremiumPayment, conn, isProd }) => {
  return conn.transaction(async transaction => {
    const user = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) return { outcome: "account-unavailable" };
    const payment = await fetchPayment(paymentId);
    if (String(payment.id) !== String(paymentId) || String(payment.external_reference) !== String(userId)) {
      throw new Error("El pago no coincide con la cuenta o el identificador esperado.");
    }
    if (isProd && payment.live_mode !== true) throw new Error("Pago de prueba en producción.");
    if (Number(payment.transaction_amount) !== 2000 || payment.currency_id !== "ARS") {
      throw new Error("El pago no coincide con el precio del plan Premium.");
    }
    const refundedAmount = Number(payment.transaction_amount_refunded || 0);
    if (!Number.isFinite(refundedAmount) || refundedAmount < 0) throw new Error("Importe de reembolso inválido.");
    const records = await PremiumPayment.findAll({ where: { userId }, transaction });
    const existing = records.find(record => String(record.id) === String(paymentId));
    if (existing && Number(existing.userId) !== Number(userId)) throw new Error("Pago asociado a otra cuenta.");
    const preserveExistingPremium = records.length === 0
      ? user.plan === "premium"
      : records.some(record => record.preserveExistingPremium);
    // A partial refund leaves access active; full refunds and chargebacks do not.
    const grantsPremium = payment.status === "approved" && refundedAmount < Number(payment.transaction_amount);
    const values = { id: String(paymentId), userId, status: payment.status, amount: payment.transaction_amount,
      refundedAmount, currency: payment.currency_id, grantsPremium, preserveExistingPremium };
    if (existing) await existing.update(values, { transaction });
    else await PremiumPayment.create(values, { transaction });
    const hasOtherPayment = records.some(record => String(record.id) !== String(paymentId) && record.grantsPremium);
    const plan = preserveExistingPremium || grantsPremium || hasOtherPayment ? "premium" : "notPremium";
    if (user.plan !== plan) await user.update({ plan }, { transaction });
    return { outcome: plan, legacyReviewRequired: preserveExistingPremium && !grantsPremium && !hasOtherPayment };
  });
};
