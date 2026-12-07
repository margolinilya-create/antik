import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ogCoverSrc, ogStatusLine } from "@/lib/seo/og";

describe("ogStatusLine", () => {
  it.each([
    ["in_stock", "В наличии"],
    ["reserved", "В резерве"],
    ["sold", "Продано"],
    ["draft", null],
    ["archived", null],
    [null, null],
  ] as const)("%s → %s", (status, expected) => {
    expect(ogStatusLine(status)).toBe(expected);
  });
});

describe("ogCoverSrc", () => {
  // next/og (16.4) отказывается грузить картинки с локальных и внутренних адресов (защита
  // от SSRF) и роняет весь ответ — такую обложку не передаём, карточка рисуется без фото.
  it.each([
    "https://abc.supabase.co/storage/v1/render/image/public/item-images/a.jpg?width=700",
    "http://cdn.example.com/a.jpg",
  ])("публичный адрес %s — как есть", (url) => {
    expect(ogCoverSrc(url)).toBe(url);
  });
  it.each([
    "http://127.0.0.1:54321/storage/v1/render/image/public/item-images/a.jpg",
    "http://localhost:54321/a.jpg",
    "http://kong.local/a.jpg",
    "http://10.0.0.5/a.jpg",
    "http://172.20.0.3/a.jpg",
    "http://192.168.1.10/a.jpg",
    "http://169.254.169.254/latest",
    "http://[::1]:54321/a.jpg",
    "/placeholder.svg",
    "ftp://example.com/a.jpg",
    null,
  ])("%s — без обложки", (url) => {
    expect(ogCoverSrc(url)).toBeNull();
  });
});

describe("OG-картинка предмета", () => {
  const src = readFileSync(path.resolve(__dirname, "../../app/(storefront)/item/[slug]/opengraph-image.tsx"), "utf8");
  it("без цены: все цены «по запросу» (§2.4, миграция 0020)", () => {
    expect(src).not.toContain("formatPrice");
    expect(src).not.toMatch(/\.price\b/);
  });
  it("фото не обрезается (§2.3)", () => {
    expect(src).not.toContain('objectFit: "cover"');
    expect(src).toContain('objectFit: "contain"');
  });
});
