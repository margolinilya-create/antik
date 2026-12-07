import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  authError: null as Record<string, unknown> | null,
  role: null as string | null,
  profileError: null as Record<string, unknown> | null,
  path: null as string | null,
}));
const logError = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() =>
  vi.fn((to: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { to });
  }),
);
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("next/navigation", () => ({ redirect, notFound }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(state.path ? { "x-admin-path": state.path } : {}),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user }, error: state.authError }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: state.role ? { role: state.role, full_name: null } : null,
            error: state.profileError,
          }),
        }),
      }),
    }),
  }),
}));
vi.mock("@/components/admin/AdminNav", () => ({ AdminNav: () => null }));
vi.mock("@/app/(admin)/admin/actions", () => ({ signOut: async () => {} }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));
vi.mock("@/components/admin/AnalyticsGuard", () => ({ AnalyticsGuard: () => createElement("i", { "data-guard": "" }) }));
vi.mock("@/components/admin/GateRetry", () => ({
  GateRetry: () => createElement("button", { type: "button" }, "Повторить"),
}));

import { getAdminGate, requireAdmin } from "@/lib/supabase/auth";

const authErr = (name: string, status: number | undefined) => ({ __isAuthError: true, name, status, message: "x" });

beforeEach(() => {
  state.user = { id: "u1", email: "owner@reliqua.test" };
  state.authError = null;
  state.role = "owner";
  state.profileError = null;
  state.path = null;
  logError.mockClear();
  redirect.mockClear();
  notFound.mockClear();
});

describe("getAdminGate (C-15, W1-D2): «нет роли» отличается от «БД недоступна»", () => {
  it("владелец — admin", async () => {
    expect(await getAdminGate()).toMatchObject({ kind: "admin", admin: { role: "owner" } });
  });
  it("нет сессии — signed-out", async () => {
    state.user = null;
    state.authError = authErr("AuthSessionMissingError", 400);
    expect(await getAdminGate()).toEqual({ kind: "signed-out" });
  });
  it("вошёл без роли админа — forbidden с почтой", async () => {
    state.role = "viewer";
    expect(await getAdminGate()).toEqual({ kind: "forbidden", email: "owner@reliqua.test" });
  });
  it("строки профиля нет — forbidden", async () => {
    state.role = null;
    expect((await getAdminGate()).kind).toBe("forbidden");
  });
  it("сбой чтения профиля — error, не forbidden; журнал", async () => {
    state.role = null;
    state.profileError = { code: "PGRST301", message: "down" };
    expect(await getAdminGate()).toEqual({ kind: "error" });
    expect(logError).toHaveBeenCalledWith("getAdminUser failed", { scope: "getAdminUser", code: "PGRST301" });
  });
  it.each([
    ["сеть", authErr("AuthRetryableFetchError", 0)],
    ["Auth 503", authErr("AuthRetryableFetchError", 503)],
  ])("Auth недоступен (%s) — error", async (_n, err) => {
    state.user = null;
    state.authError = err;
    expect(await getAdminGate()).toEqual({ kind: "error" });
  });
});

describe("requireAdmin: адрес возврата и отказ без редиректа", () => {
  it("без сессии — на вход с запрошенной страницей в next", async () => {
    state.user = null;
    state.path = "/admin/inquiries";
    await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fadmin%2Finquiries");
  });
  it("чужой адрес в заголовке не попадает в next", async () => {
    state.user = null;
    state.path = "//evil.example";
    await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fadmin");
  });
  it("без роли — не редирект на вход (иначе вход по кругу), а 404 страницы", async () => {
    state.role = "viewer";
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(redirect).not.toHaveBeenCalled();
  });
});

async function renderLayout() {
  const { default: AdminLayout } = await import("@/app/(admin)/admin/layout");
  return renderToStaticMarkup(await AdminLayout({ children: createElement("p", null, "СЕКРЕТ") }));
}

describe("layout админки", () => {
  it("без роли: понятное сообщение, «Выйти» с адресом возврата, без данных и меню", async () => {
    state.role = "viewer";
    state.path = "/admin/inquiries";
    const html = await renderLayout();
    expect(html).toContain("У этой учётной записи нет доступа к админке");
    expect(html).toContain("owner@reliqua.test");
    expect(html).toMatch(/<button[^>]*>Выйти<\/button>/);
    expect(html).toContain('name="next" value="/admin/inquiries"');
    expect(html).not.toContain("СЕКРЕТ");
    expect(html).toContain("data-guard");
    expect(html).toContain("ym-hide-content");
  });
  it("БД недоступна: экран «Не удалось загрузить данные», а не вход", async () => {
    state.profileError = { code: "PGRST301", message: "down" };
    state.role = null;
    const html = await renderLayout();
    expect(html).toContain("Не удалось загрузить данные");
    expect(html).not.toContain("СЕКРЕТ");
    expect(redirect).not.toHaveBeenCalled();
  });
  it("телефон: «Выйти» и «← На сайт» есть в верхней панели (C-06)", async () => {
    const html = await renderLayout();
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    expect(header).toMatch(/<a[^>]*href="\/"[^>]*>← На сайт<\/a>/);
    expect(header).toMatch(/<button[^>]*>Выйти<\/button>/);
  });
  it("роль по-русски (C-17)", async () => {
    const html = await renderLayout();
    expect(html).toContain("Владелец");
    expect(html).not.toContain("Роль: owner");
  });
  it("свой title и noindex (C-19)", async () => {
    const { metadata } = await import("@/app/(admin)/admin/layout");
    expect(metadata).toMatchObject({
      title: { template: "%s — админка RELIQUA", default: "Админка RELIQUA" },
      robots: { index: false, follow: false },
    });
  });
});
