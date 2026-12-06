# Lanzamiento de Circula — 6 de diciembre de 2026

Estado: preparación técnica en curso. Este documento NO certifica que producción esté lista ni que soporte 1.000 usuarios diarios.

## Verificación de Render — 6 de diciembre

- Publicado `ad24561a348001570985818fde9016b9c9e3a417` mediante despliegue específico. Panel: `Deploy succeeded | Live`, duración 42,5 s; registro `Database ready`.
- Guardado Health Check Path `/ready` en el panel.
- Comprobación HTTP posterior: `/health` 200 en 589 ms con la revisión correcta; `/ready` 200 en 611 ms; `/posts` 200 en 303 ms. Es una comprobación funcional en caliente, no una prueba de carga.
- Sigue en Free; no se contrató infraestructura ni se resolvió la suspensión por inactividad.
- La autorización de menores, atención al consumidor y nueva oferta de seis meses están en la siguiente revisión local. No están incluidas en `ad24561`. Publicar backend y frontend coordinados; Cloudflare requiere iniciar sesión.
- Pruebas de esta revisión: 61/61 backend contra rama aislada Neon, 11/11 frontend y compilación Vite exitosa. No se hicieron cargos, reembolsos reales ni envíos reales al responsable.

## Direcciones y versión

- Frontend: https://circula.pages.dev/
- API: https://circula-api-bmbv.onrender.com
- Render: https://dashboard.render.com/web/srv-dbg11kl9fdbs73ceresg/deploys
- Rama de publicación: `codex/render-neon-deploy`.
- Tras desplegar esta versión, `/health` muestra `revision` (commit de Render) y `/ready` consulta la base con respuesta acotada y caché de 5 segundos.
- El health check del servicio debe ser `/ready`. Cambiar el YAML no modifica necesariamente un servicio creado manualmente: comprobar el panel.

## 1. Premium: implementación y prueba de aceptación

La siguiente revisión cambia la oferta a pago único de $3.000 ARS por seis meses calendario desde la aprobación, sin renovación automática. El servidor comprueba vigencia al consultar perfil, publicar y comprar. Las compras anteriores de $2.000 ARS mantienen el acceso sin vencimiento ofrecido. Beneficios: más de tres publicaciones y consultar intereses recibidos. Producción `ad24561` todavía usa la oferta anterior hasta publicar la revisión nueva.

El webhook valida firma y consulta Mercado Pago; registra cada pago en `PremiumPayments`. La actualización del registro y del plan ocurre dentro de una transacción con bloqueo de la cuenta. Repetir una notificación no duplica registros. Se consulta de nuevo el estado dentro del bloqueo para evitar respuestas antiguas concurrentes. No se guardan tarjetas ni el payload completo del comprador.

- `approved`: habilita acceso cuando importe, moneda, referencia y modo real coinciden.
- Reembolso parcial: conserva acceso.
- Reembolso total o `charged_back`: quita ese acceso, salvo otra compra válida o concesión administrativa.
- Cuentas Premium anteriores al registro: se preservan y emiten `legacyReviewRequired`; hay que asociar sus pagos históricos antes de afirmar que sus devoluciones se resuelven automáticamente. No retirar accesos antiguos a ciegas.
- Cuenta eliminada: la notificación no recrea la cuenta.
- Las notificaciones de tipo distinto a `payment` no se procesan. Confirmar en Mercado Pago que las actualizaciones de pago llegan por ese tópico. La conciliación de registros conocidos cubre discrepancias si falta una notificación, pero todavía no está programada.

Prueba real (después de publicar):

1. Render → Deploys: comprobar que el commit publicado es el de esta entrega, posterior a `54f8c57`. Esperar estado Live y `/ready` HTTP 200.
2. Mercado Pago Developers → aplicación de Circula → Webhooks: confirmar URL `https://circula-api-bmbv.onrender.com/plans/webhook`, entorno producción, eventos de pagos y secreto privado correcto en Render. No compartir el secreto.
3. Elegir una cuenta de prueba de Circula sin Premium. El titular realiza personalmente una compra real permitida por Mercado Pago, después de aprobar el gasto. No usar tarjetas de prueba en producción ni pagar dos veces porque tarde la activación.
4. Guardar ID de pago y hora (no tarjeta/token). En Mercado Pago debe constar aprobado; en notificaciones, respuesta 200; en Render, evento `premium-payment` con ese ID y outcome `premium`.
5. Cerrar y abrir sesión: Premium continúa activo y permite publicar un cuarto artículo. La página de retorno no es la que concede acceso.
6. Reenviar la misma notificación desde Mercado Pago: debe seguir existiendo un solo registro para ese pago.
7. El titular efectúa un reembolso de la compra de prueba únicamente cuando lo autorice. Confirmar evento y pérdida del acceso de esa compra. No provocar un contracargo real: el caso se prueba con fixtures/entorno de prueba, no disputando un cargo legítimo.
8. Las cuentas antiguas requieren conciliación histórica individual. La liquidación de dinero al vendedor no es el disparador del acceso.

Conciliación de pagos ya registrados, con variables privadas del servidor:

```sh
node Server/scripts/reconcile-premium.cjs
# Revisar primero. La siguiente opción sí actualiza planes según Mercado Pago:
node Server/scripts/reconcile-premium.cjs --apply
```

No importa pagos históricos ausentes del registro. No emitir reembolsos mediante este script.

## 2. Decisiones comerciales y legales pendientes del titular

Confirmar por escrito: mantener pago único de $2.000 ARS; nombre completo/razón social del responsable; domicilio legal publicable; país; correo oficial; persona que atiende pagos y denuncias; edad mínima y mecanismo de consentimiento. No enviar DNI, contraseñas o datos de tarjeta por el chat.

Los términos de cobro recurrente se corrigieron para describir la implementación actual. Todavía NO están cerrados los textos de titular y edad. Deben revisarse junto con los derechos de revocación/reintegro aplicables antes de promocionar ventas. No basta con borrar los avisos de “pendiente”. Privacidad debe aclarar conservación de registros de pago y los plazos legales que confirme el titular.

## 3. Disponibilidad y capacidad

Lectura realizada en esta revisión: `/health` 200 en 22.642 ms; inmediatamente `/ready` 503 y `/posts` 503. No es una medición de capacidad ni demuestra por sí sola la causa del arranque lento.

Pasos del titular:

1. Indicar presupuesto mensual máximo para API + base + correo + imágenes. No se contrató ningún plan pago.
2. Render → circula-api → Settings → Instance Type: revisar una instancia paga siempre activa y su precio final. Aprobar el importe antes del cambio. No confundir el plan del workspace con la instancia del servicio.
3. Usar una región cercana a Neon (`aws-us-east-2`) cuando sea viable. Evaluar también la suspensión de Neon: mantener solo la API activa no garantiza que la base esté despierta.
4. Después del cambio, probar primera visita tras inactividad real y picos sobre staging. No usar pings como sustituto de una instancia adecuada.

Objetivo provisional: 1.000 personas activas durante el día. La concurrencia real depende de horarios, duración de sesión y peticiones. El script de carga propone 50 y 100 simultáneos y un pico de 200; NO afirma que esos valores ya estén soportados.

```sh
k6 run -e STAGING_API_URL=https://API-DE-STAGING Server/scripts/load-staging.mjs
```

Requiere una API de staging con datos sintéticos representativos (incluidas miles de publicaciones), base independiente y servicios de correo/pagos de prueba. El script rechaza el hostname de producción conocido. Solo mide catálogo: faltan escenarios autenticados, chat, escritura y subida de imágenes. Registrar p95 <1 s en peticiones comunes y errores <0,1%, memoria, CPU y conexiones. Un 429 cuenta como fallo; no desactivar límites globales en producción para aprobar la prueba. El catálogo actual devuelve todas las publicaciones: medir su crecimiento y planificar paginación en servidor antes de ampliar el volumen.

## 4. Prueba completa con dos cuentas

Usar dos correos controlados por vos y dos sesiones separadas (Chrome normal/incógnito o dos dispositivos). Nombres visibles `QA Circula A/B`; artículos claramente marcados como prueba y retirados al terminar. No usar cuentas de clientes ni iniciar intercambios con ellos.

Registrar por paso: versión, hora, dispositivo, resultado, captura sin credenciales. Repetir al menos en Android Chrome y iPhone Safari reales.

1. Sin sesión: abrir catálogo, combinar filtros, limpiar filtros y entrar al detalle de un producto. Debe mostrar contenido y pedir acceso solo al intentar operar.
2. Cuenta A: registro con contraseña. Probar campos vacíos, correo inválido, requisitos de contraseña y términos. El foco debe ir al primer error.
3. Recibir código por correo; probar uno incorrecto y luego el correcto. Debe iniciar sesión automáticamente. No compartir códigos.
4. Cuenta B: acceso con Google. Verificar nombre visible sin sufijos técnicos, cerrar sesión y volver a entrar.
5. Cuenta A: recuperar contraseña desde “Olvidé mi contraseña”. Completar el enlace personalmente, cambiarla y probar que la anterior ya no funciona.
6. Ambas cuentas: editar perfil y publicar un producto con fotos. Confirmar orientación, previsualización, errores de formato/tamaño, contenido final y ausencia de publicaciones duplicadas por doble clic.
7. Cuenta sin productos: intentar canjear y comprobar invitación a agregar uno.
8. A manifiesta interés en el producto de B; B realiza la acción recíproca correspondiente. Confirmar match y que solo los participantes ven el chat. La versión actual no certifica la entrega física ni registra una aceptación final del canje: no confundir match con intercambio completado.
9. Mensaje A→B y B→A, recargar y comprobar persistencia; reconectar tras perder internet. Una tercera cuenta no debe acceder al chat.
10. Denunciar SOLO contenido de prueba; revisar en administración. Bloquear la otra cuenta y comprobar restricciones reales de interacción. Desbloquear para continuar si la interfaz lo permite.
11. Probar Premium siguiendo el apartado anterior, separadamente y con aprobación del gasto.
12. Borrar SOLO una cuenta de prueba al finalizar: el titular confirma la eliminación irreversible. Verificar cierre de sesión, imposibilidad de acceso y desaparición de sus publicaciones. Revisar qué ocurre con mensajes y registros de pago según la política acordada.

No se ha ejecutado esta matriz completa en la versión final de producción.

## 5. Operación diaria, alertas y recuperación

Responsable y suplente: pendientes de designación. Correo publicado actualmente: carlosklema@hotmail.com (confirmar).

- Revisar diariamente pagos aprobados sin Premium, eventos `legacyReviewRequired`, denuncias pendientes y errores de correo. Registrar incidencia sin tokens ni contraseñas.
- Brevo: comprobar entrega/rebotes/bloqueos y cuota restante; mantener un remitente verificado. Probar recepción en Gmail y Outlook y recuperación, no solo que la API de Brevo acepte el envío.
- Configurar un monitor externo para `/ready` cada 1–5 minutos, alerta tras dos fallos y aviso de recuperación, con destinatario y suplente confirmados. Probar una caída controlada EN STAGING y confirmar recepción. No hay una alerta activa configurada por esta entrega.
- Revisión manual reproducible: `node Server/scripts/check-production.cjs`. Devuelve código de salida distinto de cero si falla salud, disponibilidad o catálogo.
- Neon informó `history_retention_seconds=21600` (6 horas). Confirmar el plan y ampliar ventana si el presupuesto lo permite. La rama de pruebas sin datos personales `launch-check-20261205` expira el 6 de diciembre a las 23:00 UTC; no es un respaldo de producción.
- Definir RPO (pérdida máxima admisible) y RTO (tiempo máximo de recuperación). Propuesta para aprobar: RPO 24 h como máximo, RTO 4 h; historial continuo más amplio para errores recientes.
- Preparar un backup diario cifrado fuera de Neon con `pg_dump` compatible con PostgreSQL 18, conexión directa y secretos privados. No guardar dumps ni contraseñas en Git ni en carpetas públicas. Definir destino, retención y custodio antes de automatizar. No se ha instalado ni ejecutado este respaldo.
- Ensayo de restauración: crear una rama/base separada, restaurar allí (nunca sobre production), comprobar cantidades de usuarios/posts/chats y vínculos de pagos, arrancar staging contra ella y verificar lectura/escritura. Guardar fecha, duración y resultado. Una copia sin ensayo de restauración no cuenta como recuperación probada.
- Incluir archivos de Cloudinary y configuración de Firebase/Brevo/Cloudflare/Render en el inventario: `pg_dump` solo cubre PostgreSQL.
- Preparar reversión de código: conservar commit anterior. La tabla nueva de pagos es aditiva; no eliminarla para revertir el código. Mientras se investiga, no hacer reembolsos ni cambios de planes masivos.

## Criterios para autorizar publicidad

- Versión final visible en Render y frontend; salud comprobada después de inactividad.
- Pago real y notificación real comprobados; historia de pagos antiguos conciliada.
- Oferta, titular, edad, privacidad y soporte confirmados.
- Dos cuentas completan la matriz en escritorio y móviles.
- Carga representativa aprobada en staging; alertas recibidas y recuperación ensayada.

Hasta entonces, mantener el lanzamiento comercial como pendiente.

Fuentes operativas: https://render.com/docs/free ; https://render.com/pricing ; https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/payment-notifications ; https://www.mercadopago.com.ar/developers/es/docs/sales-processing/cancellations-and-refunds
