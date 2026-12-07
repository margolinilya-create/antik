"use client";

import type { ImageLoaderProps } from "next/image";
import { env } from "@/lib/env";
import { isMediaStoragePath, mediaPath } from "./media";
import { IMAGE_BUCKET, storagePathFromUrl, storageRenderUrl } from "./storage-url";

/** Встроенный оптимизатор принимает только качества из images.qualities (по умолчанию [75]). */
const NEXT_IMAGE_QUALITY = 75;

function storageOrigin(): string | null {
  try {
    return env.supabaseStorageUrl ? new URL(env.supabaseStorageUrl).origin : null;
  } catch {
    return null;
  }
}

/** Фото своего Storage (bucket item-images, путь фото) → /media/w…/… на домене сайта; иначе null. */
function ownMediaPath(src: string, width: number): string | null {
  const origin = storageOrigin();
  if (!origin) return null;
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  const path = storagePathFromUrl(src, IMAGE_BUCKET);
  return path && isMediaStoragePath(path) ? mediaPath(path, width) : null;
}

/**
 * Загрузчик next/image для всего сайта (images.loaderFile в next.config.ts).
 * - Фото из своего Supabase Storage → /media/w<ширина>/<путь> на домене сайта: route handler
 *   app/media/[...path] берёт трансформацию из Storage и отдаёт со своими заголовками (§8).
 * - Прочие адреса Storage (чужой хост, другой bucket, необычный путь) → render endpoint напрямую.
 * - Файлы из public/ (герой, обложки журнала) → встроенный /_next/image.
 * - SVG, blob:, data: и чужие адреса — как есть.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  const media = ownMediaPath(src, width);
  if (media) return media;
  const storage = storageRenderUrl(src, width, quality ?? 75);
  if (storage) return storage;
  if (!src.startsWith("/") || src.startsWith("//") || src.toLowerCase().endsWith(".svg")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${NEXT_IMAGE_QUALITY}`;
}
