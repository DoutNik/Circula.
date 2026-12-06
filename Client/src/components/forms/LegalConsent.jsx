import { Link } from "react-router-dom";
export const LEGAL_VERSION = "2026-12-05";
export default function LegalConsent({ checked, onChange, error, disabled, id = "legal-consent" }) {
  return <div style={{ margin: "18px 0", padding: 14, border: `1px solid ${error ? "#b42318" : "var(--border-color, #9eada3)"}`, borderRadius: 12 }}>
    <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <input id={id} name="termsAccepted" type="checkbox" checked={checked} onChange={onChange} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      <span>Leí y acepto los <Link to="/terminos-y-condiciones" target="_blank" rel="noopener">Términos y condiciones</Link> y leí la <Link to="/privacidad" target="_blank" rel="noopener">Política de privacidad</Link>. No autorizo publicidad con esta casilla.</span>
    </label>
    {error && <p id={`${id}-error`} role="alert" style={{ color: "#b42318", marginBottom: 0 }}>{error}</p>}
  </div>;
}
