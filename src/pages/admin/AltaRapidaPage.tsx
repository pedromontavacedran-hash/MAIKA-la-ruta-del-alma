import { useEffect, useMemo, useRef, useState } from "react";
import AdminPageNav from "../../components/admin/AdminPageNav";
import { useApp } from "../../context/AppContext";
import { postAdminProductoApi } from "../../services/apiAdminProductos";
import {
  ensureAdminPanelJwtInSession,
  getLastAdminPanelLoginError,
  getLastAdminPanelRateLimitResetAt
} from "../../services/apiAuth";
import { isAdminAuthorized, setAdminAuthorization } from "../../utils/adminAuth";
import { redimensionarImagenADataUrl } from "../../utils/redimensionarImagen";
import { notificarError, notificarExito } from "../../utils/ui/notificaciones";
import "./altaRapida.css";

/**
 * Alta rápida de joyería pensada para móvil: solo los 6 datos del negocio
 * (foto, modelo, tipo, acabado, unidades, coste, venta). El código/id lo genera
 * el backend y la categoría queda fija en `joyas`. El formulario completo sigue
 * existiendo en /admin/nuevo-producto para el resto de campos.
 */

const TIPOS_PIEZA: { id: string; label: string }[] = [
  { id: "collares", label: "Collar" },
  { id: "colgantes-amuletos", label: "Colgante / Amuleto" },
  { id: "pulseras", label: "Pulsera" },
  { id: "anillos", label: "Anillo" },
  { id: "pendientes", label: "Pendientes" }
];

const ACABADOS: { value: "oro" | "acero"; label: string }[] = [
  { value: "oro", label: "Dorado" },
  { value: "acero", label: "Plateado" }
];

function parseNumeroFlexible(texto: string): number {
  const limpio = texto.trim().replace(",", ".");
  if (!limpio) return NaN;
  return Number(limpio);
}

export default function AltaRapidaPage() {
  const { setPagina, mostrarNotificacion } = useApp();

  // Esta pantalla va sobre negro liso (pedido del usuario: sin estrellas, como tarjeta de panel).
  // El fondo estrellado es global del shell; se oculta solo mientras esta página está montada.
  useEffect(() => {
    const capas = Array.from(document.querySelectorAll<HTMLElement>(".fondo-estrellado-aurora"));
    const previos = capas.map((c) => c.style.display);
    capas.forEach((c) => {
      c.style.display = "none";
    });
    return () => {
      capas.forEach((c, i) => {
        c.style.display = previos[i] ?? "";
      });
    };
  }, []);

  const [autorizada, setAutorizada] = useState(() => isAdminAuthorized());
  const [claveInput, setClaveInput] = useState("");
  const [entrandoClave, setEntrandoClave] = useState(false);
  const [errorClave, setErrorClave] = useState("");

  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [modelo, setModelo] = useState("");
  const [tipoPieza, setTipoPieza] = useState("");
  const [acabado, setAcabado] = useState<"" | "oro" | "acero">("");
  const [unidades, setUnidades] = useState("");
  const [coste, setCoste] = useState("");
  const [venta, setVenta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [piezaCreada, setPiezaCreada] = useState<{ id: number; nombre: string } | null>(null);
  const inputFotoRef = useRef<HTMLInputElement | null>(null);

  const margen = useMemo(() => {
    const c = parseNumeroFlexible(coste);
    const v = parseNumeroFlexible(venta);
    if (!Number.isFinite(c) || !Number.isFinite(v)) return null;
    return v - c;
  }, [coste, venta]);

  const volverDesdeAdmin = () => {
    setPagina(isAdminAuthorized() ? "admin" : "inicio");
  };

  /** Login propio de la página: esta pantalla se usa desde el móvil, donde el huevo de pascua de 5 clics no existe. `remember` para no pedir la clave cada vez en el teléfono. */
  const entrarConClave = async () => {
    if (!claveInput.trim() || entrandoClave) return;
    setEntrandoClave(true);
    setErrorClave("");
    try {
      const ok = await ensureAdminPanelJwtInSession(claveInput, true, { origen: "alta-rapida" });
      if (ok) {
        setAdminAuthorization(true);
        setAutorizada(true);
        return;
      }
      const motivo = getLastAdminPanelLoginError();
      const resetAt = getLastAdminPanelRateLimitResetAt();
      const resetTexto = resetAt
        ? new Date(resetAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
        : "";
      setErrorClave(
        motivo === "rate_limit"
          ? `Demasiados intentos.${resetTexto ? ` Vuelve a probar sobre las ${resetTexto}.` : " Espera unos minutos."}`
          : motivo === "network"
            ? "No se pudo contactar con el servidor."
            : "Contraseña incorrecta"
      );
    } finally {
      setEntrandoClave(false);
    }
  };

  const seleccionarFoto = async (file: File | undefined) => {
    if (!file) return;
    setProcesandoFoto(true);
    try {
      const dataUrl = await redimensionarImagenADataUrl(file);
      setFotoDataUrl(dataUrl);
    } catch (err) {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const tipo = file.type || ext || "desconocido";
      const esHeic = ext === "heic" || ext === "heif" || file.type.includes("heic") || file.type.includes("heif");
      const detalle = err instanceof Error && err.message ? ` (${err.message})` : "";
      notificarError(
        mostrarNotificacion,
        esHeic
          ? "❌ Las fotos HEIC de iPhone no las entiende el navegador. En el iPhone: Ajustes → Cámara → Formatos → «Más compatible» para que salgan en JPG."
          : `❌ No se pudo leer la foto (tipo: ${tipo})${detalle}`
      );
    } finally {
      setProcesandoFoto(false);
    }
  };

  const limpiarParaOtra = () => {
    setFotoDataUrl(null);
    setModelo("");
    setTipoPieza("");
    setAcabado("");
    setUnidades("");
    setCoste("");
    setVenta("");
    setPiezaCreada(null);
    if (inputFotoRef.current) inputFotoRef.current.value = "";
    window.scrollTo({ top: 0 });
  };

  const guardar = async () => {
    const nombre = modelo.trim();
    if (!fotoDataUrl) {
      notificarError(mostrarNotificacion, "❌ Falta la foto de la pieza");
      return;
    }
    if (!nombre) {
      notificarError(mostrarNotificacion, "❌ Falta el modelo (nombre de la pieza)");
      return;
    }
    if (!tipoPieza) {
      notificarError(mostrarNotificacion, "❌ Elige el tipo de pieza");
      return;
    }
    if (!acabado) {
      notificarError(mostrarNotificacion, "❌ Elige el acabado (dorado o plateado)");
      return;
    }
    const stockN = Math.floor(parseNumeroFlexible(unidades));
    if (!Number.isFinite(stockN) || stockN < 0) {
      notificarError(mostrarNotificacion, "❌ Las unidades no son válidas");
      return;
    }
    const costeN = parseNumeroFlexible(coste);
    if (!Number.isFinite(costeN) || costeN < 0) {
      notificarError(mostrarNotificacion, "❌ El coste por unidad no es válido");
      return;
    }
    const ventaN = parseNumeroFlexible(venta);
    if (!Number.isFinite(ventaN) || ventaN <= 0) {
      notificarError(mostrarNotificacion, "❌ El precio de venta no es válido");
      return;
    }

    setEnviando(true);
    try {
      const creado = await postAdminProductoApi({
        categoria: "joyas",
        nombre,
        precio: ventaN,
        stock: stockN,
        imagen: fotoDataUrl,
        descripcion: "",
        subcategoriaId: tipoPieza,
        acabadoJoya: acabado,
        precioCosteIvaIncluido: costeN,
        activo: true
      });
      notificarExito(mostrarNotificacion, `✅ «${creado.nombre}» ya está a la venta`);
      setPiezaCreada({ id: creado.id, nombre: creado.nombre });
      window.scrollTo({ top: 0 });
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      notificarError(mostrarNotificacion, `❌ ${m}`);
    } finally {
      setEnviando(false);
    }
  };

  if (!autorizada) {
    return (
      <div className="alta-rapida">
        <div className="alta-rapida__login">
          <h2 className="alta-rapida__titulo">⚡ Alta rápida de joyería</h2>
          <p className="alta-rapida__subtitulo">Zona privada — introduce la clave del panel</p>
          <div className="alta-rapida__campo">
            <label className="alta-rapida__label" htmlFor="ar-clave">🔑 Clave de administración</label>
            <input
              id="ar-clave"
              type="password"
              className="alta-rapida__input"
              value={claveInput}
              autoComplete="current-password"
              onChange={(e) => setClaveInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void entrarConClave();
              }}
            />
          </div>
          {errorClave ? <p className="alta-rapida__error-clave">{errorClave}</p> : null}
          <button
            type="button"
            className="alta-rapida__boton-principal"
            disabled={entrandoClave || !claveInput.trim()}
            onClick={() => {
              void entrarConClave();
            }}
          >
            {entrandoClave ? "Comprobando…" : "Entrar"}
          </button>
        </div>
      </div>
    );
  }

  if (piezaCreada) {
    return (
      <div className="alta-rapida">
        <AdminPageNav onVolver={volverDesdeAdmin} />
        <div className="alta-rapida__exito">
          <div className="alta-rapida__exito-icono">✅</div>
          <h2 className="alta-rapida__exito-titulo">{piezaCreada.nombre}</h2>
          <p className="alta-rapida__exito-texto">
            Ya está en la tienda, visible para todo el mundo. Código asignado: <strong>#{piezaCreada.id}</strong>
          </p>
          <button type="button" className="alta-rapida__boton-principal" onClick={limpiarParaOtra}>
            ➕ Añadir otra pieza
          </button>
          <button type="button" className="alta-rapida__boton-secundario" onClick={volverDesdeAdmin}>
            ← Volver al panel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="alta-rapida">
      <AdminPageNav onVolver={volverDesdeAdmin} />
      <h2 className="alta-rapida__titulo">⚡ Alta rápida de joyería</h2>
      <p className="alta-rapida__subtitulo">Solo lo esencial — el código se asigna solo</p>

      {/* 1 · Foto */}
      <div className="alta-rapida__campo">
        <span className="alta-rapida__label">📷 Foto de la pieza</span>
        <input
          ref={inputFotoRef}
          type="file"
          accept="image/*"
          className="alta-rapida__input-foto"
          aria-label="Elegir foto de la pieza"
          onChange={(e) => {
            void seleccionarFoto(e.target.files?.[0]);
          }}
        />
        {fotoDataUrl ? (
          <div className="alta-rapida__foto-preview-wrap">
            <img src={fotoDataUrl} alt="Vista previa de la pieza" className="alta-rapida__foto-preview" />
            <button
              type="button"
              className="alta-rapida__foto-cambiar"
              onClick={() => inputFotoRef.current?.click()}
            >
              Cambiar foto
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="alta-rapida__foto-zona"
            disabled={procesandoFoto}
            onClick={() => inputFotoRef.current?.click()}
          >
            {procesandoFoto ? "Preparando foto…" : "Toca aquí para hacer o elegir la foto"}
          </button>
        )}
      </div>

      {/* 2 · Modelo */}
      <div className="alta-rapida__campo">
        <label className="alta-rapida__label" htmlFor="ar-modelo">✍️ Modelo (nombre del artículo)</label>
        <input
          id="ar-modelo"
          type="text"
          className="alta-rapida__input"
          placeholder="Ej.: Pulsera luna con cuarzo"
          value={modelo}
          onChange={(e) => setModelo(e.target.value)}
          autoComplete="off"
        />
      </div>

      {/* 3 · Tipo de pieza */}
      <div className="alta-rapida__campo">
        <span className="alta-rapida__label">📿 Tipo de pieza</span>
        <div className="alta-rapida__botones-opcion">
          {TIPOS_PIEZA.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`alta-rapida__opcion${tipoPieza === t.id ? " alta-rapida__opcion--activa" : ""}`}
              onClick={() => setTipoPieza(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 · Acabado */}
      <div className="alta-rapida__campo">
        <span className="alta-rapida__label">✨ Acabado</span>
        <div className="alta-rapida__botones-opcion">
          {ACABADOS.map((a) => (
            <button
              key={a.value}
              type="button"
              className={`alta-rapida__opcion alta-rapida__opcion--acabado-${a.value}${acabado === a.value ? " alta-rapida__opcion--activa" : ""}`}
              onClick={() => setAcabado(a.value)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5 y 6 · Números */}
      <div className="alta-rapida__fila-numeros">
        <div className="alta-rapida__campo">
          <label className="alta-rapida__label" htmlFor="ar-unidades">📦 Unidades</label>
          <input
            id="ar-unidades"
            type="text"
            inputMode="numeric"
            className="alta-rapida__input"
            placeholder="Ej.: 5"
            value={unidades}
            onChange={(e) => setUnidades(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="alta-rapida__campo">
          <label className="alta-rapida__label" htmlFor="ar-coste">💶 Coste unidad (€)</label>
          <input
            id="ar-coste"
            type="text"
            inputMode="decimal"
            className="alta-rapida__input"
            placeholder="Lo que os cuesta"
            value={coste}
            onChange={(e) => setCoste(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="alta-rapida__campo">
          <label className="alta-rapida__label" htmlFor="ar-venta">🏷️ Venta unidad (€)</label>
          <input
            id="ar-venta"
            type="text"
            inputMode="decimal"
            className="alta-rapida__input"
            placeholder="Precio al público"
            value={venta}
            onChange={(e) => setVenta(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>

      {margen !== null ? (
        <p className={`alta-rapida__margen${margen < 0 ? " alta-rapida__margen--negativo" : ""}`}>
          Margen por pieza: <strong>{margen.toFixed(2).replace(".", ",")} €</strong>
          {margen < 0 ? " — ojo, vendéis por debajo de coste" : ""}
        </p>
      ) : null}

      <button
        type="button"
        className="alta-rapida__boton-principal"
        disabled={enviando || procesandoFoto}
        onClick={() => {
          void guardar();
        }}
      >
        {enviando ? "Guardando…" : "✅ Poner a la venta"}
      </button>
    </div>
  );
}
