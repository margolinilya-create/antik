import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_MAX_WIDTH, storagePathFromUrl, storageRenderUrl } from "@/lib/images/storage-url";

const OBJ = "https://abc.supabase.co/storage/v1/object/public/item-images/items/a/1.jpg";
const RENDER = "https://abc.supabase.co/storage/v1/render/image/public/item-images/items/a/1.jpg";

describe("storageRenderUrl", () => {
  it("адрес объекта → трансформация нужной ширины без обрезки", () => {
    expect(storageRenderUrl(OBJ, 640)).toBe(`${RENDER}?width=640&quality=75&resize=contain`);
  });

  it("у адреса трансформации меняется только ширина", () => {
    expect(storageRenderUrl(`${RENDER}?width=700&quality=75&resize=contain`, 1080)).toBe(
      `${RENDER}?width=1080&quality=75&resize=contain`,
    );
  });

  it("ширина не больше предела Supabase", () => {
    expect(storageRenderUrl(OBJ, 3840)).toBe(
      `${RENDER}?width=${STORAGE_MAX_WIDTH}&quality=75&resize=contain`,
    );
  });

  it("локальный стек Supabase", () => {
    expect(
      storageRenderUrl("http://127.0.0.1:54321/storage/v1/object/public/item-images/x.jpg", 828),
    ).toBe(
      "http://127.0.0.1:54321/storage/v1/render/image/public/item-images/x.jpg?width=828&quality=75&resize=contain",
    );
  });

  it.each([
    "/hero-gallery.jpg",
    "/placeholder.svg",
    "https://example.com/a.jpg",
    "javascript:alert(1)",
    "blob:https://example.com/1",
    "https://abc.supabase.co/storage/v1/object/public/",
  ])("не фото из Storage — null: %s", (src) => {
    expect(storageRenderUrl(src, 640)).toBeNull();
  });
});

const OWN = "https://abc.supabase.co";
const FILE = "items/6c63a1f0-0000-4000-8000-00000000b42f/3b98aa00-0000-4000-8000-000000004720.jpg";

async function loaderWithStorage(storageUrl: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", storageUrl);
  return (await import("@/lib/images/loader")).default;
}

describe("imageLoader", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("фото своего Storage (адрес объекта) — с домена сайта, /media", async () => {
    const loader = await loaderWithStorage(OWN);
    expect(loader({ src: `${OWN}/storage/v1/object/public/item-images/${FILE}`, width: 640 })).toBe(
      `/media/w640/${FILE}`,
    );
  });

  it("HEIC своего Storage на витрине — тот же WebP, что в карте сайта и Product", async () => {
    const loader = await loaderWithStorage(OWN);
    const path = FILE.replace(".jpg", ".heic");
    for (const endpoint of ["object", "render/image"]) {
      const src = `${OWN}/storage/v1/${endpoint}/public/item-images/${path}`;
      expect(loader({ src, width: 1200 })).toBe(`/media/w1200/${path}/preview.webp`);
    }
  });

  it("адрес трансформации своего Storage — тоже /media, параметры отброшены", async () => {
    const loader = await loaderWithStorage(`${OWN}/`);
    expect(
      loader({
        src: `${OWN}/storage/v1/render/image/public/item-images/${FILE}?width=300&quality=75&resize=contain`,
        width: 1080,
      }),
    ).toBe(`/media/w1080/${FILE}`);
  });

  it("ширина подтягивается к разрешённой; больше предела — w2500", async () => {
    const loader = await loaderWithStorage(OWN);
    const src = `${OWN}/storage/v1/object/public/item-images/${FILE}`;
    expect(loader({ src, width: 700 })).toBe(`/media/w750/${FILE}`);
    expect(loader({ src, width: 3840 })).toBe(`/media/w2500/${FILE}`);
    expect(loader({ src, width: 16, quality: 90 })).toBe(`/media/w32/${FILE}`);
  });

  it("локальный стек: Storage по адресу Supabase", async () => {
    const loader = await loaderWithStorage("");
    expect(
      loader({ src: `http://127.0.0.1:54321/storage/v1/object/public/item-images/${FILE}`, width: 828 }),
    ).toBe(`/media/w828/${FILE}`);
  });

  it.each([
    ["чужой хост Storage", `https://other.supabase.co/storage/v1/object/public/item-images/${FILE}`],
    ["другой bucket", `${OWN}/storage/v1/object/public/other-bucket/${FILE}`],
    ["необычный путь", `${OWN}/storage/v1/object/public/item-images/items/a/b/c.jpg`],
  ])("%s — прямой адрес трансформации, как раньше", async (_name, src) => {
    const loader = await loaderWithStorage(OWN);
    expect(loader({ src, width: 750 })).toBe(storageRenderUrl(src, 750, 75));
    expect(loader({ src, width: 750 })).toContain("/storage/v1/render/image/public/");
  });

  it("фото предмета без своего Storage — прямо из Storage", async () => {
    const loader = await loaderWithStorage("");
    vi.unstubAllEnvs();
    expect(loader({ src: OBJ, width: 750 })).toBe(`${RENDER}?width=750&quality=75&resize=contain`);
  });

  it("файл из public/ — через встроенный /_next/image", async () => {
    const loader = await loaderWithStorage(OWN);
    const parseUrl = vi.fn();
    vi.stubGlobal("URL", parseUrl);
    expect(loader({ src: "/hero-gallery.jpg", width: 1920, quality: 75 })).toBe(
      "/_next/image?url=%2Fhero-gallery.jpg&w=1920&q=75",
    );
    expect(parseUrl).not.toHaveBeenCalled();
  });

  it.each([
    "/placeholder.svg",
    "//cdn.example.com/a.jpg",
    "https://example.com/a.jpg",
    "data:image/png;base64,AAAA",
    "blob:https://example.com/1",
  ])("прочее — без изменений: %s", async (src) => {
    const loader = await loaderWithStorage(OWN);
    expect(loader({ src, width: 640 })).toBe(src);
  });
});

describe("storagePathFromUrl", () => {
  it.each([
    [`${OWN}/storage/v1/object/public/item-images/${FILE}`, FILE],
    [`${OWN}/storage/v1/render/image/public/item-images/${FILE}?width=1`, FILE],
    ["http://127.0.0.1:54321/storage/v1/object/public/item-images/items/a/%D1%84.jpg", "items/a/ф.jpg"],
  ])("%s → путь", (src, path) => {
    expect(storagePathFromUrl(src, "item-images")).toBe(path);
  });

  it.each([
    `${OWN}/storage/v1/object/public/other/${FILE}`,
    `${OWN}/storage/v1/object/public/item-images/`,
    `${OWN}/storage/v1/object/sign/item-images/${FILE}`,
    "/hero-gallery.jpg",
    "javascript:alert(1)",
    `ftp://abc/storage/v1/object/public/item-images/${FILE}`,
    "https://abc.supabase.co/storage/v1/object/public/item-images/items/a/%E0%A4%A.jpg",
  ])("не адрес bucket — null: %s", (src) => {
    expect(storagePathFromUrl(src, "item-images")).toBeNull();
  });
});

describe("next.config images", () => {
  it("загрузчик подключён; Storage через /_next/image не пускаем", async () => {
    const { default: config } = await import("@/next.config");
    expect(config.images?.loaderFile).toBe("./lib/images/loader.ts");
    expect(config.images?.loader ?? "default").toBe("default");
    expect(config.images?.remotePatterns ?? []).toEqual([]);
    expect(config.images?.formats).toEqual(["image/avif", "image/webp"]);
  });
});
