import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api/api";
import { Field, FormPage, FormStatus } from "../../components/forms/FormUI";
import styles from "../../components/forms/FormUI.module.css";
import { emailError, errorMessage, fieldProps, focusFirstError } from "../../utils/formValidation";

const labels = { withdrawal: "Arrepentimiento de compra", cancellation: "Baja de Premium", privacy: "Privacidad y datos personales", safety: "Denuncia o protección de menores" };
export default function ConsumerRequest() {
  const [params] = useSearchParams();
  const form = useRef(null), sending = useRef(false), requestId = useRef(crypto.randomUUID());
  const [values, setValues] = useState({ email: "", paymentId: "", details: "", kind: Object.hasOwn(labels, params.get("tipo")) ? params.get("tipo") : "withdrawal" });
  const [errors, setErrors] = useState({}), [status, setStatus] = useState(""), [busy, setBusy] = useState(false), [receipt, setReceipt] = useState(null);
  const selectedKind = Object.hasOwn(labels, params.get("tipo")) ? params.get("tipo") : "withdrawal";
  useEffect(() => {
    setValues(previous => ({ ...previous, kind: selectedKind }));
  }, [selectedKind]);
  function change(event) {
    setValues(previous => ({ ...previous, [event.target.name]: event.target.value }));
    setErrors(previous => ({ ...previous, [event.target.name]: "" })); setStatus("");
  }
  async function submit(event) {
    event.preventDefault(); if (sending.current) return;
    const invalid = { email: emailError(values.email), paymentId: values.paymentId.trim() && !/^\d{1,30}$/.test(values.paymentId.trim()) ? "Ingresá solo los números de la operación." : "", details: values.details.length > 2000 ? "Usá hasta 2.000 caracteres." : "" };
    setErrors(invalid);
    if (Object.values(invalid).some(Boolean)) { focusFirstError(form.current, invalid); return; }
    sending.current = true; setBusy(true); setStatus("");
    try {
      const { data } = await api.post("/consumer-requests", { ...values, id: requestId.current }, { timeout: 45000 });
      setReceipt(data);
    } catch (error) {
      setStatus(errorMessage(error, "No pudimos confirmar el registro. Reintentá sin cerrar la página o escribí a carlosklema@hotmail.com."));
    } finally { sending.current = false; setBusy(false); }
  }
  return <FormPage eyebrow="ATENCIÓN AL USUARIO" title={receipt ? "Solicitud registrada" : "Tu solicitud a Circula"} description="No necesitás registrarte ni iniciar sesión. La atención está a cargo de Carlos Emanuel Klema.">
    {receipt ? <div role="status">
      <FormStatus kind="success">Recibimos tu solicitud. Guardá este comprobante.</FormStatus>
      <p><strong>Número:</strong> {receipt.id}</p><p><strong>Fecha:</strong> {new Date(receipt.receivedAt).toLocaleString("es-AR")}</p>
      <p>La recepción no significa que el reintegro o la baja ya se hayan realizado. Revisaremos tu pedido y te responderemos al correo informado.</p>
      <p>{receipt.receiptSent ? "Enviamos una copia del comprobante por correo. Revisá también spam." : "No pudimos confirmar el envío del correo. Tu solicitud sí quedó guardada; conservá este número."}</p>
      <Link to="/">Volver al inicio</Link>
    </div> : <form ref={form} noValidate onSubmit={submit} aria-busy={busy}>
      <Field id="consumer-kind" label="Motivo" required>
        <select id="consumer-kind" className={styles.control} name="kind" value={values.kind} onChange={change} disabled={busy}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </Field>
      <Field id="consumer-email" label="Correo para responderte" required error={errors.email} hint="Para pagos, usá el correo de la compra si lo tenés disponible.">
        <input {...fieldProps("consumer-email", errors.email, true)} className={styles.control} name="email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={change} placeholder="vos@ejemplo.com" disabled={busy} />
      </Field>
      <Field id="consumer-payment" label="Número de operación de Mercado Pago (opcional)" error={errors.paymentId} hint="No es obligatorio para registrar el pedido.">
        <input {...fieldProps("consumer-payment", errors.paymentId, true)} className={styles.control} name="paymentId" inputMode="numeric" maxLength={30} value={values.paymentId} onChange={change} placeholder="Ejemplo: 1234567890" disabled={busy} />
      </Field>
      <Field id="consumer-details" label="Información adicional (opcional)" error={errors.details} hint="No envíes contraseñas, códigos, tarjetas ni documentos. Hasta 2.000 caracteres.">
        <textarea {...fieldProps("consumer-details", errors.details, true)} className={styles.control} name="details" rows={4} maxLength={2000} value={values.details} onChange={change} placeholder="Contanos lo necesario para ubicar tu compra o revisar tu solicitud." disabled={busy} />
      </Field>
      <p className={styles.help}>Usamos estos datos para registrar y atender tu solicitud. <Link to="/privacidad">Política de privacidad</Link>.</p>
      {status && <FormStatus kind="error">{status}</FormStatus>}
      <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Registrando…" : "Registrar solicitud"}</button>
    </form>}
    <p className={styles.help}>También podés escribir a <a href="mailto:carlosklema@hotmail.com">carlosklema@hotmail.com</a>. Para borrar tu cuenta, usá <Link to="/eliminar-cuenta">el procedimiento de eliminación</Link>.</p>
  </FormPage>;
}
