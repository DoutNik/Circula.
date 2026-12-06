# Controles legales y operativos — preparación, no certificación

## Datos confirmados por el titular

- Carlos Emanuel Klema.
- Pasaje Sorrentino 81, Villa Carlos Paz, Córdoba, Argentina.
- Soporte, pagos y denuncias: carlosklema@hotmail.com.
- Próxima oferta implementada localmente: $3.000 ARS por seis meses calendario desde la aprobación, sin renovación automática. Deben publicarse juntos frontend y backend; compras de $2.000 conservan sus condiciones anteriores.
- Infraestructura: presupuesto máximo de $15.000 ARS mensuales. No se contrató un plan nuevo.

## Implementado en esta revisión

- Identificación y contacto en términos y privacidad. Retiro de la afirmación no comprobada “todos los derechos registrados”.
- Aceptación expresa de términos y lectura de privacidad en registro y acceso con correo/Google. Registro en `LegalAcceptances` de cuenta, versión y fecha del servidor. No constituye autorización publicitaria ni verificación de edad o identidad.
- Registro y aceptación local dentro de una transacción; rechazo de una aceptación ausente, falsa o de otra versión. Las cuentas existentes deberán completar edad y aceptar al volver a iniciar sesión. Una sesión anterior sin datos de edad no permite operar; hay que volver a ingresar para completarlos.
- Enlaces visibles a arrepentimiento y baja, accesibles sin cuenta. Formulario público con correo necesario e información de operación/detalle opcional.
- `ConsumerRequests` guarda el pedido antes de intentar el envío de correo. Comprobante inmediato, identificador de reintento y estado de entrega; no reintegra dinero ni cancela cuentas automáticamente.
- Bandeja exclusiva de administradores en `/#/atencion/solicitudes`, paginada, para revisar incluso pedidos cuya notificación por correo falló. Marcar resuelta NO ejecuta reembolsos ni bajas.
- Solicitudes de privacidad y denuncias/protección de menores disponibles por el mismo canal.
- Privacidad aclara los registros conservados y que la eliminación de cuenta no elimina automáticamente los archivos de Cloudinary. Esto exige un procedimiento operativo de revisión y eliminación, no solo un texto.

## Decisiones pendientes antes de publicar

1. El titular eligió mantener cuentas de menores con autorización del responsable. Implementado: fecha privada, bloqueo de operaciones hasta autorización, código al correo distinto del responsable, declaración de vínculo y mayoría de edad, registro de decisión y revocación con desconexión de chat. El correo solo acredita control de la casilla; NO verifica documentalmente identidad, edad o parentesco. La adecuación jurídica y el procedimiento ante falsedad requieren revisión profesional antes del lanzamiento comercial.
2. Confirmar horario de atención que el titular pueda cumplir. No anunciar una disponibilidad humana ficticia. Revisar la Disposición 954/2025 y sus normas complementarias con asesoramiento local.
3. Publicar y probar la nueva oferta en producción. El vencimiento se comprueba en servidor al consultar el perfil, crear publicaciones y comprar; no depende de un webhook nuevo. Una notificación repetida no extiende los seis meses. Falta comprobar una notificación real con la nueva oferta y su recibo.
4. Revisar situación fiscal/facturación y obligaciones de registro de bases de datos, transferencias internacionales, conservación de pagos, consentimiento de menores y atención al consumidor con profesionales competentes. No se realizaron trámites fiscales, registrales ni una aprobación jurídica.

## Operación necesaria

- Abrir la bandeja de atención todos los días de operación; revisar solicitudes pendientes y avisos de correos fallidos. El sistema entrega el comprobante en pantalla pero la atención y ejecución siguen requiriendo al titular.
- Verificar propiedad de la operación antes de ejecutar un reintegro; no exigir registro para recibir el pedido. No pedir tarjetas, contraseñas o códigos.
- Gestionar las solicitudes de arrepentimiento/baja y su constancia conforme a los plazos aplicables. Guardar evidencia del resultado fuera de los registros públicos. Marcar resuelta solo después de atenderla.
- Resolver solicitudes de acceso, rectificación y supresión; revisar imágenes alojadas fuera de la base y datos conservados por proveedores.
- Nunca publicar los correos, detalles o IDs de cuenta de la bandeja de administración.

## Publicación y comprobación

- Publicar solo cuando las decisiones de edad y oferta estén resueltas. Las nuevas tablas son aditivas y se crean mediante el inicio actual del servidor; las pruebas se ejecutan primero en la rama aislada de Neon.
- Coordinar frontend y backend: el frontend debe enviar `termsAccepted` y `termsVersion`. Clientes antiguos no podrán completar un nuevo acceso sin actualizar la aplicación cuando la API exija aceptación.
- Validar en una ventana sin sesión que los enlaces de arrepentimiento y baja abren el formulario y el catálogo/detalle siguen siendo públicos.
- Con correo de prueba controlado y autorización para el envío: presentar un pedido, guardar comprobante, confirmar los dos correos y su aparición en la bandeja administrativa. No hacer una devolución real para probar solamente el formulario.
- Probar que un usuario común no puede listar ni cambiar solicitudes; que los errores aparecen junto al campo y que el mismo reintento no crea dos comprobantes.
- Revisados en navegador local: registro y autorización del responsable, casillas no premarcadas, errores junto al campo y foco en el primer error. Falta prueba completa en móvil y envío real del código parental. Las pruebas aisladas verifican consumo único, intentos limitados, revocación y bloqueo aun con JWT válido.
- Al actualizar, cerrar todas las ventanas de Circula y volver a abrir: una aplicación instalada puede seguir mostrando una versión anterior almacenada. Comprobar que aparecen fecha de nacimiento, autorización y la oferta de $3.000 por seis meses.
- La Disposición 3/2026 admite comprobaciones razonables de identidad exclusivamente para seguridad al ejecutar baja/arrepentimiento; el formulario continúa accesible sin registro. Fuente: https://www.argentina.gob.ar/normativa/nacional/norma-423007/texto

## Fuentes consultadas

- Código Civil y Comercial, arts. 26 y 684: https://www.argentina.gob.ar/normativa/nacional/ley-26994-235975/actualizacion
- Disposición 954/2025 (arrepentimiento, baja, comprobantes y atención): https://www.argentina.gob.ar/normativa/nacional/norma-417152/texto
- Normas complementarias, incluida Disposición 3/2026 (pendiente revisión del texto): https://www.argentina.gob.ar/normativa/nacional/norma-417152/normas-modifican
- Derechos sobre datos personales y canales de reclamo: https://www.argentina.gob.ar/aaip/datospersonales/derechos

Estas medidas reducen riesgos técnicos y facilitan el ejercicio de derechos. No garantizan cumplimiento integral ni sustituyen una revisión jurídica de la operación real.
