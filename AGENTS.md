# MAIKA · Rutas del Alma

App React + TypeScript (Vite) con backend Express en `backend/`, persistencia JSON,
y targets PWA / Android (Capacitor) / Electron.

## Dominio

- Dominio definitivo: **https://maikarutasdelalma.com** (ya configurado en
  `sitemap.xml`, `robots.txt`, `index.html` — og/twitter/canonical/JSON-LD — y
  `FRONTEND_URL` de `.env`).
- Página de enlaces para el QR de las tarjetas: **`/enlaces`**. Sus botones se
  editan en el panel admin (`enlaces.json` en `backend/data/`); endpoints
  `GET /enlaces-config` y `PUT /admin/enlaces`.

## Sistema QR para tarjetas físicas

- **URL permanente del QR**: `https://maikarutasdelalma.com` (raíz del dominio)
- **Destino**: `/enlaces` (página de enlaces del frontend)
- **Cómo configurar cuando el dominio esté activo**:
  1. Configurar DNS para `maikarutasdelalma.com`
  2. Configurar hosting (Railway, Render, VPS, etc.)
  3. El frontend sirviendo en el dominio debe tener la ruta `/enlaces` funcionando
  4. Generar el QR apuntando a `https://maikarutasdelalma.com` y guardarlo como `maika_qr.png`

## Despliegue en producción

Ver `DEPLOY_RAILWAY.md` para instrucciones completas de despliegue en Railway con dominio propio `maikarutasdelalma.com`.

## Verificación habitual

- `npm run typecheck` (tsc -b --noEmit), `npm run lint`, `npm run build`.
- Dev: `npm run dev:full` (front :5173 + backend :3001).
