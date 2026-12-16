import { describe, expect, it } from "vitest";
import { imageConfigDefault } from "next/dist/shared/lib/image-config";
import {
  MEDIA_QUALITY,
  MEDIA_WIDTHS,
  isMediaStoragePath,
  mediaPath,
  mediaWidth,
  parseMediaSegments,
} from "@/lib/images/media";
import { STORAGE_MAX_WIDTH } from "@/lib/images/storage-url";

const ITEM = "items/6c63a1f0-0000-4000-8000-00000000b42f/3b98aa00-0000-4000-8000-000000004720.jpg";

describe("MEDIA_WIDTHS", () => {
  it("ширины next/image по умолчанию, всё выше предела Storage заменено пределом", () => {
    const next = [...imageConfigDefault.imageSizes, ...imageConfigDefault.deviceSizes].map((w) =>
      Math.min(w, STORAGE_MAX_WIDTH),
    );
    const expected = [...new Set(next)].sort((a, b) => a - b);
    expect([...MEDIA_WIDTHS]).toEqual(expected);
    expect([...MEDIA_WIDTHS]).toEqual([32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 2500]);
  });

  it("качество фиксировано", () => {
    expect(MEDIA_QUALITY).toBe(75);
  });
});

describe("mediaWidth", () => {
  it.each([
    [640, 640],
    [641, 750],
    [700, 750],
    [33, 48],
    [2049, 2500],
    [3840, 2500],
    [10_000, 2500],
    [32, 32],
    [1, 32],
    [0, 32],
    [-5, 32],
    [Number.NaN, 32],
    [Number.POSITIVE_INFINITY, 32],
  ])("%s → %s", (input, expected) => {
    expect(mediaWidth(input)).toBe(expected);
  });
});

describe("isMediaStoragePath", () => {
  it.each([
    ITEM,
    "items/6c63a1f0-0000-4000-8000-00000000b42f/3B98AA00-0000-4000-8000-000000004720.JPG",
    "items/6c63a1f0-0000-4000-8000-00000000b42f/3b98aa00-0000-4000-8000-000000004720.webp",
    "journal/1f0a/cover.jpeg",
    "marks/6c63a1f0-0000-4000-8000-00000000b42f/commons-1.webp",
    "items/x/a.png",
    "items/x/a.avif",
    "items/x/a.heic",
    "items/x/a.HEIC",
  ])("принимает %s", (p) => {
    expect(isMediaStoragePath(p)).toBe(true);
  });

  it.each([
    ["другая верхняя папка", "secrets/a/b.jpg"],
    ["два сегмента", "items/a.jpg"],
    ["четыре сегмента", "items/a/b/c.jpg"],
    ["марка с лишней вложенностью", "reference/marks/a/b.jpg"],
    ["пустой сегмент", "items//a.jpg"],
    ["пустая папка в конце", "items/a/"],
    ["..", "items/../a.jpg"],
    [".. в папке", "items/a..b/c.jpg"],
    [".. как файл", "items/a/.."],
    [".. внутри файла", "items/a/x..jpg"],
    ["обратный слэш", "items/a\\b/c.jpg"],
    ["%2F", "items/a%2Fb/c.jpg"],
    ["пробел", "items/a b/c.jpg"],
    ["ведущий слэш", "/items/a/b.jpg"],
    ["svg", "items/a/b.svg"],
    ["gif", "items/a/b.gif"],
    ["HEIC вне предметов", "marks/a/b.heic"],
    ["HEIC вне предметов", "journal/a/b.heic"],
    ["без расширения", "items/a/b"],
    ["имя из 101 символа", `items/a/${"x".repeat(97)}.jpg`],
    ["папка из 65 символов", `items/${"a".repeat(65)}/b.jpg`],
    ["пустая строка", ""],
  ])("отклоняет: %s", (_name, p) => {
    expect(isMediaStoragePath(p)).toBe(false);
  });

  it("имя файла из 100 символов — можно", () => {
    expect(isMediaStoragePath(`items/a/${"x".repeat(96)}.jpg`)).toBe(true);
  });
});

describe("mediaPath", () => {
  it("путь со снапом ширины", () => {
    expect(mediaPath(ITEM, 640)).toBe(`/media/w640/${ITEM}`);
    expect(mediaPath(ITEM, 700)).toBe(`/media/w750/${ITEM}`);
    expect(mediaPath(ITEM, 3840)).toBe(`/media/w2500/${ITEM}`);
  });

  it("HEIC получает отдельный адрес WebP без коллизий с уже загруженными фото", () => {
    for (const storagePath of ["items/x/a.HEIC", "items/x/a.heic.webp", "items/x/a.webp"]) {
      const path = mediaPath(storagePath, 700);
      const suffix = storagePath.endsWith(".HEIC") ? "/preview.webp" : "";
      expect(path).toBe(`/media/w750/${storagePath}${suffix}`);
      expect(parseMediaSegments(path!.split("/").slice(2))).toEqual({ width: 750, storagePath });
    }
  });

  it("не путь медиа — null", () => {
    expect(mediaPath("items/a/b.svg", 640)).toBeNull();
    expect(mediaPath("../etc/passwd", 640)).toBeNull();
  });
});

describe("parseMediaSegments", () => {
  const [top, folder, file] = ITEM.split("/");

  it("w640 + путь → ширина и путь", () => {
    expect(parseMediaSegments(["w640", top, folder, file])).toEqual({ width: 640, storagePath: ITEM });
    expect(parseMediaSegments(["w2500", top, folder, file])).toEqual({ width: 2500, storagePath: ITEM });
  });

  it.each([
    ["без w", ["640", top, folder, file]],
    ["ведущий ноль", ["w0640", top, folder, file]],
    ["ширина не из списка", ["w641", top, folder, file]],
    ["больше предела", ["w3840", top, folder, file]],
    ["пустая ширина", ["w", top, folder, file]],
    ["отрицательная", ["w-1", top, folder, file]],
    ["заглавная W", ["W640", top, folder, file]],
    ["три сегмента", ["w640", top, file]],
    ["пять сегментов", ["w640", top, folder, "x", file]],
    ["HEIC без производной", ["w640", top, folder, "a.heic"]],
    ["HEIC под другим именем", ["w640", top, folder, "a.heic", "other.webp"]],
    ["HEIC с обходом папки", ["w640", top, "..", "a.heic", "preview.webp"]],
    ["HEIC в другом разделе", ["w640", "journal", folder, "a.heic", "preview.webp"]],
    ["лишний суффикс для JPEG", ["w640", top, folder, file, "preview.webp"]],
    ["не путь медиа", ["w640", "items", "a", "b.svg"]],
    ["пусто", []],
  ])("%s → null", (_name, segments) => {
    expect(parseMediaSegments(segments)).toBeNull();
  });
});
