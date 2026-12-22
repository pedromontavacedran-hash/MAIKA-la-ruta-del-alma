/**
 * Redimensiona/comprime una imagen antes de guardarla como data URL (se envía tal cual al backend,
 * embebida en el JSON de producto/categoría). Las fotos de móvil sin tocar pesan varios MB y se ven
 * "inmensas" en cualquier sitio sin recorte fijo; esto las deja en un tamaño manejable y consistente.
 *
 * Decodifica con createImageBitmap (vía moderna, más tolerante) y cae a <img> si no está disponible.
 * Los errores nombran la etapa exacta para poder diagnosticar fallos raros de GPU/navegador.
 */
export async function redimensionarImagenADataUrl(
  file: File,
  opciones: { ladoMax?: number; calidad?: number } = {}
): Promise<string> {
  const ladoMax = opciones.ladoMax ?? 1400;
  const calidad = opciones.calidad ?? 0.85;

  let anchoOriginal = 0;
  let altoOriginal = 0;
  let fuente: ImageBitmap | HTMLImageElement | null = null;
  let objetoUrl: string | null = null;

  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file);
      fuente = bmp;
      anchoOriginal = bmp.width;
      altoOriginal = bmp.height;
    } catch {
      /* cae a la vía clásica con <img> */
    }
  }

  if (!fuente) {
    objetoUrl = URL.createObjectURL(file);
    const dims = await new Promise<{ w: number; h: number; img: HTMLImageElement }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.width, h: img.height, img });
      img.onerror = () => reject(new Error("el navegador no pudo decodificar la imagen"));
      img.src = objetoUrl as string;
    }).catch((e) => {
      if (objetoUrl) URL.revokeObjectURL(objetoUrl);
      throw e;
    });
    fuente = dims.img;
    anchoOriginal = dims.w;
    altoOriginal = dims.h;
  }

  const escala = Math.min(1, ladoMax / Math.max(anchoOriginal, altoOriginal));
  const ancho = Math.max(1, Math.round(anchoOriginal * escala));
  const alto = Math.max(1, Math.round(altoOriginal * escala));

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (objetoUrl) URL.revokeObjectURL(objetoUrl);
    throw new Error("el canvas del navegador no está disponible (aceleración gráfica)");
  }
  try {
    ctx.drawImage(fuente, 0, 0, ancho, alto);
  } catch {
    if (objetoUrl) URL.revokeObjectURL(objetoUrl);
    throw new Error("no se pudo dibujar la imagen en el canvas");
  }
  if (fuente instanceof ImageBitmap) fuente.close();
  if (objetoUrl) URL.revokeObjectURL(objetoUrl);

  try {
    return canvas.toDataURL("image/jpeg", calidad);
  } catch {
    throw new Error("no se pudo comprimir la imagen a JPEG");
  }
}
