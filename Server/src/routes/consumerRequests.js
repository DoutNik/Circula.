const router = require("express").Router();
const { ConsumerRequest } = require("../DB_config");
const { transporter } = require("../config/mailer");
const { submitRequest } = require("../utils/consumerRequests");
const authorization = require("../middleware/authorization");
const isAdmin = require("../middleware/isAdmin");
const { authLimiter } = require("../middleware/rateLimiters");

// Public: submitting a consumer request never requires an account or a payment token.
router.post("/", authLimiter, async (req, res) => {
  try {
    const result = await submitRequest(req.body, { ConsumerRequest, sendMail: mail => transporter.sendMail(mail) });
    return res.status(201).json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, fieldErrors: error.fieldErrors });
    console.error("consumer-request: persistence failed");
    return res.status(503).json({ error: "No pudimos registrar la solicitud. Reintentá o escribí a carlosklema@hotmail.com." });
  }
});
router.get("/", authorization, isAdmin, async (req, res) => {
  try {
    const offset = Math.max(0, Math.min(100000, Number.parseInt(req.query.offset, 10) || 0));
    return res.json(await ConsumerRequest.findAndCountAll({ limit: 50, offset, order: [["createdAt", "DESC"]] }));
  } catch { return res.status(503).json({ error: "No pudimos consultar las solicitudes." }); }
});
router.patch("/:id", authorization, isAdmin, async (req, res) => {
  if (!["pending", "resolved"].includes(req.body?.status) || !/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(400).json({ error: "Solicitud o estado inválido." });
  try {
    const record = await ConsumerRequest.findByPk(req.params.id);
    if (!record) return res.status(404).json({ error: "Solicitud no encontrada." });
    await record.update({ status: req.body.status });
    return res.json({ id: record.id, status: record.status });
  } catch { return res.status(503).json({ error: "No pudimos actualizar la solicitud." }); }
});
module.exports = router;
