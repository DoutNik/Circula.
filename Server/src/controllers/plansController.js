const { User, PremiumPayment, conn } = require("../DB_config");
const { reconcilePremiumPayment } = require("../utils/premiumPayments");
const { getPremiumAccess } = require("../utils/premiumAccess");
const { verifyMercadoPagoSignature } = require("../utils/mercadoPagoWebhook");
const config = require("../config/dotenv");
require("dotenv").config();
const { ACCESS_TOKEN, MP_WEBHOOK_SECRET, FRONTEND_URL } = process.env;
const { MercadoPagoConfig, Preference, Payment } = require("mercadopago");

const mpClient = new MercadoPagoConfig({ accessToken: ACCESS_TOKEN });
const PREMIUM_PRICE = 3000;
const PREMIUM_CURRENCY = "ARS";

const withoutTrailingSlash = (url) => url?.replace(/\/+$/, "");

exports.createOrder = async (userId) => {
  if (!ACCESS_TOKEN || (config.isProd && !ACCESS_TOKEN.startsWith("APP_USR-"))) {
    throw new Error("Los pagos Premium todavía no están configurados para producción.");
  }
  if (config.isProd && !MP_WEBHOOK_SECRET) {
    throw new Error("Falta configurar la validación de webhooks de Mercado Pago.");
  }
  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error("Usuario no encontrado");
  }

  if ((await getPremiumAccess(user)).plan === "premium") {
    throw new Error("Tu cuenta ya tiene el plan Premium activo");
  }

  const frontendUrl = withoutTrailingSlash(FRONTEND_URL);
  const backendUrl = withoutTrailingSlash(process.env.BACKEND_URL);
  if (!frontendUrl || !backendUrl) {
    throw new Error("La configuración de pagos no está completa");
  }

  const preference = {
    body: {
      items: [
        {
          title: "Premium Circula por 6 meses — pago único",
          quantity: 1,
          unit_price: PREMIUM_PRICE,
          currency_id: PREMIUM_CURRENCY,
        },
      ],

      // Se compone exclusivamente con el usuario autenticado de la API.
      external_reference: String(userId),

      back_urls: {
        // El cliente usa HashRouter; estas son rutas del frontend, no de la API.
        success: `${frontendUrl}/#/success`,
        failure: `${frontendUrl}/#/failure`,
        pending: `${frontendUrl}/#/pending`,
      },

      auto_return: "approved",

      notification_url: `${backendUrl}/plans/webhook`,
    },
  };

  const response = await new Preference(mpClient).create(preference);

  return response;
};

// Mercado Pago firma cada notificación con un header x-signature.
// Sin esta validación, cualquiera podía pegarle a /plans/webhook y forzar
// una lectura de pago (no podía "inventar" un pago aprobado porque igual
// se consulta la API real de MP, pero sí podía generar carga/ruido).
// Ver: https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks
exports.verifyWebhookSignature = (req) => {
  if (!MP_WEBHOOK_SECRET) {
    console.warn(
      "MP_WEBHOOK_SECRET no configurado: no se validará la firma solo en desarrollo",
    );
    // En producción se rechaza todo webhook sin secreto, en lugar de aceptar
    // notificaciones que cualquiera podría falsificar.
    return !config.isProd;
  }

  return verifyMercadoPagoSignature({
    headers: req.headers,
    query: req.query,
    secret: MP_WEBHOOK_SECRET,
  });
};

exports.webhook = async (data = {}, query = {}) => {
  if ((query.type || data.type) !== "payment") return;

  // La firma autentica el ID de la URL. El body de MP usa data: { id }.
  const paymentId = query["data.id"];
  if (typeof paymentId !== "string" || !/^\d+$/.test(paymentId)) {
    throw new Error("Webhook de pago sin identificador válido firmado.");
  }
  const bodyId = data.data?.id ?? data["data.id"];
  if (bodyId != null && String(bodyId) !== paymentId) {
    throw new Error("El identificador del pago no coincide con la firma.");
  }

  const payment = await new Payment(mpClient).get({ id: paymentId });

  if (!["approved", "refunded", "charged_back", "cancelled"].includes(payment.status)) return;
  if (config.isProd && payment.live_mode !== true) {
    throw new Error("Un pago de prueba no puede activar Premium en producción.");
  }

  if (
    ![2000, PREMIUM_PRICE].includes(Number(payment.transaction_amount)) ||
    payment.currency_id !== PREMIUM_CURRENCY
  ) {
    throw new Error("El pago no coincide con el precio del plan Premium");
  }

  const userId = Number(payment.external_reference);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error("El pago no tiene una referencia de usuario válida");
  }

  const result = await reconcilePremiumPayment({
    userId, paymentId, User, PremiumPayment, conn, isProd: config.isProd,
    fetchPayment: id => new Payment(mpClient).get({ id }),
  });
  console.info("premium-payment", { paymentId, ...result });
  return result;
};
