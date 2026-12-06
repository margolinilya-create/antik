import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import { hasBackslash, stripBackslashes } from "@/lib/backslash-path";

vi.mock("@/lib/redirects", () => ({ REDIRECTABLE: /^$/, findRedirect: vi.fn() }));

describe("stripBackslashes", () => {
  it.each([
    ["/catalog%5C", "/catalog"],
    ["/catalog%5C%5C%5C", "/catalog"],
    ["/journal%5c", "/journal"],
    ["/catalog\\", "/catalog"],
    ["/catalog/%5C", "/catalog"],
    ["/item/a%5Cb", "/item/ab"],
    ["/%5C", "/"],
    ["/%5C/evil.example", "/evil.example"],
    ["/%5C%5Cevil.example", "/evil.example"],
  ])("%s → %s", (input, expected) => {
    expect(stripBackslashes(input)).toBe(expected);
  });
});

describe("hasBackslash", () => {
  it("ловит сырой \\ и %5C в любом регистре", () => {
    expect(hasBackslash("/catalog%5C")).toBe(true);
    expect(hasBackslash("/catalog%5c")).toBe(true);
    expect(hasBackslash("/catalog\\")).toBe(true);
  });
  it("обычные адреса не трогает", () => {
    expect(hasBackslash("/catalog")).toBe(false);
    expect(hasBackslash("/item/vaza-%D0%B8")).toBe(false);
  });
});

describe("proxy: обратный слэш", () => {
  it("308 на адрес без слэшей, query сохраняется — до любых других проверок", async () => {
    const { proxy } = await import("@/proxy");
    const res = await proxy(new NextRequest("https://reliqua.ru/catalog%5C%5C%5C?utm_source=e2e"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://reliqua.ru/catalog?utm_source=e2e");
  });

  it("matcher ловит такие адреса и только их", async () => {
    const { config } = await import("@/proxy");
    // У next/dist/compiled/path-to-regexp нет типов — берём через require.
    const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as {
      pathToRegexp: (path: string) => RegExp;
    };
    const matches = (path: string) => config.matcher.some((m) => pathToRegexp(m).test(path));
    for (const bad of ["/catalog%5C", "/catalog%5C%5C%5C", "/journal%5c", "/catalog\\"]) {
      expect(matches(bad), bad).toBe(true);
    }
    for (const ok of ["/catalog", "/", "/cart", "/search"]) expect(matches(ok), ok).toBe(false);
  });
});
