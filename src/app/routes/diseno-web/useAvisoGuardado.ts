import { useCallback, useEffect, useRef } from "react";
import { useApp } from "../../../context/AppContext";

/**
 * Confirmación «Guardado ✓» para los ajustes en vivo del panel de diseño que se
 * persisten al instante (barras deslizantes, colores, densidades…). Espera 1s tras
 * la última modificación para no soltar un aviso por cada píxel arrastrado.
 */
export function useAvisoGuardado() {
  const { mostrarNotificacion } = useApp();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  return useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      mostrarNotificacion("Guardado ✓", "exito");
    }, 1000);
  }, [mostrarNotificacion]);
}
