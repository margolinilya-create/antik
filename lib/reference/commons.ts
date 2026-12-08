import "server-only";
import { COMMONS_LICENSES } from "@/lib/reference/vocab";

// Импорт фото марки с Wikimedia Commons по ссылке (админка марки, CLAUDE.md §10).
// Сервер сайта сам читает страницу файла через API Commons (автор, лицензия, размеры) и скачивает
// снимок — только с upload.wikimedia.org, чтобы ссылка из формы не стала запросом на чужой адрес.

export type CommonsLicense = (typeof COMMONS_LICENSES)[number];

/** Длинная сторона, до которой берём превью Commons. */
export const COMMONS_MAX_WIDTH = 1920;
const MAX_BYTES = 25 * 1024 * 1024;
const TIMEOUT_MS = 20_000;
const USER_AGENT = "ReliquaReferenceBot/1.0 (https://reliqua.ru)";
const API = "https://commons.wikimedia.org/w/api.php";
const UPLOAD = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//;
const COMMONS_PAGE = /^https:\/\/commons\.wikimedia\.org\//;
const DIRECT_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const E_FAIL = "Commons не ответил — попробуйте позже";
const E_ODD = "Commons вернул неожиданный ответ — попробуйте позже";

function decodeSafe(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

function fileName(raw: string): string | null {
  const decoded = decodeSafe(raw);
  if (decoded == null) return null;
  const name = decoded.replace(/_/g, " ").trim();
  if (!name || name.length > 240 || /[/#<>[\]|{}]/.test(name)) return null;
  return `File:${name}`;
}

const FILE_PREFIX = /^(?:File|Файл|Image):(.+)$/i;

/** «File:Имя» из ссылки на страницу файла, адреса upload.wikimedia.org или имени файла; иначе null. */
export function commonsFileTitle(input: string): string | null {
  const s = input.trim();
  const named = FILE_PREFIX.exec(s);
  if (named) return fileName(named[1]);
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.hostname === "commons.wikimedia.org" || url.hostname === "commons.m.wikimedia.org") {
    const fromPath = /^\/wiki\/([^/]+)$/.exec(url.pathname);
    const pathTitle = fromPath ? decodeSafe(fromPath[1]) : null;
    const title = pathTitle ?? url.searchParams.get("title") ?? "";
    const m = FILE_PREFIX.exec(title);
    return m ? fileName(encodeURIComponent(m[1])) : null;
  }
  if (url.hostname === "upload.wikimedia.org") {
    const thumb = /^\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\/[^/]+$/.exec(url.pathname);
    if (thumb) return fileName(thumb[1]);
    const orig = /^\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)$/.exec(url.pathname);
    return orig ? fileName(orig[1]) : null;
  }
  return null;
}

/** Короткое название лицензии с Commons → значение из списка справочника; несвободная — null. */
export function commonsLicense(shortName: string): CommonsLicense | null {
  const s = shortName.trim().toLowerCase().replace(/-/g, " ").replace(/\s+/g, " ");
  if (!s) return null;
  if (s === "pd" || s.startsWith("public domain") || s.startsWith("pd ")) return "Public domain";
  if (/^cc0\b/.test(s)) return "CC0 1.0";
  const m = /^cc by( sa)? (\d\.\d)\b/.exec(s);
  if (!m) return null;
  const name = `CC BY${m[1] ? "-SA" : ""} ${m[2]}`;
  return (COMMONS_LICENSES as readonly string[]).includes(name) ? (name as CommonsLicense) : null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Текст из HTML-поля Commons (автор): без тегов и сущностей, пробелы схлопнуты. */
export function plainText(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
      }
      return ENTITIES[e.toLowerCase()] ?? all;
    })
    .replace(/\s+/g, " ")
    .trim();
}

export interface CommonsFile {
  downloadUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  author: string;
  license: CommonsLicense;
  licenseUrl: string | null;
}

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

interface ImageInfo {
  url?: string;
  descriptionurl?: string;
  width?: number;
  height?: number;
  mime?: string;
  thumburl?: string;
  thumbwidth?: number;
  thumbheight?: number;
  extmetadata?: Record<string, { value?: string } | undefined>;
}

function get(url: string, fetchImpl: typeof fetch): Promise<Response> {
  return fetchImpl(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

/** Сведения о файле: что скачивать (оригинал или превью ≤ 1920), автор, лицензия, страница файла. */
export async function fetchCommonsFile(title: string, fetchImpl: typeof fetch = fetch): Promise<Result<{ file: CommonsFile }>> {
  const q = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: String(COMMONS_MAX_WIDTH),
    titles: title,
  });
  let body: { query?: { pages?: { missing?: boolean; imageinfo?: ImageInfo[] }[] } };
  try {
    const res = await get(`${API}?${q}`, fetchImpl);
    if (!res.ok) return { ok: false, error: E_FAIL };
    body = await res.json();
  } catch {
    return { ok: false, error: E_FAIL };
  }
  const page = body.query?.pages?.[0];
  if (!page) return { ok: false, error: E_ODD };
  if (page.missing) return { ok: false, error: "Файл на Commons не найден — проверьте ссылку" };
  const ii = page.imageinfo?.[0];
  if (!ii) return { ok: false, error: E_ODD };

  const meta = ii.extmetadata ?? {};
  const shortName = plainText(meta.LicenseShortName?.value);
  const license = commonsLicense(shortName);
  if (!license) {
    return { ok: false, error: `Лицензия файла «${shortName || "не указана"}» не подходит: нужны PD, CC0, CC BY или CC BY-SA` };
  }
  const author = plainText(meta.Artist?.value).slice(0, 300);
  if (!author) return { ok: false, error: "На странице файла не указан автор — загрузите фото вручную с подписью" };
  const licenseUrlRaw = plainText(meta.LicenseUrl?.value);
  const licenseUrl = /^https?:\/\/\S+$/.test(licenseUrlRaw) ? licenseUrlRaw : null;

  const original = DIRECT_MIME.has(ii.mime ?? "") && (ii.width ?? Infinity) <= COMMONS_MAX_WIDTH;
  const downloadUrl = original ? ii.url : ii.thumburl;
  const width = original ? ii.width : ii.thumbwidth;
  const height = original ? ii.height : ii.thumbheight;
  if (
    !downloadUrl ||
    !UPLOAD.test(downloadUrl) ||
    !ii.descriptionurl ||
    !COMMONS_PAGE.test(ii.descriptionurl) ||
    !Number.isInteger(width) ||
    !Number.isInteger(height)
  ) {
    return { ok: false, error: E_ODD };
  }
  return {
    ok: true,
    file: { downloadUrl, pageUrl: ii.descriptionurl, width: width!, height: height!, author, license, licenseUrl },
  };
}

const TOO_BIG = "Файл больше 25 МБ — загрузите фото вручную";

/** Скачивание снимка с upload.wikimedia.org: только JPEG, PNG, WebP и не больше 25 МБ. */
export async function downloadCommonsImage(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Result<{ bytes: Uint8Array; contentType: string; ext: string }>> {
  if (!UPLOAD.test(url)) return { ok: false, error: E_ODD };
  try {
    const res = await get(url, fetchImpl);
    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    let error: string | null = null;
    if (!res.ok) error = "Не удалось скачать файл с Commons — попробуйте позже";
    else if (!EXT[contentType]) error = "Commons отдал не JPEG, PNG или WebP — загрузите фото вручную";
    else if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) error = TOO_BIG;
    if (error) {
      await res.body?.cancel();
      return { ok: false, error };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) return { ok: false, error: TOO_BIG };
    return { ok: true, bytes, contentType, ext: EXT[contentType] };
  } catch {
    return { ok: false, error: "Не удалось скачать файл с Commons — попробуйте позже" };
  }
}
