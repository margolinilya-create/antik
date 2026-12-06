import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-next-path";

describe("safeNextPath", () => {
  it("пропускает внутренний путь с query и hash", () => {
    expect(safeNextPath("/admin/items?x=1")).toBe("/admin/items?x=1");
    expect(safeNextPath("/admin/items#top")).toBe("/admin/items#top");
  });

  it("пустое значение → /admin", () => {
    expect(safeNextPath(null)).toBe("/admin");
    expect(safeNextPath(undefined)).toBe("/admin");
    expect(safeNextPath("")).toBe("/admin");
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "evil.com",
    "javascript:alert(1)",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "\t//evil.com",
    "/.//evil.com",
    "/\\/evil.com",
  ])("уводит чужой адрес %j на /admin", (bad) => {
    expect(safeNextPath(bad)).toBe("/admin");
  });

  it("результат всегда путь этого сайта", () => {
    for (const v of ["/%09/evil.com", "/a/../b", "/admin/../../x"]) {
      const out = safeNextPath(v);
      expect(out.startsWith("/")).toBe(true);
      expect(out.startsWith("//")).toBe(false);
    }
  });
});
