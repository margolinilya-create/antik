/**
 * Адреса фото на домене сайта: /media/w<ширина>/<путь в bucket>. Один модуль для загрузчика
 * next/image, route handler app/media/[...path] и абсолютных адресов (JSON-LD, sitemap).
 * Без next/* и env — чистые функции.
 */

/**
 * Разрешённые ширины: умолчания next/image (imageSizes ∪ deviceSizes), всё выше предела render
 * endpoint Supabase (STORAGE_MAX_WIDTH = 2500) заменено им. Тест сверяет список с Next.
 */
export const MEDIA_WIDTHS: readonly number[] = [
  32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 2500,
];

/** Качество перекодирования — одно на сервере, компоненты его не передают. */
export const MEDIA_QUALITY = 75;

const FOLDER = /^[A-Za-z0-9_-]{1,64}$/;
const FILE = /^[A-Za-z0-9._-]{1,100}$/;
const EXTENSION = /\.(jpe?g|png|webp|avif)$/i;
const WIDTH_SEGMENT = /^w[1-9][0-9]*$/;

/** Наименьшая разрешённая ширина ≥ запрошенной; 2500 для больших, 32 для ≤ 32 и не чисел. */
export function mediaWidth(width: number): number {
  if (!Number.isFinite(width)) return MEDIA_WIDTHS[0];
  return MEDIA_WIDTHS.find((w) => w >= width) ?? MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
}

/** Верхние папки bucket с фото: предметы, обложки журнала, фото марок справочника (/marki). */
const MEDIA_TOPS = new Set(["items", "journal", "marks"]);

/** items|journal|marks / папка / файл-картинка — и ничего больше (без .., %, слэшей, пробелов). */
export function isMediaStoragePath(path: string): boolean {
  const parts = path.split("/");
  if (parts.length !== 3) return false;
  const [top, folder, file] = parts;
  if (!MEDIA_TOPS.has(top)) return false;
  if (!FOLDER.test(folder)) return false;
  return FILE.test(file) && EXTENSION.test(file) && !file.includes("..");
}

/** /media/w<ширина>/<путь> или null, если путь не фото из bucket. */
export function mediaPath(storagePath: string, width: number): string | null {
  if (!isMediaStoragePath(storagePath)) return null;
  return `/media/w${mediaWidth(width)}/${storagePath}`;
}

/** Сегменты пути route handler → ширина (только точная из списка) и путь в bucket. */
export function parseMediaSegments(
  segments: readonly string[],
): { width: number; storagePath: string } | null {
  if (segments.length !== 4) return null;
  const [w, ...rest] = segments;
  if (!WIDTH_SEGMENT.test(w)) return null;
  const width = Number(w.slice(1));
  if (!MEDIA_WIDTHS.includes(width)) return null;
  const storagePath = rest.join("/");
  if (!isMediaStoragePath(storagePath)) return null;
  return { width, storagePath };
}
