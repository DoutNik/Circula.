import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/api";
import { Field, FormStatus } from "./FormUI";
import { LEGAL_VERSION } from "./LegalConsent";
import styles from "./FormUI.module.css";
import { errorMessage } from "../../utils/formValidation";

export default function AccountAccessGate({ credentials, onReady, onClose }) {
  const dialog = useRef(null);
  const [access, setAccess] = useState(undefined), [birthDate, setBirthDate] = useState(""), [guardianEmail, setGuardianEmail] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const payload = { ...credentials, termsVersion: LEGAL_VERSION };
  useEffect(() => { const node = dialog.current; node.showModal(); return () => node.close(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    api.post("/users/access-details", { ...credentials, action: "status" }, { signal: controller.signal }).then(({ data }) => setAccess(data.access)).catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)); });
    return () => controller.abort();
  }, [credentials]);
  async function act(action) {
    if (busy) return; setBusy(true); setError(""); setNotice("");
    try {
      if (action === "enter") { await onReady(); return; }
      const { data } = await api.post("/users/access-details", { ...payload, action, birthDate, guardianEmail });
      if (action === "save") {
        setAccess(data.access);
        if (data.access.status === "adult") await onReady();
      } else setNotice("Enviamos la solicitud al correo del responsable. Esa persona debe completar la autorización en su propia ventana de Circula. No te debe compartir el código.");
    } catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} style={{ width: "min(540px, calc(100vw - 32px))", maxHeight: "90vh", overflowY: "auto", padding: 24, borderRadius: 18, border: "1px solid #bdcbbb" }} aria-labelledby="access-title">
    <h2 id="access-title">Habilitá tu cuenta</h2>
    <p>El catálogo es público. Para operar necesitamos tu fecha de nacimiento y, si sos menor de 18 años, la autorización de tu responsable.</p>
    {access === undefined && !error && <p role="status">Consultando tu cuenta…</p>}
    {access === null && <form onSubmit={event => { event.preventDefault(); act("save"); }}>
      <Field id="access-birth" label="Fecha de nacimiento" required hint="Es privada. Si hay un error, la corrección se gestiona por soporte."><input className={styles.control} id="access-birth" type="date" value={birthDate} onChange={event => setBirthDate(event.target.value)} disabled={busy} required /></Field>
      <Field id="access-guardian" label="Correo del responsable (si sos menor de 18 años)" hint="Debe ser distinto al de tu cuenta."><input className={styles.control} id="access-guardian" type="email" value={guardianEmail} onChange={event => setGuardianEmail(event.target.value)} placeholder="responsable@ejemplo.com" disabled={busy} /></Field>
      <button className={styles.primary} disabled={busy}>Guardar y continuar</button>
    </form>}
    {access && <>
      {access.status !== "adult" && <p>Responsable: <strong>{access.guardianEmail}</strong>. Si el correo es incorrecto, contactá a soporte para corregirlo.</p>}
      {["pending", "revoked"].includes(access.status) && <button className={styles.primary} type="button" disabled={busy} onClick={() => act("send")}>Enviar solicitud al responsable</button>}
      <button className={styles.secondary} style={{ marginTop: 12 }} type="button" disabled={busy} onClick={() => act("enter")}>Comprobar habilitación y entrar</button>
      <p className={styles.help}>Mientras falte autorización, no podés publicar, chatear, canjear ni comprar. No vuelvas a registrarte.</p>
    </>}
    {notice && <FormStatus kind="success">{notice}</FormStatus>}{error && <FormStatus kind="error">{error}</FormStatus>}
    <p><Link to="/autorizacion-menores" target="_blank" rel="noopener">Página para el responsable</Link> · <a href="mailto:carlosklema@hotmail.com">Soporte</a></p>
    <button className={styles.subtle} type="button" disabled={busy} onClick={onClose}>Volver</button>
  </dialog>;
}
