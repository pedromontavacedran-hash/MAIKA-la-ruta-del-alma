import { useCallback, useEffect, useState } from "react";
import { THEME } from "../../config";
import { getApiBaseUrl } from "../../config/apiBaseUrl";
import { fetchMaikaApi } from "../../utils/fetchMaikaApi";

type AccesoAdmin = {
  ts: number;
  ok: boolean;
  ip?: string;
  ua?: string;
  nombre?: string;
  origen?: string;
};

function resumenDispositivo(ua: string): string {
  const s = ua || "";
  const navegador = /Edg(e|A|iOS)?\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /Firefox\//.test(s)
        ? "Firefox"
        : /Chrome\//.test(s)
          ? "Chrome"
          : /Safari\//.test(s)
            ? "Safari"
            : "Otro";
  const so = /Android/.test(s)
    ? "Android"
    : /iPhone|iPad|iPod/.test(s)
      ? "iPhone/iPad"
      : /Windows/.test(s)
        ? "Windows"
        : /Mac OS X/.test(s)
          ? "Mac"
          : /Linux/.test(s)
            ? "Linux"
            : "";
  return so ? `${navegador} · ${so}` : navegador;
}

const ORIGEN_LABEL: Record<string, string> = {
  modal: "Menú",
  login: "Página acceso",
  "alta-rapida": "Alta rápida"
};

/** Registro de accesos al panel admin: quién entró, cuándo, desde dónde y si la clave era correcta. */
export default function AdminAccesosPanel() {
  const [accesos, setAccesos] = useState<AccesoAdmin[] | null>(null);
  const [error, setError] = useState(false);

  const cargar = useCallback(async () => {
    setError(false);
    try {
      const res = await fetchMaikaApi(`${getApiBaseUrl()}/admin/accesos`, { credentials: "include" });
      if (!res.ok) {
        setError(true);
        return;
      }
      const data = (await res.json()) as AccesoAdmin[];
      setAccesos(Array.isArray(data) ? data : []);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div className="admin-panel-categoria">
      <h3 className="admin-panel-categoria-titulo">Accesos al panel</h3>
      <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, margin: "0 0 12px" }}>
        Quién ha entrado (o lo ha intentado): nombre, dispositivo, IP y hora.
      </p>
      {error ? (
        <p style={{ color: "#ff8a8a", fontSize: 13 }}>
          No se pudo cargar el registro.{" "}
          <button
            type="button"
            onClick={() => void cargar()}
            style={{ background: "none", border: "none", color: THEME.goldMain, cursor: "pointer", textDecoration: "underline", padding: 0, fontSize: 13 }}
          >
            Reintentar
          </button>
        </p>
      ) : accesos === null ? (
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13 }}>Cargando…</p>
      ) : accesos.length === 0 ? (
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13 }}>Aún no hay accesos registrados.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 340, overflowY: "auto" }}>
          {accesos.map((a, i) => (
            <div
              key={`${a.ts}-${i}`}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 10,
                border: `1px solid ${a.ok ? "rgba(120,220,140,0.35)" : "rgba(255,110,110,0.4)"}`,
                background: a.ok ? "rgba(60,140,80,0.08)" : "rgba(160,50,50,0.10)"
              }}
            >
              <span style={{ fontSize: 16, lineHeight: 1.3 }} aria-hidden>
                {a.ok ? "✅" : "❌"}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ color: a.ok ? "#9fe6ae" : "#ff9c9c", fontSize: 14 }}>
                    {a.ok ? (a.nombre ? `Entró ${a.nombre}` : "Acceso concedido") : "Intento fallido"}
                    {a.origen && ORIGEN_LABEL[a.origen] ? ` · ${ORIGEN_LABEL[a.origen]}` : ""}
                  </strong>
                  <span style={{ color: "rgba(255,255,255,0.65)", fontSize: 12, whiteSpace: "nowrap" }}>
                    {new Date(a.ts).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 }}>
                  {resumenDispositivo(a.ua || "")}
                  {a.ip ? ` · IP ${a.ip}` : ""}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
