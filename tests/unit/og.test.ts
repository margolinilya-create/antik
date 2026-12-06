import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ogStatusLine } from "@/lib/seo/og";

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
