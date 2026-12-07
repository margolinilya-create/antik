import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: "owner@reliqua.test", role: "owner", full_name: null };
  return {
    adminPageGuard: async () => admin,
    getAdminUser: async () => admin,
    getAdminGate: async () => ({ kind: "admin", admin }),
    adminRequestPath: async () => "/admin",
    loginHref: (n: string) => `/login?next=${n}`,
  };
});
vi.mock("@/components/admin/AdminNav", () => ({ AdminNav: () => null }));
vi.mock("@/app/(admin)/admin/actions", () => ({ signOut: async () => {} }));
// next/link помечаем, чтобы отличить клиентский переход от обычной ссылки.
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) =>
    createElement("a", { href: p.href, "data-next-link": "" }, p.children as never),
}));
vi.mock("@/components/admin/GateRetry", () => ({ GateRetry: () => null }));
vi.mock("@/components/admin/AnalyticsGuard", () => ({
  AnalyticsGuard: () => createElement("i", { "data-guard": "" }),
}));

async function render() {
  const { default: AdminLayout } = await import("@/app/(admin)/admin/layout");
  const el = await AdminLayout({ children: createElement("p", null, "Заявки") });
  return renderToStaticMarkup(el);
}

describe("layout админки — без записи Вебвизором", () => {
  it("страж счётчиков на месте", async () => {
    expect(await render()).toContain("data-guard");
  });

  it("корневой контейнер скрыт от Вебвизора (ym-hide-content)", async () => {
    const html = await render();
    expect(html).toMatch(/^<div class="[^"]*\bym-hide-content\b/);
  });

  it("«← На сайт» — обычная ссылка: витрина открывается новым документом", async () => {
    const html = await render();
    const link = html.match(/<a[^>]*>← На сайт<\/a>/)?.[0];
    expect(link).toBeDefined();
    expect(link).toContain('href="/"');
    expect(link).not.toContain("data-next-link");
  });
});

describe("layout входа", () => {
  it("страж счётчиков на месте", async () => {
    const { default: AuthLayout } = await import("@/app/(auth)/layout");
    const html = renderToStaticMarkup(AuthLayout({ children: createElement("p", null, "Вход") }));
    expect(html).toContain("data-guard");
    expect(html).toContain("Вход");
  });
});
