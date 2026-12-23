import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import BotonCerrar from "../components/BotonCerrar";
import type { ImagenLightbox } from "./tiendaHelpers";

const gold = "#d4af37";

export function TiendaLightbox({ imagen, onClose, ampliar = false }: { imagen: ImagenLightbox | null; onClose: () => void; ampliar?: boolean }) {
  const [activa, setActiva] = useState<string | null>(imagen?.src ?? null);
  useEffect(() => { setActiva(imagen?.src ?? null); }, [imagen?.src]);
  if (!imagen) return null;
  const galeria = (imagen.galeria ?? []).filter((s) => typeof s === "string" && s.length > 0);
  const tieneGaleria = galeria.length > 1;
  const srcActual = activa && galeria.includes(activa) ? activa : imagen.src;
  // Reserva espacio para la cruz, el pie y las miniaturas: la imagen nunca empuja el texto fuera de pantalla.
  // 72 de padding del overlay + 48 de la cruz + ~24 de gaps + miniaturas/pie si los hay.
  const extraVertical = (tieneGaleria ? 68 : 0) + (imagen.pie ? 44 : 0);
  const maxAltoImg = `min(calc(100dvh - ${144 + extraVertical}px), 85dvh)`;
  return createPortal(
    <div
      className="tienda-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Imagen ampliada"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10100,
        background: "rgba(0,0,0,0.9)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px 24px",
        boxSizing: "border-box",
        gap: 12,
        cursor: "pointer",
      }}
    >
      <BotonCerrar
        onClick={(e) => { e?.stopPropagation(); onClose(); }}
        ariaLabel="Cerrar"
        title="Cerrar"
        style={{ fontSize: 34, width: 48, height: 48 }}
      />
      <img
        src={srcActual}
        alt={imagen.alt}
        decoding="async"
        onClick={(e) => e.stopPropagation()}
        style={{ width: ampliar ? "min(1400px, 100%)" : undefined, height: ampliar ? maxAltoImg : undefined, maxWidth: "100%", maxHeight: maxAltoImg, minHeight: 0, objectFit: "contain", borderRadius: 12 }}
      />
      {imagen.pie ? (
        <p onClick={(e) => e.stopPropagation()} style={{ color: "rgba(255,255,255,0.9)", fontSize: "1rem", margin: 0, textAlign: "center", flexShrink: 0, maxWidth: "min(680px, 90vw)", cursor: "default" }}>
          {imagen.pie}
        </p>
      ) : null}
      {tieneGaleria ? (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", flexShrink: 0, cursor: "default" }}
        >
          {galeria.map((src) => {
            const esActiva = src === srcActual;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setActiva(src)}
                aria-label={esActiva ? "Foto actual" : "Ver otra foto"}
                style={{
                  padding: 0,
                  borderRadius: 8,
                  overflow: "hidden",
                  cursor: "pointer",
                  border: esActiva ? `2px solid ${gold}` : "2px solid rgba(212,175,55,0.25)",
                  background: "white",
                  opacity: esActiva ? 1 : 0.75
                }}
              >
                <img src={src} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: "cover", display: "block" }} />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>,
    document.body
  );
}
