import { Link } from "react-router-dom";
import styles from "../../components/termsAndConditions/TermsAndConditions.module.css";

const sections = [
  [
    "Edad y autorización del responsable",
    "La fecha de nacimiento y el correo del responsable se guardan de forma privada para controlar el acceso de menores. Registramos el nombre declarado del responsable, su relación declarada, la decisión de autorizar o revocar, la versión aceptada y la fecha. El código se almacena como un hash, vence y solo puede usarse una vez. No publicamos esos datos en el catálogo o perfil. La confirmación verifica acceso al correo, no prueba documentalmente la edad o el parentesco. Podés solicitar revisión, corrección o supresión a soporte; se evaluará la conservación mínima necesaria para atender reclamos y obligaciones aplicables.",
  ],
  [
    "Responsable y contacto",
    "El responsable del tratamiento es Carlos Emanuel Klema, con domicilio en Pasaje Sorrentino 81, Villa Carlos Paz, Córdoba, Argentina. Circula trata los datos necesarios para operar la plataforma de intercambio. Para consultas de privacidad, acceso, rectificación o supresión podés escribir a carlosklema@hotmail.com.",
  ],
  [
    "Datos que tratamos",
    "Al crear una cuenta se tratan nombre de usuario, correo, foto, ubicación y credenciales protegidas. También se tratan publicaciones, imágenes, mensajes, solicitudes de canje, reseñas, reportes, información técnica de seguridad y, si la autorizás, el token de notificaciones. Los pagos son procesados por Mercado Pago; Circula no almacena datos completos de tarjeta. Conservamos identificador, estado, importe, moneda y cuenta asociada al pago para gestionar el acceso Premium y sus devoluciones.",
  ],
  [
    "Finalidades y base de uso",
    "Usamos estos datos para crear y proteger cuentas, mostrar publicaciones, facilitar canjes y chats, gestionar Premium, prevenir fraude y abuso, atender solicitudes y cumplir obligaciones legales. El usuario puede retirar permisos opcionales de notificaciones desde su dispositivo.",
  ],
  [
    "Servicios que intervienen",
    "Firebase provee autenticación y notificaciones; Cloudinary aloja imágenes; Mercado Pago procesa pagos; Brevo envía los correos de verificación y recuperación; Cloudflare publica el sitio; Render aloja la API y Neon aloja PostgreSQL. Cada proveedor puede tratar datos conforme a sus propias políticas y bajo las configuraciones contratadas por Circula.",
  ],
  [
    "Conservación y seguridad",
    "Los datos se conservan mientras la cuenta esté activa o exista una obligación legal. La eliminación de cuenta borra el perfil, publicaciones y comunicaciones asociadas de la base operativa. Los registros mínimos de pagos y solicitudes de atención pueden conservarse para resolver reclamos y cumplir obligaciones aplicables; podés consultar o solicitar la supresión de esos datos al responsable. Las imágenes alojadas en Cloudinary y las copias de seguridad no se eliminan automáticamente con la cuenta: podés solicitar su revisión al mismo correo. Aplicamos autenticación, control de acceso, límites de solicitudes y conexiones seguras, aunque ningún sistema puede garantizar seguridad absoluta.",
  ],
  [
    "Tus derechos y eliminación",
    "Podés solicitar acceso, rectificación o supresión. También podés eliminar tu cuenta desde tu perfil, o usar la página pública de eliminación si no podés iniciar sesión. La solicitud por correo no revela si una cuenta existe y requiere confirmación mediante un enlace enviado al correo registrado.",
  ],
  [
    "Contenido de usuarios",
    "Las publicaciones, reseñas y mensajes son aportados por usuarios. Ofrecemos denuncia y bloqueo; las denuncias son revisadas por administración. No publiques datos personales de terceros, contenido ilegal o material que infrinja derechos ajenos.",
  ],
  [
    "Solicitudes y constancias",
    "Al pedir una baja, arrepentimiento, revisión de datos o denunciar un problema registramos el correo, motivo, fecha, número de solicitud y la información opcional que aportes. Estos datos son accesibles al responsable y a la administración para atender el pedido. Registramos también la versión y fecha de aceptación de los términos; no usamos esa aceptación como autorización para publicidad.",
  ],
  [
    "Información visible y almacenamiento en tu dispositivo",
    "Tu nombre de usuario, foto, localidad y publicaciones pueden ser visibles para otros usuarios. No publiques tu domicilio exacto ni datos de terceros. Guardamos información de sesión y preferencias en tu dispositivo, y archivos de la aplicación para facilitar la carga. Podés cerrar sesión y borrar los datos del sitio desde tu navegador.",
  ],
];

export default function PrivacyPolicy() {
  return (
    <main className={styles.page}>
      <article className={styles.document}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>CIRCULA · PRIVACIDAD</p>
          <h1>Política de Privacidad</h1>
          <p className={styles.subtitle}>Actualización en revisión: 5 de diciembre de 2026.</p>
        </header>
        <div className={styles.body}>
          {sections.map(([title, content]) => (
            <section className={styles.section} key={title}>
              <h2>{title}</h2>
              <p>{content}</p>
            </section>
          ))}
          <section className={styles.section}>
            <h2>Enlaces relacionados</h2>
            <p><Link to="/eliminar-cuenta">Solicitar eliminación de cuenta</Link></p>
            <p><Link to="/terminos-y-condiciones">Términos y condiciones</Link></p>
            <p><Link to="/atencion?tipo=privacy">Solicitar acceso, rectificación o supresión de datos</Link></p>
            <p>Podés consultar tus derechos y los canales de reclamo ante la <a href="https://www.argentina.gob.ar/aaip/datospersonales/derechos" target="_blank" rel="noopener noreferrer">Agencia de Acceso a la Información Pública</a>.</p>
          </section>
        </div>
      </article>
    </main>
  );
}
