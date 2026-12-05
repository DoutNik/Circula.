import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/api";
import style from "./paymentSuccess.module.css";

const MAX_ATTEMPTS = 8;
const RETRY_INTERVAL = 2000;

const PaymentSuccess = ({ onPlanUpdated }) => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [retry, setRetry] = useState(0);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timeoutId;

    const verifyPayment = async (currentAttempt = 0) => {
      setAttempt(currentAttempt);
      let nextStatus = "pending";
      try {
        const response = await api.get("/users/userId", { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.data?.plan === "premium") {
          onPlanUpdated?.(response.data);
          setStatus("premium");
          return;
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          setNeedsLogin(true);
          setStatus("error");
          return;
        }
        nextStatus = "error";
      }

      if (currentAttempt >= MAX_ATTEMPTS - 1) {
        setStatus(nextStatus);
        return;
      }
      timeoutId = window.setTimeout(() => verifyPayment(currentAttempt + 1), RETRY_INTERVAL);
    };

    setStatus("loading");
    setNeedsLogin(false);
    verifyPayment();
    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [retry, onPlanUpdated]);

  const handleRetry = () => setRetry(value => value + 1);

  return (
    <main className={style.container}>
      <section className={style.card}>
        {status === "loading" && (
          <>
            <div
              className={style.icon}
              aria-hidden="true"
            >
              🔄
            </div>

            <h1 className={style.title}>
              Confirmando tu pago...
            </h1>

            <p className={style.text}>
              Estamos verificando la activación de tu
              plan Premium.
            </p>

            <div
              className={style.loader}
              role="status"
              aria-label="Verificando pago"
            >
              <span />
              <span />
              <span />
            </div>

            <p className={style.progress}>
              Verificación {Math.min(attempt + 1, MAX_ATTEMPTS)}{" "}
              de {MAX_ATTEMPTS}
            </p>
          </>
        )}

        {status === "pending" && (
          <>
            <div
              className={style.icon}
              aria-hidden="true"
            >
              ⏳
            </div>

            <h1 className={style.title}>
              Activación pendiente
            </h1>

            <p className={style.text}>
              Todavía no pudimos confirmar la activación de Premium.
              Revisá el estado de tu operación en Mercado Pago antes de volver a pagar.
            </p>

            <div className={style.notice}>
              Esto puede ocurrir mientras el servidor
              termina de procesar la confirmación del pago.
            </div>

            <div className={style.actions}>
              <button
                type="button"
                className={style.primaryButton}
                onClick={handleRetry}
              >
                Revisar nuevamente
              </button>

              <button
                type="button"
                className={style.secondaryButton}
                onClick={() => navigate("/")}
              >
                Volver al inicio
              </button>
            </div>
          </>
        )}

        {status === "premium" && (
          <>
            <div
              className={style.icon}
              aria-hidden="true"
            >
              🎉
            </div>

            <h1 className={style.successTitle}>
              ¡Premium activado!
            </h1>

            <h2 className={style.subtitle}>
              👑 Ahora sos usuario Premium
            </h2>

            <p className={style.text}>
              Disfrutá de todas las funciones exclusivas
              de Circula.
            </p>

            <hr className={style.separator} />

            <div className={style.benefits}>
              <h3>💎 Beneficios que ya tenés</h3>

              <ul>
                <li>🚀 Publicaciones ilimitadas</li>
                <li>
                  👀 Ver quién quiere canjear contigo
                </li>
              </ul>
            </div>

            <div className={style.actions}>
              <button
                type="button"
                className={style.primaryButton}
                onClick={() => navigate("/profile")}
              >
                👤 Ir a mi perfil
              </button>

              <button
                type="button"
                className={style.secondaryButton}
                onClick={() => navigate("/")}
              >
                🏠 Volver al inicio
              </button>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div
              className={style.icon}
              aria-hidden="true"
            >
              ❌
            </div>

            <h1 className={style.title}>
              No pudimos verificar el pago
            </h1>

            <p className={style.text}>
              {needsLogin
                ? "Iniciá sesión con la cuenta que usaste para comprar y revisá tu plan. No vuelvas a pagar."
                : "Ocurrió un problema al consultar el estado actual de tu cuenta. No vuelvas a pagar sin revisar tu operación en Mercado Pago."}
            </p>

            <div className={style.actions}>
              <button
                type="button"
                className={style.primaryButton}
                onClick={needsLogin ? () => navigate("/login") : handleRetry}
              >
                {needsLogin ? "Iniciar sesión" : "Intentar nuevamente"}
              </button>

              <button
                type="button"
                className={style.secondaryButton}
                onClick={() => navigate("/")}
              >
                Volver al inicio
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
};

export default PaymentSuccess;
