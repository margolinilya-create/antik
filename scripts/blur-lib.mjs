// Общие функции бэкфилла blur. Константы — те же, что в lib/images/blur.ts (сверяет тест).
export const BLUR_EDGE = 24;
export const MAX_BLUR_BYTES = 4096;
const BLUR_DATA_URL = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const LOCAL = new Set(["127.0.0.1", "localhost", "0.0.0.0", "[::1]"]);

/** Превью 24 px у render endpoint Supabase: resize=contain — без обрезки. */
export function blurRenderUrl(supabaseUrl, storagePath) {
  const base = supabaseUrl.replace(/\/$/, "");
  const path = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/render/image/public/item-images/${path}?width=${BLUR_EDGE}&height=${BLUR_EDGE}&resize=contain&quality=40`;
}

/** Байты ответа → data URL; не картинка или больше 4 КБ → null. */
export function toBlurDataUrl(bytes, contentType) {
  const type = String(contentType ?? "").split(";")[0].trim().toLowerCase();
  if (!/^image\/(webp|jpeg|png)$/.test(type)) return null;
  const url = `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  return url.length <= MAX_BLUR_BYTES && BLUR_DATA_URL.test(url) ? url : null;
}

export function parseArgs(argv) {
  const value = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
  const limit = Number(value("limit"));
  return {
    dryRun: argv.includes("--dry-run"),
    limit: Number.isInteger(limit) && limit > 0 ? limit : Infinity,
    confirmHost: value("confirm-host"),
  };
}

export function isLocalHost(url) {
  return LOCAL.has(new URL(url).hostname);
}
