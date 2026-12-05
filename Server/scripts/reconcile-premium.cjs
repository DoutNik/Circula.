// Review known payments against Mercado Pago. Default: read-only.
// node Server/scripts/reconcile-premium.cjs --apply
require('../src/config/dotenv');
const { User, PremiumPayment, conn } = require('../src/DB_config');
const { MercadoPagoConfig, Payment } = require('mercadopago');
const { reconcilePremiumPayment } = require('../src/utils/premiumPayments');
const apply = process.argv.includes('--apply');
(async () => {
  try {
    if (!process.env.ACCESS_TOKEN?.startsWith('APP_USR-')) throw Error('Se requiere una credencial productiva de Mercado Pago.');
    const api = new Payment(new MercadoPagoConfig({ accessToken: process.env.ACCESS_TOKEN }));
    let lastId = '';
    const { Op } = require('sequelize');
    for (;;) {
      const rows = await PremiumPayment.findAll({ where: { id: { [Op.gt]: lastId } }, order: [['id', 'ASC']], limit: 100 });
      if (!rows.length) break;
      for (const row of rows) {
        try {
          if (apply) {
            const result = await reconcilePremiumPayment({ userId: row.userId, paymentId: row.id, User, PremiumPayment, conn, isProd: true, fetchPayment: id => api.get({ id }) });
            console.log(JSON.stringify({ paymentId: row.id, ...result }));
          } else {
            const payment = await api.get({ id: row.id });
            console.log(JSON.stringify({ paymentId: row.id, storedStatus: row.status, actualStatus: payment.status, legacyReviewRequired: row.preserveExistingPremium }));
          }
        } catch {
          console.error(JSON.stringify({ paymentId: row.id, error: 'No se pudo conciliar; revisar conectividad y configuración.' }));
          process.exitCode = 1;
        }
      }
      lastId = rows.at(-1).id;
    }
  } finally { await conn.close(); }
})().catch(() => { console.error('Conciliación fallida; comprobar conexión, migración y credenciales privadas.'); process.exitCode = 1; });
