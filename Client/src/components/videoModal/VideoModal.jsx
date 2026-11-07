import { useState } from "react";
import style from "./VideoModal.module.css";

const videoUrl = `${import.meta.env.BASE_URL}videos/circula-house.mp4`;

const VideoModal = ({ onClose }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className={style.modalOverlay}>
      <div
        className={style.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Cómo funciona Circula"
      >
        <button type="button" className={style.closeButton} onClick={onClose} aria-label="Cerrar video">
          ×
        </button>
        <div className={style.videoContainer}>
          {failed ? (
            <p className={style.error} role="alert">
              No pudimos reproducir el video. Podés{" "}
              <a href={videoUrl} target="_blank" rel="noreferrer">abrirlo en otra pestaña</a>.
            </p>
          ) : (
            <video
              src={videoUrl}
              controls
              playsInline
              preload="none"
              aria-label="Video de presentación de Circula"
              onError={() => setFailed(true)}
            >
              Tu navegador no admite este reproductor. <a href={videoUrl}>Abrir video</a>.
            </video>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoModal;
