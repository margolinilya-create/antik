import { BLUR_EDGE, isBlurDataUrl } from "@/lib/images/blur";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_EDGE = 2560;
export const WEBP_QUALITY = 0.85;
const BLUR_QUALITY = 0.4;

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

export interface Raster {
  width: number;
  height: number;
}

/** Декодер и кодировщик. В браузере — createImageBitmap + canvas, в тестах — подделка. */
export interface ImageCodec<R extends Raster = Raster> {
  decode(file: Blob): Promise<R>;
  encode(src: R, width: number, height: number, type: string, quality: number): Promise<Blob>;
  dataUrl(src: R, width: number, height: number, type: string, quality: number): Promise<string>;
  release?(src: R): void;
}

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  blurDataUrl: string | null;
}

/** Вписать в квадрат max×max: только уменьшение, без кропа (CLAUDE.md §2.3). */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const k = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

export function uploadProblem(file: { size: number; type: string }): string | null {
  if (!file.type.startsWith("image/")) return "Это не изображение — выберите фото.";
  if (file.size > MAX_UPLOAD_BYTES) return "Файл больше 25 МБ — уменьшите его перед загрузкой.";
  return null;
}

export function extensionFor(type: string): "webp" | "jpg" | "png" {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  return "webp";
}

/**
 * Фото для Storage: не больше MAX_EDGE по длинной стороне, WebP 0.85 (или JPEG,
 * если браузер не кодирует WebP), плюс размытое превью. Перекодируем всегда, даже
 * без уменьшения: canvas не переносит EXIF, и геометка съёмки не попадает в публичный bucket.
 */
export async function prepareImage<R extends Raster>(file: File, codec: ImageCodec<R>): Promise<PreparedImage> {
  const problem = uploadProblem(file);
  if (problem) throw new UploadError(problem);
  let src: R;
  try {
    src = await codec.decode(file);
  } catch {
    throw new UploadError("Браузер не смог прочитать файл. Сохраните фото как JPEG или PNG и загрузите снова.");
  }
  try {
    const { width, height } = fitWithin(src.width, src.height, MAX_EDGE);
    let blob = await codec.encode(src, width, height, "image/webp", WEBP_QUALITY);
    if (blob.type !== "image/webp") blob = await codec.encode(src, width, height, "image/jpeg", WEBP_QUALITY);
    const b = fitWithin(src.width, src.height, BLUR_EDGE);
    let blurDataUrl: string | null = null;
    try {
      const d = await codec.dataUrl(src, b.width, b.height, "image/webp", BLUR_QUALITY);
      blurDataUrl = isBlurDataUrl(d) ? d : null;
    } catch {
      blurDataUrl = null;
    }
    return { blob, width, height, blurDataUrl };
  } finally {
    codec.release?.(src);
  }
}
