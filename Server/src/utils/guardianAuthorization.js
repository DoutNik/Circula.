const { randomInt, randomUUID, createHmac, timingSafeEqual } = require("node:crypto");
const { ageInYears } = require("./accountAccess");
const { LEGAL_VERSION, validateAcceptance } = require("./legalAcceptance");
const failure = (error, status = 400) => ({ error, status });
function createGuardianAuthorization({ conn, User, AccountAccess, GuardianDecision, sendMail, secret, now = () => new Date(), generateCode = () => String(randomInt(0, 1000000)).padStart(6, "0") }) {
  const digest = (record, code, purpose) => {
    if (!secret) throw Error("Falta configurar la clave del servidor.");
    return createHmac("sha256", secret).update(JSON.stringify(["guardian", record.userId, record.requestId, record.guardianEmail, purpose, code])).digest("hex");
  };
  async function details(user, input, transaction) {
    const age = ageInYears(input.birthDate, now());
    if (age == null) throw Object.assign(Error("Ingresá una fecha de nacimiento válida."), { status: 400 });
    const guardianEmail = typeof input.guardianEmail === "string" ? input.guardianEmail.trim().toLowerCase() : "";
    if (age < 18 && (!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(guardianEmail) || guardianEmail.length > 254 || guardianEmail === user.email.toLowerCase())) {
      throw Object.assign(Error("Ingresá un correo del responsable distinto del correo de tu cuenta."), { status: 400 });
    }
    return AccountAccess.create({ userId: user.id, birthDate: input.birthDate, guardianEmail: age < 18 ? guardianEmail : null, status: age >= 18 ? "adult" : "pending", requestId: randomUUID() }, { transaction });
  }
  const view = record => record ? { birthDate: record.birthDate, guardianEmail: record.guardianEmail, status: record.status, requestId: record.requestId } : null;
  async function register(user, input, transaction) { return details(user, input, transaction); }
  async function saveDetails(user, input) {
    validateAcceptance(input);
    return conn.transaction(async transaction => {
      const currentUser = await User.findByPk(user.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!currentUser) throw Error("Cuenta no disponible.");
      const existing = await AccountAccess.findByPk(user.id, { transaction });
      // Birth date and responsible address cannot be changed to bypass a revocation.
      return view(existing || await details(user, input, transaction));
    });
  }
  async function sendCode(userId, purpose = "approve") {
    const result = await conn.transaction(async transaction => {
      const record = await AccountAccess.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
      const user = await User.findByPk(userId, { transaction });
      if (!record || !user || !record.guardianEmail || ageInYears(record.birthDate, now()) >= 18) return failure("No hay una solicitud disponible.");
      const time = now();
      if (purpose === "approve" && record.purpose === "revoke" && +record.codeExpiresAt > +time) return failure("Hay una revocación en curso. Esperá a que termine o contactá a soporte.", 409);
      const inWindow = record.windowStart && +time - +record.windowStart < 3600000;
      if (record.sentAt && +time - +record.sentAt < 60000 || inWindow && record.sendCount >= 5) return failure("Esperá antes de solicitar otro código. Máximo cinco envíos por hora.", 429);
      const code = generateCode();
      const codeHash = digest(record, code, purpose);
      await sendMail({ to: record.guardianEmail, subject: purpose === "approve" ? "Circula: autorización de una cuenta de menor" : "Circula: revocar autorización",
        text: `La cuenta ${user.username} (${user.email}) indicó este correo como responsable.\n\nSolicitud: ${record.requestId}\nCódigo: ${code}\nAcción: ${purpose === "approve" ? "AUTORIZAR" : "REVOCAR"}. Vence en 10 minutos.\n\nEntrá por tu cuenta a circula.pages.dev y abrí Autorización de menores, en el pie de página. Ingresá allí el número de solicitud y el código. No le compartas el código al menor.\n\nAl autorizar declarás ser mayor de 18 años y tener responsabilidad parental o tutela. Permitís publicaciones, chats, propuestas de canje y compra de Premium bajo tu supervisión. Supervisá los pagos y acompañá las entregas. Si no conocés la cuenta, no autorices y avisá a carlosklema@hotmail.com. Podés revocar desde la misma página.` });
      await record.update({ purpose, codeHash, codeExpiresAt: new Date(+time + 600000), sentAt: time, attempts: 0, windowStart: inWindow ? record.windowStart : time, sendCount: inWindow ? record.sendCount + 1 : 1 }, { transaction });
      return { sent: true };
    });
    if (result.error) throw Object.assign(Error(result.error), { status: result.status });
    return result;
  }
  async function decide(input) {
    validateAcceptance(input);
    if (!/^[0-9a-f-]{36}$/i.test(input.requestId || "") || !/^\d{6}$/.test(input.code || "") || !["approve", "revoke"].includes(input.decision)) throw Object.assign(Error("Revisá la solicitud, el código y la acción."), { status: 400 });
    if (input.adultResponsible !== true || typeof input.guardianName !== "string" || input.guardianName.trim().length < 3 || input.guardianName.trim().length > 120 || !["parent", "guardian"].includes(input.relationship)) throw Object.assign(Error("Completá tu nombre y declaración de responsable mayor de edad."), { status: 400 });
    const result = await conn.transaction(async transaction => {
      const record = await AccountAccess.findOne({ where: { requestId: input.requestId }, transaction, lock: transaction.LOCK.UPDATE });
      if (!record || !record.codeHash || !record.codeExpiresAt || +record.codeExpiresAt <= +now() || record.attempts >= 5 || record.purpose !== input.decision) return failure("El código no es válido, venció o ya fue utilizado.");
      const expected = digest(record, input.code, input.decision);
      if (!timingSafeEqual(Buffer.from(record.codeHash, "hex"), Buffer.from(expected, "hex"))) {
        await record.update({ attempts: record.attempts + 1 }, { transaction });
        return failure("El código no coincide. Revisá el correo del responsable.");
      }
      if (!await User.findByPk(record.userId, { transaction })) return failure("La cuenta ya no está disponible.");
      await GuardianDecision.create({ userId: record.userId, guardianEmail: record.guardianEmail, guardianName: input.guardianName.trim(), relationship: input.relationship, decision: input.decision, termsVersion: LEGAL_VERSION }, { transaction });
      await record.update({ status: input.decision === "approve" ? "approved" : "revoked", codeHash: null, codeExpiresAt: null }, { transaction });
      return { status: record.status, userId: record.userId };
    });
    if (result.error) throw Object.assign(Error(result.error), { status: result.status });
    return result;
  }
  return { register, saveDetails, sendCode, decide, view };
}
module.exports = { createGuardianAuthorization };
