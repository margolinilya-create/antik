import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Прокси с «настроенным» Supabase: карта редиректов подменяется, белый список и сборка адреса — настоящие.
vi.mock("@/lib/env", () => ({
  env: { supabaseUrl: "http://127.0.0.1:54321", supabaseAnonKey: "anon" },
  isSupabaseConfigured: true,
}));
const findRedirect = vi.hoisted(() => vi.fn<(path: string) => Promise<string | null>>());
vi.mock("@/lib/redirects", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/redirects")>()),
  findRedirect,
}));

import { proxy } from "@/proxy";

describe("proxy: 308 со старого slug — только на свой сайт (QA D-02)", () => {
  it("цель из карты — 308 на свой origin, query сохраняется", async () => {
    findRedirect.mockResolvedValueOnce("/item/new");
    const res = await proxy(new NextRequest("https://reliqua.ru/item/old?utm_source=share"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://reliqua.ru/item/new?utm_source=share");
  });

  it.each([
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\\/evil.example",
    "//evil.example",
    "https://evil.example",
    "/%5Cevil.example",
  ])("цель %j — без редиректа, страница отвечает как обычно", async (target) => {
    findRedirect.mockResolvedValueOnce(target);
    const res = await proxy(new NextRequest("https://reliqua.ru/item/qa-d-r1?utm=1"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.status).toBe(200);
  });
});
