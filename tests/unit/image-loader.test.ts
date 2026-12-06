import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/images/loader";
import { STORAGE_MAX_WIDTH, storageRenderUrl } from "@/lib/images/storage-url";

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

describe("imageLoader", () => {
  it("фото предмета — прямо из Storage", () => {
    expect(imageLoader({ src: OBJ, width: 750 })).toBe(
      `${RENDER}?width=750&quality=75&resize=contain`,
    );
  });

  it("файл из public/ — через встроенный /_next/image", () => {
    expect(imageLoader({ src: "/hero-gallery.jpg", width: 1920, quality: 75 })).toBe(
      "/_next/image?url=%2Fhero-gallery.jpg&w=1920&q=75",
    );
  });

  it.each([
    "/placeholder.svg",
    "//cdn.example.com/a.jpg",
    "https://example.com/a.jpg",
    "data:image/png;base64,AAAA",
  ])("прочее — без изменений: %s", (src) => {
    expect(imageLoader({ src, width: 640 })).toBe(src);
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
