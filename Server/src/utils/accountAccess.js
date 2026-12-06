function ageInYears(birthDate, now = new Date()) {
  if (typeof birthDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const birth = new Date(`${birthDate}T12:00:00Z`);
  if (!Number.isFinite(+birth) || birth.toISOString().slice(0, 10) !== birthDate) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  if (birthDate > today) return null;
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (today.slice(5) < birthDate.slice(5) ? 1 : 0);
  return years <= 120 ? years : null;
}
function accessError(record, now) {
  if (!record || ageInYears(record.birthDate, now) == null) return { code: "AGE_DETAILS_REQUIRED", error: "Completá los datos de edad para habilitar tu cuenta." };
  if (ageInYears(record.birthDate, now) >= 18) return null;
  if (record.status === "approved") return null;
  return { code: "GUARDIAN_REQUIRED", error: record.status === "revoked" ? "La autorización fue revocada. Necesitás una nueva autorización del responsable." : "Tu responsable debe autorizar la cuenta antes de que puedas operar." };
}
async function assertAccountAccess(userId, dependencies) {
  const { User, AccountAccess } = dependencies || require("../DB_config");
  const [user, access] = await Promise.all([User.findByPk(userId, { attributes: ["id"] }), AccountAccess.findByPk(userId)]);
  if (!user) throw Object.assign(new Error("La cuenta no está disponible."), { status: 401 });
  const issue = accessError(access);
  if (issue) throw Object.assign(new Error(issue.error), { code: issue.code, status: 428 });
  return access;
}
module.exports = { ageInYears, accessError, assertAccountAccess };
