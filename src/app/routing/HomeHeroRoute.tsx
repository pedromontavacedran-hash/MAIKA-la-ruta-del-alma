import { useEffect, useState } from "react";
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
  const size = 22;
  if (host.includes("tiktok.")) return <MarcaSvg marca="tiktok" size={size} />;
  if (host.includes("instagram.")) return <MarcaSvg marca="instagram" size={size} />;
  if (host.includes("wa.me") || host.includes("whatsapp.")) return <MarcaSvg marca="whatsapp" size={size} />;
  if (u === "/tienda" || u.startsWith("/tienda")) return <BolsaSvg size={size} />;
  if (!esRutaInterna(enlace.url)) return <GloboSvg size={size} />;
  return <span aria-hidden="true">{iconoParaEnlace(enlace)}</span>;
}

/** Fila de enlaces (misma config que `/enlaces`, editable en admin) anclada al pie del hero. */
function HeroRedesEnlaces() {
  const [enlaces, setEnlaces] = useState<EnlaceConfig[]>([]);

  useEffect(() => {
    let vivo = true;
    void leerEnlacesConfig().then((lista) => {
      if (vivo) setEnlaces(lista.filter((e) => e.activa));
    });
    return () => {
      vivo = false;
    };
  }, []);

  if (enlaces.length === 0) return null;

  return (
    <nav className="hero-redes" aria-label="Enlaces de MAIKA">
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
    </>
  );
}
