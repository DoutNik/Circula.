import { emailError } from "./formValidation";
export function ageFields(values) {
  const birth = new Date(`${values.birthDate}T12:00:00Z`);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(values.birthDate) && Number.isFinite(+birth) && birth.toISOString().slice(0, 10) === values.birthDate && values.birthDate <= today;
  const age = valid ? Number(today.slice(0, 4)) - Number(values.birthDate.slice(0, 4)) - (today.slice(5) < values.birthDate.slice(5) ? 1 : 0) : null;
  return {
    birthDate: age === null || age > 120 ? "Ingresá una fecha de nacimiento válida, que no sea futura." : "",
    guardianEmail: age !== null && age < 18 ? emailError(values.guardianEmail || "") || ((values.guardianEmail || "").trim().toLowerCase() === (values.email || "").trim().toLowerCase() ? "Usá el correo de tu responsable, distinto al tuyo." : "") : "",
  };
}
