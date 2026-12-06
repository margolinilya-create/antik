import { describe, it, expect } from "vitest";
import { safeNextPath } from "@/lib/utils";

describe("safeNextPath", () => {
  it("пропускает внутренние пути", () => {
    expect(safeNextPath("/admin/items?x=1")).toBe("/admin/items?x=1");
  });
  it("падает в /admin для пустого значения", () => {
    expect(safeNextPath(null)).toBe("/admin");
    expect(safeNextPath("")).toBe("/admin");
  });
  it("отбрасывает внешние и протокол-относительные адреса", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "evil.com", "javascript:alert(1)"]) {
      expect(safeNextPath(bad)).toBe("/admin");
    }
  });
});
