import { env } from "@/lib/env";
import { mediaPath } from "@/lib/images/media";
import { IMAGE_BUCKET } from "@/lib/images/storage-url";

/**
 * Public URL for an image stored in the `item-images` bucket.
 * Uses Supabase's image transformation endpoint when width is given.
 * Returns a local placeholder when Supabase isn't configured (build/dev).
 * Это нейтральный `src` для next/image: загрузчик (lib/images/loader.ts) превращает фото
 * своего Storage в /media/w…/… на домене сайта.
 */
export function imageUrl(
  storagePath: string | null | undefined,
  opts?: { width?: number; quality?: number },
): string {
  if (!storagePath) return "/placeholder.svg";
  if (!env.supabaseStorageUrl) return "/placeholder.svg";
  const base = env.supabaseStorageUrl.replace(/\/$/, "");
  if (opts?.width) {
    const q = new URLSearchParams({
      width: String(opts.width),
      quality: String(opts.quality ?? 75),
      resize: "contain",
    });
    return `${base}/storage/v1/render/image/public/${IMAGE_BUCKET}/${storagePath}?${q}`;
  }
  return `${base}/storage/v1/object/public/${IMAGE_BUCKET}/${storagePath}`;
}

/**
 * Абсолютный адрес фото на домене сайта (/media/w…/…) — для JSON-LD и sitemap: Storage
 * отвечает `X-Robots-Tag: none`, а свой домен индексируется. null — нет пути, путь не фото
 * из bucket или Storage не настроен.
 */
export function publicImageUrl(storagePath: string | null | undefined, width = 1200): string | null {
  if (!storagePath || !env.supabaseStorageUrl) return null;
  const path = mediaPath(storagePath, width);
  return path ? `${env.siteUrl.replace(/\/$/, "")}${path}` : null;
}
