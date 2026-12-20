# Despliegue en Railway con dominio propio

## Prueba local antes de desplegar

Para verificar que el backend sirve el frontend estático correctamente:

```bash
npm run build
npm run start:prod
```

El backend servirá el frontend desde `dist/` en `http://localhost:3001`. Verifica que funciona antes de desplegar.

## Preparación

1. Crea una cuenta en https://railway.app
2. Conecta tu cuenta de GitHub a Railway
3. Importa el repo de Maika desde GitHub

## Configuración del proyecto en Railway

### 1. Backend + Frontend en un mismo servicio

Railway puede servir tanto el frontend (Vite) como el backend (Express) desde un mismo servicio usando Nixpacks.

### 2. Variables de entorno

En Railway → Settings → Variables, añade:

| Variable | Valor | Descripción |
|---|---|---|
| `NODE_ENV` | `production` | Entorno de producción |
| `PORT` | `3001` | Puerto del backend |
| `MAIKA_SERVE_DIST` | `1` | Importante: activa que el backend sirva el frontend estático |
| `MAIKA_USER_DATA` | `/data` | Obligatorio con volumen: redirige `backend/data` al volumen persistente |
| `MAIKA_TIENDA_IMAGENES_DIR` | `/data/tienda-imagenes` | Imágenes de producto persistentes (las que suba el admin no se pierden) |
| `FRONTEND_URL` | `https://maikarutasdelalma.com` | URL del frontend |
| `SMTP_HOST` | `smtp.gmail.com` | Servidor SMTP |
| `SMTP_PORT` | `587` | Puerto SMTP |
| `SMTP_USER` | `m.gonzalezcaso@gmail.com` | Usuario SMTP |
| `SMTP_PASS` | (generar en myaccount.google.com → Contraseñas de aplicación; NUNCA escribirla aquí) | App password de Gmail |
| `JWT_SECRET` | (generar uno nuevo) | Secreto para JWT (mínimo 32 caracteres) |
| `OPENAI_API_KEY` | (si tienes una) | Clave de OpenAI (opcional) |
| `DEEPSEEK_API_KEY` | (si tienes una) | Clave de DeepSeek (opcional) |

### 3. Volumen persistente (OBLIGATORIO)

Los datos vivos (pedidos, usuarios, productos editados desde el admin, imágenes subidas) son
archivos JSON e imágenes en disco: sin volumen se pierden en cada redespliegue.

1. Railway → tu servicio → **Settings → Volumes → New Volume**
2. Mount path: `/data` (tamaño mínimo, 1 GB sobra)
3. Las variables `MAIKA_USER_DATA` y `MAIKA_TIENDA_IMAGENES_DIR` de arriba apuntan ahí

En el primer arranque el backend siembra automáticamente el volumen con el catálogo del repo
(productos, categorías e imágenes de `public/tienda`); después los datos del volumen mandan y
nunca se sobrescriben.

### 4. Generar JWT_SECRET

```bash
openssl rand -base64 32
```

## Configuración del dominio

### 1. Añadir dominio en Railway

- Ve a Railway → Settings → Domains
- Añade `maikarutasdelalma.com`
- Railway te dará los registros DNS que debes configurar

### 2. Configurar DNS en tu proveedor de dominios

Si compraste el dominio en otro proveedor (Namecheap, GoDaddy, etc.), añade estos registros:

| Tipo | Nombre | Valor |
|---|---|---|
| CNAME | `@` | `<subdomain>.railway.app` (el que Railway te dé) |
| CNAME | `www` | `<subdomain>.railway.app` |

### 3. Certificado SSL

Railway genera automáticamente el certificado SSL para tu dominio. No necesitas configurar nada extra.

## Verificación

1. Espera unos minutos a que Railway despliegue
2. Visita `https://maikarutasdelalma.com`
3. Verifica que:
   - El frontend carga correctamente
   - La API responde en `/health`
   - El envío de emails funciona (prueba forgot-password)

## Coste

- Railway Starter: $5/mes (1 servicio, 512MB RAM)
- Soporta dominios personalizados gratis
- SSL incluido

## Alternativa: Render

Si prefieres Render en lugar de Railway, los pasos son similares:

1. Cuenta en https://render.com
2. Importar repo desde GitHub
3. Configurar variables de entorno
4. Añadir dominio en Settings → Domains
5. Configurar DNS (Render te dará los registros)
