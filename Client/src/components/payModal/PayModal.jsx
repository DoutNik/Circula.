import React, { useState } from "react";
import { motion } from "framer-motion";
import style from "./PayModal.module.css";
import api from "../../api/api";
const PayModal = ({ isOpen, onClose }) => {
  const [paymentError, setPaymentError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const handlePremium = async () => {
    if (isLoading) return;
    setPaymentError("");
    setIsLoading(true);
    try {
      const paymentData = {
        title: "Premium",
      };
      const response = await api.post("/plans/create-order", paymentData);
      if (response?.data?.init_point) {
        window.location.href = response.data.init_point;
      } else {
        setPaymentError("No se recibió el enlace de pago. Intentá nuevamente.");
      }
    } catch (error) {
      console.error("Error al realizar solicitud de compra:", error);
      const message = error.response?.data?.error;
      setPaymentError(typeof message === "string" && message.trim()
        ? message
        : "No se pudo iniciar el pago. Intentá nuevamente en unos minutos.");
    } finally {
      setIsLoading(false);
    }
  };
  if (!isOpen) return null;
  return (
    <motion.div
      className={style.modaloverlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      {" "}
      <motion.div
        className={style.modalcontent}
        initial={{ opacity: 0, scale: 0.75, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-title"
      >
        {" "}
        {/* CERRAR */}{" "}
        <button
          type="button"
          onClick={onClose}
          className={style.close}
          aria-label="Cerrar"
        >
          {" "}
          ✖️{" "}
        </button>{" "}
        {/* CONTENIDO */}{" "}
        <div className={style.modalbody}>
          {" "}
          <h2 id="premium-title"> ¡Sé Premium! </h2>{" "}
          <p> 💛 ¡Publicá todos los artículos que quieras! 💛 </p>{" "}
          <p> 👀 Mirá quién quiere canjear con vos 👀 </p>{" "}
          {paymentError && <p role="alert">{paymentError}</p>}
          <button type="button" className={style.pay} onClick={handlePremium} disabled={isLoading}>
            {" "}
            {isLoading ? "Preparando pago…" : "Sé Premium"}{" "}
          </button>{" "}
          <p><strong>Pago único de $3.000 ARS por 6 meses</strong></p>
          <p>Desde la aprobación del pago. Sin cobros mensuales ni renovación automática.</p>
          <p>Se activa al confirmar el pago. <a href="/#/terminos-y-condiciones">Ver condiciones y reembolsos</a>.</p>{" "}
        </div>{" "}
      </motion.div>{" "}
    </motion.div>
  );
};
export default PayModal;
