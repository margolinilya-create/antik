/** Публичный bucket фото предметов и обложек журнала (0003, лимиты — 0024). Единственное определение. */
export const IMAGE_BUCKET = "item-images";

/** Ширина, больше которой render endpoint Supabase не отдаёт. */
export const STORAGE_MAX_WIDTH = 2500;

const OBJECT = "/storage/v1/object/public/";
const RENDER = "/storage/v1/render/image/public/";

/**
 * Фото из Supabase Storage → адрес трансформации нужной ширины. Уменьшает и
 * перекодирует сам Supabase; resize=contain — без обрезки (CLAUDE.md §2.3).
 * Для всего, что не Storage, — null.
 */
export function storageRenderUrl(src: string, width: number, quality = 75): string | null {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  let path: string;
  if (url.pathname.startsWith(OBJECT)) path = RENDER + url.pathname.slice(OBJECT.length);
  else if (url.pathname.startsWith(RENDER)) path = url.pathname;
  else return null;
  if (path.length === RENDER.length) return null;
  const w = Math.min(STORAGE_MAX_WIDTH, Math.max(1, Math.round(width)));
  url.pathname = path;
  url.search = new URLSearchParams({
    width: String(w),
    quality: String(quality),
    resize: "contain",
  }).toString();
  url.hash = "";
  return url.toString();
}

/**
 * Путь в bucket из адреса Storage (объект или трансформация, http(s)), раскодированный.
 * Для любого другого адреса, другого bucket или пустого пути — null.
 */
export function storagePathFromUrl(src: string, bucket: string): string | null {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  for (const prefix of [OBJECT, RENDER]) {
    const base = `${prefix}${bucket}/`;
    if (!url.pathname.startsWith(base)) continue;
    const raw = url.pathname.slice(base.length);
    if (!raw) return null;
    try {
      return decodeURIComponent(raw);
    } catch {
      return null;
    }
  }
  return null;
}
