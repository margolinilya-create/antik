import "server-only";
import { env } from "@/lib/env";
import { logError } from "@/lib/logger";
import { isHeicSource, MEDIA_QUALITY, parseMediaSegments } from "./media";
import { IMAGE_BUCKET } from "./storage-url";

/** Сколько ждём трансформацию от Storage. */
export const MEDIA_UPSTREAM_TIMEOUT_MS = 10_000;
/** Больше — не фото после трансформации, а сбой: не отдаём и не кешируем. */
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_ACCEPT = 256;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/** Путь фото неизменен (uuid, upsert: false): браузеру — год, CDN — сутки (удалённое фото уходит). */
const OK_HEADERS = {
  "Cache-Control": "public, max-age=31536000, immutable",
  "Vercel-CDN-Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
  Vary: "Accept",
} as const;

const NOT_FOUND_HEADERS = {
  "Cache-Control": "public, max-age=60",
  "Vercel-CDN-Cache-Control": "public, max-age=300",
  Vary: "Accept",
} as const;

const NO_STORE = { "Cache-Control": "no-store" } as const;

function badGateway(error: unknown, status: number | null, path: string): Response {
  logError(error, { scope: "media", status, path });
  return new Response(null, { status: 502, headers: NO_STORE });
}

/** Не кешируем HEIC, даже если Storage ошибочно объявил исходные байты WebP. */
function hasWebpHeader(body: ArrayBuffer): boolean {
  const bytes = Buffer.from(body);
  return (
    bytes.length >= 20 &&
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.readUInt32LE(4) === bytes.length - 8 &&
    ["WEBPVP8 ", "WEBPVP8L", "WEBPVP8X"].includes(bytes.toString("latin1", 8, 16))
  );
}

/**
 * /media/w<ширина>/<путь> → трансформация из своего Storage (resize=contain — без обрезки, §2.3)
 * с заголовками сайта. Адрес в Storage собирается только из проверенных частей; из запроса
 * пересылается лишь Accept. Для HEIC запрашиваем строго WebP даже у роботов без Accept.
 */
export async function serveMedia(request: Request, segments: readonly string[]): Promise<Response> {
  const url = new URL(request.url);
  // Ключ кеша CDN включает query: мусорные параметры не должны плодить записи и запросы в Storage.
  if (url.search) return new Response(null, { status: 308, headers: { Location: url.pathname } });

  const parsed = parseMediaSegments(segments);
  if (!parsed) {
    return new Response("Bad media path", {
      status: 400,
      headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  if (!env.supabaseStorageUrl) return new Response(null, { status: 404, headers: NO_STORE });

  const { width, storagePath } = parsed;
  const base = env.supabaseStorageUrl.replace(/\/$/, "");
  const query = new URLSearchParams({ width: String(width), quality: String(MEDIA_QUALITY), resize: "contain" });
  const upstreamUrl = `${base}/storage/v1/render/image/public/${IMAGE_BUCKET}/${storagePath}?${query}`;

  const headers = new Headers();
  const heic = isHeicSource(storagePath);
  const accept = heic ? "image/webp" : request.headers.get("accept");
  if (accept && accept.length <= MAX_ACCEPT) headers.set("Accept", accept);

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(MEDIA_UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    return badGateway(error, null, storagePath);
  }

  const { status } = upstream;
  if (status === 400 || status === 404) {
    await upstream.body?.cancel();
    return new Response(null, { status: 404, headers: NOT_FOUND_HEADERS });
  }
  if (status !== 200) {
    await upstream.body?.cancel();
    return badGateway(new Error(`media: Storage ответил ${status}`), status, storagePath);
  }
  const type = (upstream.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!IMAGE_TYPES.has(type) || (heic && type !== "image/webp")) {
    await upstream.body?.cancel();
    return badGateway(new Error("media: неожиданный формат изображения из Storage"), status, storagePath);
  }

  let body: ArrayBuffer;
  try {
    // Тело целиком до ответа: оборванный поток не станет закешированной половиной картинки.
    body = await upstream.arrayBuffer();
  } catch (error) {
    return badGateway(error, status, storagePath);
  }
  if (body.byteLength < 1 || body.byteLength > MAX_BYTES) {
    return badGateway(new Error(`media: размер ответа Storage ${body.byteLength} байт`), status, storagePath);
  }
  if (heic && !hasWebpHeader(body)) {
    return badGateway(new Error("media: неверный заголовок WebP"), status, storagePath);
  }

  return new Response(body, {
    status: 200,
    headers: { "Content-Type": type, "Content-Length": String(body.byteLength), ...OK_HEADERS },
  });
}
