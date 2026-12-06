const jwt = require("jsonwebtoken");
require("dotenv").config();

function createAuthorization(checkAccess) { return async (req, res, next) => {
  try {
    const jwtToken = req.header("token");

    if (!jwtToken) {
      return res.status(401).json({
        error: "No autorizado: falta el token.",
      });
    }

    const payload = jwt.verify(jwtToken, process.env.JWTSECRET);

    if (payload.emailVerified !== true) {
      return res.status(401).json({ error: "Volvé a iniciar sesión para verificar tu correo." });
    }

    // Soporta payload.user como número o como objeto { id }.
    const rawUserId = payload.user?.id ?? payload.user;
    const userId = Number(rawUserId);

    if (!Number.isInteger(userId)) {
      return res.status(401).json({
        error: "No autorizado: token sin usuario válido.",
      });
    }

    // El usuario autenticado queda disponible para las rutas.
    req.authUserId = userId;

    // Removing an account remains available without a guardian grant.
    if (!(req.method === "DELETE" && req.baseUrl === "/users" && req.path === "/me")) {
      try { await checkAccess(userId); }
      catch (error) { return res.status(error.status || 503).json({ code: error.code, error: error.status ? error.message : "No pudimos comprobar la habilitación de tu cuenta." }); }
    }
    return next();
  } catch (error) {
    console.error("Error JWT:", error.message);

    return res.status(401).json({
      error: "No autorizado: token inválido o vencido.",
    });
  }
}; }
module.exports = createAuthorization(userId => require("../utils/accountAccess").assertAccountAccess(userId));
module.exports.createAuthorization = createAuthorization;
