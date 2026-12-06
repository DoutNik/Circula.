const SUPPORT_EMAIL = "carlosklema@hotmail.com";
const kinds = { withdrawal: "Arrepentimiento de compra", cancellation: "Baja de Premium", privacy: "Solicitud de privacidad", safety: "Denuncia o protección de menores" };
function validateRequest(body = {}) {
  const errors = {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || /[<>;,]/.test(email)) errors.email = "Ingresá un correo válido para responderte.";
  if (!Object.hasOwn(kinds, body.kind || "")) errors.kind = "Elegí el motivo de tu solicitud.";
  const paymentId = typeof body.paymentId === "string" ? body.paymentId.trim() : "";
  if (paymentId && !/^\d{1,30}$/.test(paymentId)) errors.paymentId = "El número de operación debe contener solo dígitos.";
  const details = typeof body.details === "string" ? body.details.trim() : "";
  if (details.length > 2000) errors.details = "Usá hasta 2.000 caracteres.";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id || "")) errors.id = "Recargá la página para iniciar la solicitud.";
  if (Object.keys(errors).length) throw Object.assign(new Error("Revisá los campos indicados."), { status: 400, fieldErrors: errors });
  return { id: body.id, email, kind: body.kind, paymentId: paymentId || null, details: details || null };
}

async function submitRequest(body, { ConsumerRequest, sendMail }) {
  const values = validateRequest(body);
  const [record, created] = await ConsumerRequest.findOrCreate({ where: { id: values.id }, defaults: values });
  if (!created && ["email", "kind", "paymentId", "details"].some(key => record[key] !== values[key])) {
    throw Object.assign(new Error("La solicitud ya fue enviada con otros datos. Iniciá una nueva."), { status: 409 });
  }
  // Persist before delivery: a provider outage must not erase the request.
  // Retries reuse the receipt and do not repeat emails already attempted here.
  if (created) {
    await Promise.allSettled([
      sendMail({ to: SUPPORT_EMAIL, replyTo: values.email, subject: `Circula · ${kinds[values.kind]} · ${values.id}`,
        text: `Solicitud ${values.id}\nTipo: ${kinds[values.kind]}\nCorreo: ${values.email}\nOperación: ${values.paymentId || "No informada"}\nDetalle: ${values.details || "No informado"}\n\nRevisar en el registro de atención. No ejecutar pagos o bajas sin comprobar la operación y el solicitante.` })
        .then(() => record.update({ supportNotifiedAt: new Date() })),
      sendMail({ to: values.email, subject: `Circula · Comprobante de solicitud ${values.id}`,
        text: `Registramos tu solicitud de ${kinds[values.kind].toLowerCase()}.\nComprobante: ${values.id}\nFecha: ${record.createdAt.toISOString()}\n\nEste comprobante confirma la recepción, no un reintegro ni la baja ya ejecutados. No necesitás enviar otra solicitud. Consultas: ${SUPPORT_EMAIL}. Si no la solicitaste, avisá al mismo correo; este mensaje no habilita cambios en tu cuenta.` })
        .then(() => record.update({ receiptSentAt: new Date() })),
    ]);
  }
  return { id: record.id, receivedAt: record.createdAt, status: "received", receiptSent: Boolean(record.receiptSentAt) };
}
module.exports = { validateRequest, submitRequest, SUPPORT_EMAIL, kinds };
