import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const logError = vi.fn();
vi.mock("@/lib/logger", () => ({ logError: (...args: unknown[]) => logError(...args) }));

const BASE = "https://storage.example.test";
const FOLDER = "6c63a1f0-0000-4000-8000-00000000b42f";
const FILE = "3b98aa00-0000-4000-8000-000000004720.jpg";
const PATH = `items/${FOLDER}/${FILE}`;
const SEGMENTS = ["w640", "items", FOLDER, FILE];
const UPSTREAM = `${BASE}/storage/v1/render/image/public/item-images/${PATH}?width=640&quality=75&resize=contain`;
const HEIC_SEGMENTS = ["w640", "items", FOLDER, "photo.heic", "preview.webp"];
const HEIC_URL = `http://site.test/media/${HEIC_SEGMENTS.join("/")}`;
// Белый пиксель WebP.
const WEBP = Buffer.from("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vz0AAA=", "base64");

const fetchMock = vi.fn();

async function load(storageUrl = `${BASE}/`) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", storageUrl ? "http://127.0.0.1:54321" : "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", storageUrl);
  return (await import("@/lib/images/media-proxy")).serveMedia;
}

function req(url = `http://site.test/media/w640/${PATH}`, headers: Record<string, string> = {}) {
  return new Request(url, { headers });
}

function upstream(body: BodyInit | null, init: ResponseInit = {}) {
  return new Response(body, { status: 200, headers: { "content-type": "image/webp" }, ...init });
}

const headersOf = (res: Response) => Object.fromEntries(res.headers.entries());

beforeEach(() => {
  fetchMock.mockReset();
  logError.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("serveMedia: запрос в Storage", () => {
  it.each(["*/*", "image/heic", "image/avif,image/webp,*/*"])("HEIC → публичный render WebP для Accept %s", async (accept) => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream(WEBP));
    const res = await serveMedia(req(HEIC_URL, { accept, authorization: "Bearer x", cookie: "secret" }), HEIC_SEGMENTS);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(UPSTREAM.replace(FILE, "photo.heic"));
    expect(Object.fromEntries(new Headers(init.headers))).toEqual({ accept: "image/webp" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(Buffer.from(await res.arrayBuffer())).toEqual(WEBP);
  });

  it.each(["image/heic", "image/webp", "image/jpeg"])("оригинал HEIC под MIME %s не выдаётся и не кешируется", async (type) => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream("\0\0\0\x18ftypheic\0\0\0\0heicmif1", { headers: { "content-type": type } }));
    const res = await serveMedia(req(HEIC_URL), HEIC_SEGMENTS);
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.body).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("адрес — render endpoint своего Storage из проверенных частей; только Accept", async () => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream(new Uint8Array([1, 2, 3])));
    await serveMedia(
      req(undefined, { accept: "image/avif,image/webp,*/*", cookie: "sb=secret", authorization: "Bearer x" }),
      SEGMENTS,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(UPSTREAM);
    expect(init.cache).toBe("no-store");
    expect(init.redirect).toBe("error");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const sent = new Headers(init.headers);
    expect([...sent.keys()]).toEqual(["accept"]);
    expect(sent.get("accept")).toBe("image/avif,image/webp,*/*");
  });

  it("слишком длинный Accept не пересылается; без Accept заголовков нет", async () => {
    const serveMedia = await load();
    fetchMock.mockImplementation(async () => upstream(new Uint8Array([1])));
    await serveMedia(req(undefined, { accept: `image/webp,${"x".repeat(250)}` }), SEGMENTS);
    await serveMedia(req(), SEGMENTS);
    for (const [, init] of fetchMock.mock.calls) expect([...new Headers(init.headers).keys()]).toEqual([]);
  });
});

describe("serveMedia: ответы", () => {
  it("200: картинка и ровно свои заголовки, без X-Robots-Tag", async () => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream(new Uint8Array([1, 2, 3, 4, 5]), { headers: { "content-type": "image/WebP; charset=binary", "x-robots-tag": "none", "set-cookie": "a=b" } }));
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(200);
    expect(headersOf(res)).toEqual({
      "content-type": "image/webp",
      "content-length": "5",
      "cache-control": "public, max-age=31536000, immutable",
      "vercel-cdn-cache-control": "public, max-age=86400, stale-while-revalidate=604800",
      vary: "Accept",
    });
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    expect(logError).not.toHaveBeenCalled();
  });

  it.each(["image/jpeg", "image/png", "image/webp", "image/avif"])("разрешённый тип %s", async (type) => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream(new Uint8Array([1]), { headers: { "content-type": type } }));
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(type);
  });

  it.each([400, 404])("Storage %s → 404 с коротким кешем, без лога", async (status) => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(new Response('{"error":"not_found"}', { status, headers: { "content-type": "application/json" } }));
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(404);
    expect(headersOf(res)).toEqual({
      "cache-control": "public, max-age=60",
      "vercel-cdn-cache-control": "public, max-age=300",
      vary: "Accept",
    });
    expect(logError).not.toHaveBeenCalled();
  });

  const bad: [string, () => Response | Promise<never>, number | null][] = [
    ["Storage 500", () => new Response("x", { status: 500 }), 500],
    ["Storage 403", () => new Response("x", { status: 403 }), 403],
    ["редирект", () => new Response(null, { status: 302, headers: { location: "https://evil.test/" } }), 302],
    ["SVG", () => upstream("<svg/>", { headers: { "content-type": "image/svg+xml" } }), 200],
    ["HTML", () => upstream("<html>", { headers: { "content-type": "text/html" } }), 200],
    ["без типа", () => new Response(new Uint8Array([1]), { status: 200 }), 200],
    ["пустое тело", () => upstream(new Uint8Array(0)), 200],
    ["больше 4 МиБ", () => upstream(new Uint8Array(4 * 1024 * 1024 + 1)), 200],
    ["сетевая ошибка", () => Promise.reject(new TypeError("fetch failed")), null],
    ["таймаут", () => Promise.reject(new DOMException("The operation was aborted due to timeout", "TimeoutError")), null],
    ["прерван", () => Promise.reject(new DOMException("This operation was aborted", "AbortError")), null],
  ];

  it.each(bad)("%s → 502 no-store и один лог со scope, status, path", async (_name, make, status) => {
    const serveMedia = await load();
    fetchMock.mockImplementation(make);
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBeNull();
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "media", status, path: PATH });
  });

  it("ровно 4 МиБ — ещё можно", async () => {
    const serveMedia = await load();
    fetchMock.mockResolvedValue(upstream(new Uint8Array(4 * 1024 * 1024)));
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-length")).toBe(String(4 * 1024 * 1024));
  });
});

describe("serveMedia: без запроса в Storage", () => {
  it.each([
    [["w641", "items", FOLDER, FILE]],
    [["w640", "items", FOLDER, "photo.heic"]],
    [["w640", "private", FOLDER, "photo.heic", "preview.webp"]],
    [["w640", "secrets", "a", "b.jpg"]],
    [["w640", "items", "a", "b.svg"]],
    [["w640", "items", "a"]],
    [["w640", "items", "..", "b.jpg"]],
  ])("неверные сегменты %j → 400 no-store", async (segments) => {
    const serveMedia = await load();
    const res = await serveMedia(req(), segments);
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
    expect((await res.text()).length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("query-строка → 308 на тот же путь без неё", async () => {
    const serveMedia = await load();
    const res = await serveMedia(req(`http://site.test/media/w640/${PATH}?x=1&width=9999`), SEGMENTS);
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe(`/media/w640/${PATH}`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("query-строка проверяется раньше сегментов", async () => {
    const serveMedia = await load();
    const res = await serveMedia(req("http://site.test/media/w641/items/a/b.svg?x=1"), ["w641", "items", "a", "b.svg"]);
    expect(res.status).toBe(308);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("сайт без Storage → 404 no-store", async () => {
    const serveMedia = await load("");
    const res = await serveMedia(req(), SEGMENTS);
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
