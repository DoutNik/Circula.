import { useRef, useState } from "react";
import api from "../../api/api";
import { Field, FormPage, FormStatus } from "../../components/forms/FormUI";
import LegalConsent, { LEGAL_VERSION } from "../../components/forms/LegalConsent";
import styles from "../../components/forms/FormUI.module.css";
import { emailError, errorMessage, fieldProps, focusFirstError } from "../../utils/formValidation";

export default function GuardianAuthorization() {
  const form = useRef(null), sending = useRef(false);
  const [values, setValues] = useState({ requestId: "", code: "", guardianName: "", guardianEmail: "", relationship: "", decision: "approve", adultResponsible: false, termsAccepted: false });
  const [errors, setErrors] = useState({}), [message, setMessage] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  function change(event) {
    const { name, type, checked, value } = event.target;
    setValues(previous => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
    setErrors(previous => ({ ...previous, [name]: "" })); setError(""); setMessage("");
  }
  async function submit(event, requestCode = false) {
    event?.preventDefault(); if (sending.current) return;
    const invalid = { requestId: /^[0-9a-f-]{36}$/i.test(values.requestId.trim()) ? "" : "Copiá el número de solicitud del correo." };
    if (requestCode) invalid.guardianEmail = emailError(values.guardianEmail);
    else Object.assign(invalid, {
      code: /^\d{6}$/.test(values.code) ? "" : "Ingresá el código de 6 dígitos recibido en tu propio correo.",
      guardianName: values.guardianName.trim().length >= 3 ? "" : "Ingresá tu nombre y apellido.",
      relationship: values.relationship ? "" : "Indicá tu vínculo legal con el menor.",
      adultResponsible: values.adultResponsible ? "" : "Confirmá que sos su responsable mayor de edad.",
      termsAccepted: values.termsAccepted ? "" : "Leé y aceptá las condiciones para esta decisión.",
    });
    setErrors(invalid); if (Object.values(invalid).some(Boolean)) { focusFirstError(form.current, invalid); return; }
    sending.current = true; setBusy(true); setError(""); setMessage("");
    try {
      if (requestCode) {
        const { data } = await api.post("/users/guardian-revocation-code", { requestId: values.requestId.trim(), guardianEmail: values.guardianEmail.trim() }); setMessage(data.message);
      } else {
        const { data } = await api.post("/users/guardian-decision", { ...values, requestId: values.requestId.trim(), termsVersion: LEGAL_VERSION });
        setDone(true); setMessage(data.status === "approved" ? "Autorización registrada. El menor ya puede comprobar la habilitación desde su ventana de Circula." : "Autorización revocada. La cuenta no podrá operar mientras necesite una autorización y no la tenga vigente.");
      }
    } catch (error) { setError(errorMessage(error)); }
    finally { sending.current = false; setBusy(false); }
  }
  return <FormPage eyebrow="RESPONSABLES" title="Autorización de una cuenta de menor" description="Completá este trámite en tu propia ventana. No le compartas el código al menor. No necesitás crear una cuenta de Circula.">
    {done ? <FormStatus kind="success">{message}</FormStatus> : <form ref={form} onSubmit={submit} noValidate aria-busy={busy}>
      <p>Revisá en el correo qué cuenta solicita tu autorización. Al autorizar, declarás tener 18 años o más y responsabilidad parental o tutela sobre esa persona. Permitís que use publicaciones, chats, canjes y compra de Premium bajo tu supervisión. Acompañá las entregas y supervisá los pagos.</p>
      <p>Verificar el correo acredita el control de esa casilla; Circula no verifica automáticamente tu identidad documental ni el vínculo legal. No autorices si no sos responsable de esa cuenta.</p>
      <Field id="guardian-action" label="Qué querés hacer"><select className={styles.control} id="guardian-action" name="decision" value={values.decision} onChange={change} disabled={busy}><option value="approve">Autorizar la cuenta</option><option value="revoke">Revocar mi autorización</option></select></Field>
      <Field id="guardian-request" label="Número de solicitud" required error={errors.requestId}><input {...fieldProps("guardian-request", errors.requestId)} className={styles.control} name="requestId" value={values.requestId} onChange={change} maxLength={36} placeholder="Copiá el identificador del correo" disabled={busy} /></Field>
      {values.decision === "revoke" && <>
        <Field id="guardian-email" label="Tu correo como responsable" error={errors.guardianEmail}><input {...fieldProps("guardian-email", errors.guardianEmail)} className={styles.control} type="email" name="guardianEmail" value={values.guardianEmail} onChange={change} placeholder="responsable@ejemplo.com" disabled={busy} /></Field>
        <button className={styles.secondary} type="button" disabled={busy} onClick={() => submit(null, true)}>Enviar código para revocar</button>
      </>}
      <Field id="guardian-code" label="Código recibido por correo" required hint="Vence en 10 minutos y admite hasta 5 intentos." error={errors.code}><input {...fieldProps("guardian-code", errors.code, true)} className={styles.control} name="code" value={values.code} onChange={change} inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="000000" disabled={busy} /></Field>
      <Field id="guardian-name" label="Tu nombre y apellido" required error={errors.guardianName}><input {...fieldProps("guardian-name", errors.guardianName)} className={styles.control} name="guardianName" value={values.guardianName} onChange={change} maxLength={120} autoComplete="name" disabled={busy} /></Field>
      <Field id="guardian-relationship" label="Vínculo legal" required error={errors.relationship}><select {...fieldProps("guardian-relationship", errors.relationship)} className={styles.control} name="relationship" value={values.relationship} onChange={change} disabled={busy}><option value="">Elegí una opción</option><option value="parent">Madre o padre con responsabilidad parental</option><option value="guardian">Tutor o tutora legal</option></select></Field>
      <Field id="guardian-adult" label="Declaración del responsable" required error={errors.adultResponsible}><label><input {...fieldProps("guardian-adult", errors.adultResponsible)} type="checkbox" name="adultResponsible" checked={values.adultResponsible} onChange={change} disabled={busy} /> Tengo 18 años o más y responsabilidad parental o tutela sobre la persona indicada en el correo. Los datos que informé son correctos.</label></Field>
      <LegalConsent checked={values.termsAccepted} onChange={change} error={errors.termsAccepted} disabled={busy} />
      {message && <FormStatus kind="info">{message}</FormStatus>}{error && <FormStatus kind="error">{error}</FormStatus>}
      <button className={styles.primary} disabled={busy}>{busy ? "Registrando decisión…" : values.decision === "approve" ? "Registrar mi autorización" : "Revocar mi autorización"}</button>
    </form>}
    <p>Si desconocés la cuenta, no la autorices. Contactá a <a href="mailto:carlosklema@hotmail.com">carlosklema@hotmail.com</a> para denunciar un uso indebido o corregir los datos.</p>
  </FormPage>;
}
