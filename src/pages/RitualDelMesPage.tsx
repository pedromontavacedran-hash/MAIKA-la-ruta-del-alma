import { CHECKOUT_CONFIG } from "../config/checkoutConfig";
import "./ritualDelMes.css";

/*
 * /ritual-del-mes — landing del ritual destacado de temporada.
 * Ahora: Ritual de Fin de Año (kit físico de la tienda, id 348, 14,50€).
 * La reserva se hace siempre por WhatsApp, como el resto de servicios.
 * Contenido estático por diseño: la página la edita el equipo al cambiar de temporada.
 */

const WHATSAPP_RITUAL = `https://wa.me/${CHECKOUT_CONFIG.whatsappNumber}?text=${encodeURIComponent(
  "Hola Maika, me interesa el Ritual de Fin de Año (14,50€). ¿Cómo puedo conseguirlo?"
)}`;

const INCLUYE = [
  {
    icono: "🌾",
    titulo: "Lentejas de la abundancia",
    texto: "el símbolo clásico de Nochevieja para que nunca falte en tu mesa ni en tu año."
  },
  {
    icono: "🍚",
    titulo: "Arroz de la prosperidad",
    texto: "tradición de prosperidad y buen augurio para el ciclo que comienza."
  },
  {
    icono: "🕯️",
    titulo: "Vela blanca con llave simbólica",
    texto: "para abrir caminos: la enciendes con tu intención puesta en el año nuevo."
  },
  {
    icono: "🎁",
    titulo: "Listo para regalar",
    texto: "presentado con mimo — perfecto para ti o para alguien que empieza etapa."
  }
] as const;

export default function RitualDelMesPage() {
  return (
    <div className="ritual-temporada-page">
      <article className="ritual-temporada" aria-labelledby="ritual-temporada-titulo">
        <header className="ritual-temporada__cabecera">
          <p className="ritual-temporada__kicker">✨ Ritual de temporada · Nochevieja</p>
          <h1 id="ritual-temporada-titulo" className="ritual-temporada__titulo">
            Ritual de Fin de Año
          </h1>
          <p className="ritual-temporada__lema">
            Cierra el año que se va y abre caminos al que llega.
          </p>
        </header>

        <figure className="ritual-temporada__figura">
          <img
            src="/tienda/kits/renovacion/ritual-fin-ano.jpg"
            alt="Kit del Ritual de Fin de Año: vela blanca, llave simbólica, lentejas y arroz presentados para regalo"
            className="ritual-temporada__imagen"
            loading="eager"
          />
        </figure>

        <p className="ritual-temporada__descripcion">
          La noche del 31 de diciembre es un momento especial para soltar lo que se queda atrás
          y dar la bienvenida a lo nuevo. Este ritual de cierre y apertura de ciclo reúne todo lo
          necesario para hacerlo de forma sencilla y con significado: no necesitas nada más que
          tu intención.
        </p>

        <h2 className="ritual-temporada__subtitulo">Qué incluye</h2>
        <ul className="ritual-temporada__lista">
          {INCLUYE.map((item) => (
            <li key={item.titulo} className="ritual-temporada__item">
              <span className="ritual-temporada__item-icono" aria-hidden="true">{item.icono}</span>
              <span>
                <strong>{item.titulo}</strong> — {item.texto}
              </span>
            </li>
          ))}
        </ul>

        <div className="ritual-temporada__compra">
          <p className="ritual-temporada__precio">
            14,50&nbsp;€ <span className="ritual-temporada__precio-nota">· unidades limitadas</span>
          </p>
          <a
            href={WHATSAPP_RITUAL}
            target="_blank"
            rel="noopener noreferrer"
            className="ritual-temporada__boton-whatsapp"
          >
            Reservar por WhatsApp
          </a>
          <p className="ritual-temporada__nota">
            Pídelo con tiempo para tenerlo en casa antes de Nochevieja.
            Te atiendo personalmente por WhatsApp y resolvemos cualquier duda.
          </p>
        </div>
      </article>
    </div>
  );
}
