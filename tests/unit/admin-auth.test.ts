import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string; factors?: {
    id: string; factor_type: string; status: string; friendly_name?: string;
  }[] } | null,
  getClaims: vi.fn(),
  authError: null as Record<string, unknown> | null,
  role: null as string | null,
  profileError: null as Record<string, unknown> | null,
  profileCalls: [] as string[],
}));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: state.user }, error: state.authError }),
      getClaims: state.getClaims,
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => (
            state.profileCalls.push("maybeSingle"),
            {
              data: state.role ? { role: state.role, full_name: null } : null,
              error: state.profileError,
            }
          ),
          single: async () => {
            state.profileCalls.push("single");
            throw new Error("single() не нужен: строки нет — это не ошибка");
          },
        }),
      }),
    }),
  }),
}));

import { AdminAccessError, ensureAdmin, ensureOwner, getAdminGate, getAdminUser } from "@/lib/supabase/auth";

beforeEach(() => {
  state.user = { id: "u1", email: "owner@reliqua.test" };
  state.getClaims.mockReset();
  state.authError = null;
  state.role = "owner";
  state.profileError = null;
  state.profileCalls = [];
  logError.mockClear();
});

describe("второй фактор проверяется по данным Auth до чтения профиля", () => {
  const factor = { id: "test-factor", factor_type: "totp", status: "verified" };
  const claimsFor = (aal: string, sub = "u1") => ({ data: { claims: { sub, aal } }, error: null });

  it("незавершённое подключение не блокирует обычный вход", async () => {
    state.user!.factors = [{ ...factor, status: "unverified" }];
    expect(await ensureAdmin()).toMatchObject({ totpEnabled: false });
    expect(state.getClaims).not.toHaveBeenCalled();
  });

  it.each(["owner", "manager"])("при aal1 роль %s пока не читается и действия недоступны", async (role) => {
    state.role = role;
    state.user!.factors = [factor, { ...factor, id: "pending", status: "unverified" }];
    state.getClaims.mockResolvedValue(claimsFor("aal1"));
    expect(await getAdminGate()).toMatchObject({ kind: "mfa", factors: [{ id: factor.id }] });
    await expect(ensureAdmin()).rejects.toMatchObject({ reason: "forbidden" });
    await expect(ensureOwner()).rejects.toMatchObject({ reason: "forbidden" });
    expect(state.profileCalls).toEqual([]);
  });

  it("подтверждённый фактор другого типа тоже требует aal2", async () => {
    state.user!.factors = [{ ...factor, factor_type: "phone" }];
    state.getClaims.mockResolvedValue(claimsFor("aal1"));
    expect(await getAdminGate()).toEqual({ kind: "mfa", factors: [] });
    expect(state.profileCalls).toEqual([]);
  });

  it.each([
    { data: null, error: { code: "unavailable" } },
    { data: null, error: null },
    claimsFor("aal2", "other"),
  ])("при ошибке или несовпадении пользователя доступ закрыт", async (result) => {
    state.user!.factors = [factor];
    state.getClaims.mockResolvedValue(result);
    expect(await getAdminGate()).toEqual({ kind: "error" });
    expect(state.profileCalls).toEqual([]);
  });

  it("aal2 разрешает проверку роли, но не даёт прав владельца менеджеру", async () => {
    state.user!.factors = [factor];
    state.getClaims.mockResolvedValue(claimsFor("aal2"));
    state.role = "manager";
    expect(await ensureAdmin()).toMatchObject({ role: "manager", totpEnabled: true });
    await expect(ensureOwner()).rejects.toMatchObject({ reason: "owner-only" });
    state.role = "viewer";
    expect(await getAdminUser()).toBeNull();
  });
});

describe("ensureAdmin / ensureOwner", () => {
  it("владелец проходит обе проверки", async () => {
    await expect(ensureAdmin()).resolves.toMatchObject({ role: "owner" });
    await expect(ensureOwner()).resolves.toMatchObject({ role: "owner" });
  });

  it("менеджер — админ, но не владелец", async () => {
    state.role = "manager";
    await expect(ensureAdmin()).resolves.toMatchObject({ role: "manager" });
    await expect(ensureOwner()).rejects.toMatchObject({ reason: "owner-only" });
  });

  it.each([
    ["без сессии", null, "owner"],
    ["роль viewer", { id: "u2", email: "v@example.com" }, "viewer"],
  ])("%s → forbidden", async (_n, user, role) => {
    state.user = user;
    state.role = role;
    const err = await ensureAdmin().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AdminAccessError);
    expect((err as AdminAccessError).reason).toBe("forbidden");
  });
});

/** Формы ошибок @supabase/auth-js 2.108 (lib/errors.ts, lib/fetch.ts). */
const authErr = (name: string, status: number, code?: string) => ({ __isAuthError: true, name, status, code, message: "x" });

describe("getAdminUser — закрыт при любом сбое, в журнал только сбои", () => {
  it.each([
    ["нет сессии", authErr("AuthSessionMissingError", 400)],
    ["истёкший JWT", authErr("AuthApiError", 401, "bad_jwt")],
    ["подделанный JWT", authErr("AuthApiError", 403, "bad_jwt")],
    ["сессия завершена", authErr("AuthApiError", 400, "refresh_token_not_found")],
  ])("%s — null, без журнала", async (_n, error) => {
    state.user = null;
    state.authError = error;
    expect(await getAdminUser()).toBeNull();
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    ["сеть (fetch failed)", authErr("AuthRetryableFetchError", 0), null],
    ["Auth ответил 503", authErr("AuthRetryableFetchError", 503), null],
    ["Auth ответил 500 с кодом", authErr("AuthApiError", 500, "unexpected_failure"), "unexpected_failure"],
    ["ответ не JSON", { __isAuthError: true, name: "AuthUnknownError", status: undefined, message: "x" }, null],
  ])("%s — null и журнал (scope и code)", async (_n, error, code) => {
    state.user = null;
    state.authError = error;
    expect(await getAdminUser()).toBeNull();
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = logError.mock.calls[0];
    expect(message).toBe("getAdminUser failed");
    expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
    expect(ctx).toEqual({ scope: "getAdminUser", code });
  });

  it("строки профиля нет — null, без журнала; читается через maybeSingle", async () => {
    state.role = null;
    expect(await getAdminUser()).toBeNull();
    expect(logError).not.toHaveBeenCalled();
    expect(state.profileCalls).toEqual(["maybeSingle"]);
  });

  it("сбой чтения профиля — null и журнал", async () => {
    state.role = null;
    state.profileError = { code: "57014", message: "timeout", details: "x" };
    expect(await getAdminUser()).toBeNull();
    expect(logError).toHaveBeenCalledWith("getAdminUser failed", { scope: "getAdminUser", code: "57014" });
  });

  it("владелец — без журнала", async () => {
    expect(await getAdminUser()).toMatchObject({ id: "u1", role: "owner" });
    expect(logError).not.toHaveBeenCalled();
  });
});
