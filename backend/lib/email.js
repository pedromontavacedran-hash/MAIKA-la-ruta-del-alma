import nodemailer from "nodemailer";
import { IS_PRODUCTION } from "./env.js";
import { esEmailVerificable } from "./validacion.js";

let smtpTransporter = null;

/**
 * Bajo `NODE_ENV=test` NUNCA se crea un transporte SMTP real: los tests pueden tener credenciales
 * reales en el entorno (.env, shell) y los flujos de registro/recuperación los disparan. Punto
 * único de bloqueo — cualquier envío pasa por `getSmtpTransporter`.
 */
function smtpBloqueadoEnTests() {
  return process.env.NODE_ENV === "test";
}

export function smtpConfigCompleta() {
  if (smtpBloqueadoEnTests()) return false;
  return Boolean(
    String(process.env.SMTP_HOST || "").trim() &&
    String(process.env.SMTP_USER || "").trim() &&
    String(process.env.SMTP_PASS || "").trim()
  );
}

export function getSmtpTransporter() {
  if (smtpBloqueadoEnTests()) return null;
  if (!smtpConfigCompleta()) return null;
  if (smtpTransporter) return smtpTransporter;
  const port = Number(process.env.SMTP_PORT || 587);
  const allowInvalidTls = String(process.env.SMTP_ALLOW_INVALID_TLS || "").trim() === "true";
  smtpTransporter = nodemailer.createTransport({
    host: String(process.env.SMTP_HOST || "").trim(),
    port: Number.isFinite(port) ? port : 587,
    secure: String(process.env.SMTP_SECURE || "").trim() === "true" || port === 465,
    auth: {
      user: String(process.env.SMTP_USER || "").trim(),
      // Sin espacios interiores: Google muestra la app password con espacios
      // decorativos ("xxxx xxxx xxxx") y pegarla tal cual rompe el login.
      pass: String(process.env.SMTP_PASS || "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "")
    },
    // Sin estos límites nodemailer puede colgar la petición minutos si la red
    // o el servidor SMTP no responden (registro/recuperación quedaban "sin
    // respuesta del servidor"): mejor fallar rápido y devolver emailEnviado:false.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    ...(allowInvalidTls ? { tls: { rejectUnauthorized: false } } : {})
  });
  return smtpTransporter;
}

/**
 * Resend (HTTPS API) — canal principal en producción: Railway bloquea SMTP saliente
 * en planes Free/Trial/Hobby, así que Gmail SMTP no es alcanzable desde allí.
 * Si `RESEND_API_KEY` está definida, todo el correo sale por Resend; si no, se cae
 * al transporte SMTP (desarrollo local con Gmail).
 */
export function resendConfigCompleta() {
  if (smtpBloqueadoEnTests()) return false;
  return Boolean(String(process.env.RESEND_API_KEY || "").trim());
}

function leerEmailFromResend() {
  return (
    String(process.env.EMAIL_FROM || "").trim() ||
    "MAIKA · Rutas del Alma <noreply@maikarutasdelalma.com>"
  );
}

async function enviarEmailResend({ to, subject, text, html }) {
  const apiKey = String(process.env.RESEND_API_KEY || "").trim();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from: leerEmailFromResend(), to: [to], subject, text, html }),
      signal: controller.signal
    });
    if (!resp.ok) {
      const detalle = await resp.text().catch(() => "");
       
      console.error(`[maika-backend] Resend respondió ${resp.status}: ${detalle.slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (err) {
     
    console.error("[maika-backend] Error llamando a Resend:", err?.message || err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Punto único de envío: Resend si hay API key, SMTP en caso contrario. */
export async function enviarEmail({ to, subject, text, html }) {
  if (resendConfigCompleta()) {
    return enviarEmailResend({ to, subject, text, html });
  }
  const transporter = getSmtpTransporter();
  if (!transporter) return false;
  const fromUser = String(process.env.SMTP_USER || "").trim();
  try {
    await transporter.sendMail({ from: `"MAIKA" <${fromUser}>`, to, subject, text, html });
    return true;
  } catch (err) {
     
    console.error("[maika-backend] Error enviando email por SMTP:", err?.message || err);
    return false;
  }
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Si `process.env.WHATSAPP_URL` es una URL http(s) válida, se usa en correos de ayuda. */
export function leerWhatsappUrlParaEmail() {
  const raw = String(process.env.WHATSAPP_URL || "").trim();
  if (!raw) return "";
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    return u.href;
  } catch {
    return "";
  }
}

export async function enviarEmailResetPassword(to, resetLink, { clickHref } = {}) {
  const toEmail = String(to || "").trim().toLowerCase();
  if (!esEmailVerificable(toEmail)) return false;
  const hrefEnEmail = String(clickHref || resetLink).trim() || resetLink;
  const safeLink = escapeHtml(hrefEnEmail);
  const waUrl = leerWhatsappUrlParaEmail();
  const waHtml = waUrl
    ? `<p style="font-size:13px;color:#555;">Si tienes cualquier problema con el enlace, escríbenos por <a href="${escapeHtml(waUrl)}" style="color:#bfa15a;">WhatsApp</a>.</p>`
    : "";
  const waText = waUrl
    ? ["", "Si tienes cualquier problema con el enlace, contáctanos por WhatsApp:", waUrl, ""].join("\n")
    : "";
  return enviarEmail({
    to: toEmail,
    subject: "Restablecer contraseña — MAIKA Rutas del Alma",
    text: [
      "MAIKA - Recuperación de contraseña",
      "",
      "Has solicitado restablecer tu contraseña.",
      "",
      `Abre este enlace: ${hrefEnEmail}`,
      "",
      "En desarrollo: al pulsar el enlace se abrirá Google Chrome. Si queda una pestaña en blanco del correo (p. ej. Brave), ciérrala con la X.",
      "",
      "Este enlace caduca en 15 minutos.",
      waText,
      "Si no fuiste tú, ignora este mensaje."
    ].join("\n"),
    html: `
      <h2>MAIKA - Recuperación de contraseña</h2>
      <p>Has solicitado restablecer tu contraseña.</p>
      <p>Este enlace caduca en 15 minutos.</p>
      <p><a href="${safeLink}" style="color:#bfa15a;">Recuperar contraseña — MAIKA Rutas del Alma</a></p>
      <p style="font-size:13px;color:#555;">En desarrollo, al pulsar el enlace se abrirá <strong>Google Chrome</strong> con la página de restablecimiento. Si el programa de correo deja una pestaña en blanco, ciérrala y continúa en Chrome.</p>
      ${waHtml}
      <p>Si no fuiste tú, ignora este mensaje.</p>
    `
  });
}

/** Código de verificación de cuenta en el registro (6 dígitos). El código solo viaja por email. */
export async function enviarEmailCodigoRegistro(to, codigo) {
  const toEmail = String(to || "").trim().toLowerCase();
  if (!esEmailVerificable(toEmail)) return false;
  const safeCodigo = escapeHtml(codigo);
  const waUrl = leerWhatsappUrlParaEmail();
  const waHtml = waUrl
    ? `<p style="font-size:13px;color:#555;">Si el código no te llega, escríbenos por <a href="${escapeHtml(waUrl)}" style="color:#bfa15a;">WhatsApp</a>.</p>`
    : "";
  return enviarEmail({
    to: toEmail,
    subject: "Código de verificación — MAIKA Rutas del Alma",
    text: [
      "MAIKA - Verificación de cuenta",
      "",
      "Tu código de verificación es:",
      "",
      String(codigo),
      "",
      "Caduca en 10 minutos. Si no solicitaste este código, ignora este mensaje.",
      ""
    ].join("\n"),
    html: `
      <h2>MAIKA - Verificación de cuenta</h2>
      <p>Tu código de verificación es:</p>
      <p style="font-size:30px;font-weight:bold;letter-spacing:5px;color:#bfa15a;">${safeCodigo}</p>
      <p>Caduca en 10 minutos.</p>
      ${waHtml}
      <p>Si no solicitaste este código, ignora este mensaje.</p>
    `
  });
}

/** Código de «acceso rápido» en checkout (6 dígitos). El código solo viaja por email. */
export async function enviarEmailCodigoAccesoRapido(to, codigo) {
  const toEmail = String(to || "").trim().toLowerCase();
  if (!esEmailVerificable(toEmail)) return false;
  const safeCodigo = escapeHtml(codigo);
  const waUrl = leerWhatsappUrlParaEmail();
  const waHtml = waUrl
    ? `<p style="font-size:13px;color:#555;">Si el código no te llega, escríbenos por <a href="${escapeHtml(waUrl)}" style="color:#bfa15a;">WhatsApp</a>.</p>`
    : "";
  return enviarEmail({
    to: toEmail,
    subject: "Código de acceso — MAIKA Rutas del Alma",
    text: [
      "MAIKA - Acceso a tu cuenta",
      "",
      "Tu código de acceso es:",
      "",
      String(codigo),
      "",
      "Caduca en 10 minutos. Si no solicitaste este código, ignora este mensaje.",
      ""
    ].join("\n"),
    html: `
      <h2>MAIKA - Acceso a tu cuenta</h2>
      <p>Tu código de acceso es:</p>
      <p style="font-size:30px;font-weight:bold;letter-spacing:5px;color:#bfa15a;">${safeCodigo}</p>
      <p>Caduca en 10 minutos.</p>
      ${waHtml}
      <p>Si no solicitaste este código, ignora este mensaje.</p>
    `
  });
}

export async function verificarSmtpAlArrancar() {
  if (process.env.NODE_ENV === "production" || smtpBloqueadoEnTests()) return;
  if (resendConfigCompleta()) {
     
    console.log("[maika-backend] Email configurado vía Resend (HTTPS).");
    return;
  }
  if (!smtpConfigCompleta()) {
     
    console.warn("[maika-backend] SMTP no configurado (SMTP_HOST/USER/PASS en .env). Los correos de recuperación no se enviarán.");
    return;
  }
  try {
    await getSmtpTransporter()?.verify();
     
    console.log("[maika-backend] SMTP verificado OK.");
  } catch (err) {
     
    console.error(
      "[maika-backend] SMTP configurado pero NO funciona (revisa contraseña de aplicación Gmail):",
      err?.message || err
    );
  }
}
