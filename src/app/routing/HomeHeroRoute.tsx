import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import HeroParticles from "../../components/HeroParticles";
import MaikaLogoImg from "../../components/MaikaLogoImg";
import { iconoParaEnlace, type EnlaceConfig } from "../../config/enlaces";
import { MarcaSvg, GloboSvg, BolsaSvg } from "../../components/heroRedesIconos";
import { leerEnlacesConfig } from "../../services/apiEnlaces";
import type { HeroBannerAjuste } from "../../utils/heroBannerConfig";
import type { HeroLogoConfig } from "../../utils/heroLogoConfig";

function esRutaInterna(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//");
}

function hostDeUrl(url: string): string {
  try {
    return new URL(url, "https://maika.local").hostname.toLowerCase();
  } catch {
    return "";
  }
}

/** Icono dorado del enlace: logo de marca oficial cuando se conoce, genérico si no. */
function IconoEnlaceHero({ enlace }: { enlace: EnlaceConfig }) {
  const host = hostDeUrl(enlace.url);
  const u = enlace.url.toLowerCase();
  const size = 27;
  if (host.includes("tiktok.")) return <MarcaSvg marca="tiktok" size={size} />;
  if (host.includes("instagram.")) return <MarcaSvg marca="instagram" size={size} />;
  if (host.includes("wa.me") || host.includes("whatsapp.")) {
    /* El globo de WhatsApp lleva la colita abajo a la izquierda: se baja ~1px para alinearlo ópticamente con los demás */
    return (
      <span style={{ display: "inline-flex", transform: "translateY(1.5px)" }}>
        <MarcaSvg marca="whatsapp" size={size} />
      </span>
    );
  }
  if (u === "/tienda" || u.startsWith("/tienda")) return <BolsaSvg size={size} />;
  if (!esRutaInterna(enlace.url)) return <GloboSvg size={size} />;
  return <span aria-hidden="true">{iconoParaEnlace(enlace)}</span>;
}

/** Fila de enlaces (misma config que `/enlaces`, editable en admin) anclada al pie del hero. */
function HeroRedesEnlaces() {
  const [enlaces, setEnlaces] = useState<EnlaceConfig[]>([]);
  const [latidoActivo, setLatidoActivo] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let vivo = true;
    void leerEnlacesConfig().then((lista) => {
      if (vivo) setEnlaces(lista.filter((e) => e.activa));
    });
    return () => {
      vivo = false;
    };
  }, []);

  /* El latido arranca cuando la fila entra en pantalla (en móvil queda bajo el mandala,
     fuera de la vista inicial: si latiera al cargar, nadie lo vería). */
  useEffect(() => {
    const el = navRef.current;
    if (!el || latidoActivo) return;
    if (typeof IntersectionObserver === "undefined") {
      setLatidoActivo(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          setLatidoActivo(true);
          obs.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [enlaces, latidoActivo]);

  if (enlaces.length === 0) return null;

  return (
    <nav ref={navRef} className={latidoActivo ? "hero-redes hero-redes--latido" : "hero-redes"} aria-label="Enlaces de MAIKA">
      {enlaces.map((e) => {
        const contenido = (
          <>
            <span className="hero-redes__icono" aria-hidden="true"><IconoEnlaceHero enlace={e} /></span>
            <span className="hero-redes__etiqueta">{e.etiqueta}</span>
          </>
        );
        return esRutaInterna(e.url) ? (
          <Link key={e.id} to={e.url} className="hero-redes__btn" aria-label={e.etiqueta}>
            {contenido}
          </Link>
        ) : (
          <a key={e.id} href={e.url} className="hero-redes__btn" aria-label={e.etiqueta} target="_blank" rel="noopener noreferrer">
            {contenido}
          </a>
        );
      })}
    </nav>
  );
}

type HomeHeroRouteProps = {
  bannerSrc: string;
  bannerAjuste: HeroBannerAjuste;
  visualTick: number;
  logoCfg: HeroLogoConfig;
  portalTiendaActivo: boolean;
  /** Si no se pasa, el CTA «Explorar tienda» no se renderiza (tienda oculta). */
  onExplorarTienda?: () => void;
};

/** Inicio visual aislado de la tabla de rutas: no conoce sesión, catálogo ni estado del checkout. */
export function HomeHeroRoute({
  bannerSrc,
  bannerAjuste,
  visualTick,
  logoCfg,
  portalTiendaActivo,
  onExplorarTienda
}: HomeHeroRouteProps) {
  return (
    <>
      <section
        className={`hero-section${portalTiendaActivo ? " hero-section--portal-activo" : ""}`}
        data-maika="hero-main"
        aria-label="Banner principal"
        style={{ ["--hero-desktop-stretch-x" as string]: `${bannerAjuste.stretchX / 100}` }}
      >
        <div className="hero-section__visual">
          <div className="hero-section__img-scale-x">
            <img
              key={`hero-banner-${visualTick}`}
              src={bannerSrc}
              alt="Conecta con tu esencia - Magia y Bienestar para tu Alma"
              className="hero-section__img"
              style={{
                transformOrigin: "center center",
                transform: `scale(${bannerAjuste.zoom / 100})`
              }}
            />
          </div>
          <HeroParticles />
          <div className="hero-section__brand-stack">
            {logoCfg.mostrarHeroLogo ? (
              <MaikaLogoImg
                preferredSrc={(logoCfg.heroLogoUrl || "").trim() || undefined}
                alt="Logo MAIKA"
                className="hero-section__mandala"
                style={{
                  position: "relative",
                  width: `${logoCfg.heroLogoTamano}px`,
                  maxWidth: "min(92vw, 100%)",
                  height: "auto",
                  objectFit: "contain",
                  pointerEvents: "none",
                  zIndex: 9,
                  display: "block",
                  flexShrink: 0
                }}
              />
            ) : null}
            {onExplorarTienda ? (
              <button
                type="button"
                className="hero-section__btn-explorar"
                onClick={(event) => {
                  event.stopPropagation();
                  onExplorarTienda();
                }}
                aria-label="Explorar tienda"
              >
                Explorar tienda
              </button>
            ) : null}
          </div>
        </div>
        <HeroRedesEnlaces />
      </section>
      {portalTiendaActivo ? <div className="portal-tienda-overlay" aria-hidden="true" /> : null}
      <section
        aria-label="Presentación de MAIKA Rutas del Alma"
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "48px 24px 64px",
          textAlign: "center",
          /* Misma razón que el `flex-shrink: 0` del hero en home.css: dentro del scrollport
             flex-column de altura fija, esta sección también debe conservar su altura
             natural — si se aplasta, su contenido se desborda y solapa. El exceso
             vertical se resuelve con scroll. */
          flexShrink: 0
        }}
      >
        <h1
          style={{
            color: "var(--gold-main, #d4af37)",
            fontSize: "clamp(1.5rem, 3.5vw, 2.1rem)",
            fontWeight: 600,
            letterSpacing: "0.04em",
            margin: "0 0 18px"
          }}
        >
          MAIKA · Rutas del Alma
        </h1>
        <p style={{ color: "rgba(245, 235, 210, 0.88)", fontSize: 16, lineHeight: 1.75, margin: "0 0 14px" }}>
          Tienda online de bienestar espiritual: inciensos naturales, sales y productos para la
          limpieza energética y la armonía de tu espacio. También encontrarás Tarot Evolutivo,
          interpretación simbólica de sueños, horóscopos y las tradiciones del alma —la Cábala
          y los 72 Nombres— explicadas con calma y sin prisa.
        </p>
        <p style={{ color: "rgba(245, 235, 210, 0.62)", fontSize: 14, lineHeight: 1.7, margin: "0 0 26px" }}>
          Contenido de reflexión y acompañamiento personal, talleres y directos en nuestras redes.
        </p>
        <nav
          aria-label="Secciones principales"
          style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}
        >
          {[
            { to: "/tienda", label: "Tienda" },
            { to: "/servicios", label: "Servicios y Tarot" },
            { to: "/rutas-del-alma", label: "Rutas del Alma" },
            { to: "/articulos", label: "Artículos" }
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              style={{
                color: "var(--gold-main, #d4af37)",
                border: "1px solid rgba(212, 175, 55, 0.45)",
                borderRadius: 999,
                padding: "8px 20px",
                fontSize: 14,
                textDecoration: "none"
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}
