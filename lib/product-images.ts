import path from "path";
import { privateDir } from "@/lib/private-storage";

/** Estensione salvata su disco per ogni formato accettato nel pannello admin. */
export const PRODUCT_IMAGE_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const SAFE_FILE_NAME = /^[0-9]+-[a-z0-9]+\.(jpg|png|webp|gif)$/;
const IMAGE_URL = /^\/uploads\/products\/([0-9]+)\/([^/]+)$/;

/**
 * Le foto stanno sul volume persistente insieme ai file degli ordini: in public/
 * andrebbero perse a ogni pubblicazione. Torna null se un segmento non è sicuro.
 */
export function productImagePath(productId: number, fileName: string): string | null {
  if (!Number.isInteger(productId) || productId <= 0) return null;
  if (!SAFE_FILE_NAME.test(fileName)) return null;
  return privateDir("products", String(productId), fileName);
}

/** URL pubblico, servito da app/uploads/products/[productId]/[file]/route.ts. */
export function productImageUrl(productId: number, fileName: string): string {
  return `/uploads/products/${productId}/${fileName}`;
}

/** File su disco di una foto caricata, o null per le foto del catalogo in public/products. */
export function productImagePathFromUrl(url: string): string | null {
  const match = IMAGE_URL.exec(url);
  return match ? productImagePath(Number(match[1]), match[2]) : null;
}

export function productImageMime(fileName: string): string {
  const ext = path.extname(fileName);
  return (
    Object.keys(PRODUCT_IMAGE_EXT).find((mime) => PRODUCT_IMAGE_EXT[mime] === ext) ??
    "application/octet-stream"
  );
}
