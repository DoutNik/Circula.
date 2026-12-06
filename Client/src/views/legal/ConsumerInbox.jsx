import { useEffect, useState } from "react";
import api from "../../api/api";
import { FormPage, FormStatus } from "../../components/forms/FormUI";
import styles from "../../components/forms/FormUI.module.css";
export default function ConsumerInbox() {
  const [page, setPage] = useState(0), [refresh, setRefresh] = useState(0), [data, setData] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState(null);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError("");
    api.get(`/consumer-requests?offset=${page * 50}`, { signal: controller.signal }).then(response => setData(response.data)).catch(() => { if (!controller.signal.aborted) setError("No pudimos cargar las solicitudes."); });
    return () => controller.abort();
  }, [page, refresh]);
  async function resolve(row) {
    if (busy) return; setBusy(row.id); setError("");
    try { await api.patch(`/consumer-requests/${row.id}`, { status: row.status === "resolved" ? "pending" : "resolved" }); setRefresh(value => value + 1); }
    catch { setError("No pudimos guardar el estado."); } finally { setBusy(null); }
  }
  return <FormPage eyebrow="ADMINISTRACIÓN" title="Solicitudes de atención" description="Revisá los pedidos pendientes, incluso si falló la notificación por correo. Marcar resuelto no ejecuta devoluciones ni bajas." wide>
    {error && <FormStatus kind="error">{error}</FormStatus>}
    <button type="button" className={styles.secondary} onClick={() => setRefresh(value => value + 1)}>Actualizar</button>
    {!data && !error && <p role="status">Cargando…</p>}
    {data?.rows?.map(row => <article key={row.id} className={styles.section}>
      <h2>{row.kind} · {row.status === "resolved" ? "Resuelta" : "Pendiente"}</h2>
      <p>Comprobante: {row.id} · {new Date(row.createdAt).toLocaleString("es-AR")}</p>
      <p>Correo: {row.email} · Operación: {row.paymentId || "No informada"}</p>
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{row.details || "Sin detalle adicional"}</p>
      {(!row.supportNotifiedAt || !row.receiptSentAt) && <FormStatus kind="error">Hay correos sin confirmar. Revisá la entrega y contactá al solicitante.</FormStatus>}
      <button className={styles.secondary} type="button" disabled={Boolean(busy)} onClick={() => resolve(row)}>{row.status === "resolved" ? "Reabrir solicitud" : "Marcar como resuelta"}</button>
    </article>)}
    {data && <div className={styles.actions}><button type="button" disabled={page === 0} onClick={() => setPage(value => value - 1)}>Anterior</button><span>Página {page + 1} · {data.count} solicitudes</span><button type="button" disabled={(page + 1) * 50 >= data.count} onClick={() => setPage(value => value + 1)}>Siguiente</button></div>}
  </FormPage>;
}
