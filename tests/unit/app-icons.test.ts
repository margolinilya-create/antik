import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

const root = path.resolve(__dirname, "../..");
const file = (p: string) => readFileSync(path.join(root, p));

/** Ширина, высота и тип цвета PNG из заголовка IHDR (тип 2 — RGB без альфы, 6 — RGBA). */
function png(buf: Buffer) {
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] };
}

describe("иконки сайта — файлы по конвенции Next (app/), из scripts/generate-icons.mjs", () => {
  it("исходник один — app/icon.svg (в public/ копии нет)", () => {
    expect(existsSync(path.join(root, "app/icon.svg"))).toBe(true);
    expect(existsSync(path.join(root, "public/icon.svg"))).toBe(false);
  });

  it("app/favicon.ico — ICO с размерами 16, 32 и 48 (PNG RGBA внутри: другие сборка Next не читает)", () => {
    const ico = file("app/favicon.ico");
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // тип: иконка
    const count = ico.readUInt16LE(4);
    const sizes: number[] = [];
    for (let i = 0; i < count; i++) {
      const entry = 6 + i * 16;
      const size = ico[entry] || 256;
      const length = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const image = png(ico.subarray(offset, offset + length));
      expect([image.width, image.height]).toEqual([size, size]);
      expect(image.colorType).toBe(6);
      sizes.push(size);
    }
    expect(sizes).toEqual([16, 32, 48]);
  });

  it("app/icon.png — 512×512 (растр для Яндекса и logo в разметке)", () => {
    const { width, height } = png(file("app/icon.png"));
    expect([width, height]).toEqual([512, 512]);
  });

  it("app/apple-icon.png — 180×180 без прозрачности (iOS не берёт SVG)", () => {
    const { width, height, colorType } = png(file("app/apple-icon.png"));
    expect([width, height]).toEqual([180, 180]);
    expect(colorType).toBe(2);
  });

  it("манифест — PNG 192 и 512, файлы на месте", () => {
    const icons = manifest().icons ?? [];
    const pngs = icons.filter((i) => i.type === "image/png");
    expect(pngs.map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
    for (const i of pngs) {
      const local = i.src === "/icon.png" ? "app/icon.png" : path.join("public", i.src);
      const { width } = png(file(local));
      expect(`${width}x${width}`).toBe(i.sizes);
    }
  });
});
