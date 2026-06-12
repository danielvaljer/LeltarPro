/**
 * Böngészős képtömörítés feltöltés előtt.
 * A telefon kamerájából érkező 3–8 MB-os fotót átméretezi és JPEG-be tömöríti,
 * így drámaian csökken a tárhely és a feltöltési idő (mobilneten is gyors).
 *
 * Csak kliens oldalon (böngészőben) hívható — canvas API-t használ.
 */

const MAX_EDGE = 1600; // a hosszabbik oldal max. ennyi px lesz
const JPEG_QUALITY = 0.8;

export async function compressImage(file: File): Promise<File> {
  // Ha nem kép, vagy már nagyon kicsi, hagyjuk békén.
  if (!file.type.startsWith("image/")) return file;

  const bitmap = await loadBitmap(file);
  const { width, height } = scaleToFit(bitmap.width, bitmap.height, MAX_EDGE);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file; // ha valamiért nincs canvas, az eredetit töltjük

  ctx.drawImage(bitmap, 0, 0, width, height);
  if ("close" in bitmap) bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
  );
  if (!blob) return file;

  // Ha a tömörített nagyobb lenne (pl. már optimalizált kis kép), maradjon az eredeti.
  if (blob.size >= file.size) return file;

  const newName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], newName, { type: "image/jpeg" });
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Néhány HEIC/ritka formátumnál elhasalhat — esünk vissza az <img>-re.
    }
  }
  return await new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function scaleToFit(w: number, h: number, maxEdge: number) {
  const longer = Math.max(w, h);
  if (longer <= maxEdge) return { width: w, height: h };
  const ratio = maxEdge / longer;
  return {
    width: Math.round(w * ratio),
    height: Math.round(h * ratio),
  };
}
