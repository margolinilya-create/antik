"use client";

import type { ImageLoaderProps } from "next/image";
import { storageRenderUrl } from "./storage-url";

/** Встроенный оптимизатор принимает только качества из images.qualities (по умолчанию [75]). */
const NEXT_IMAGE_QUALITY = 75;

/**
 * Загрузчик next/image для всего сайта (images.loaderFile в next.config.ts).
 * - Фото из Supabase Storage → его render endpoint: браузер берёт картинку прямо
 *   из Storage, без второй трансформации на Vercel.
 * - Файлы из public/ (герой, обложки журнала) → встроенный /_next/image.
 * - SVG, blob:, data: и чужие адреса — как есть.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  const storage = storageRenderUrl(src, width, quality ?? 75);
  if (storage) return storage;
  if (!src.startsWith("/") || src.startsWith("//") || src.toLowerCase().endsWith(".svg")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${NEXT_IMAGE_QUALITY}`;
}
