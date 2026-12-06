import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  role: null as string | null,
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => ({
      select: () => ({
        eq: () => ({ single: async () => ({ data: state.role ? { role: state.role, full_name: null } : null }) }),
      }),
    }),
  }),
}));

import { AdminAccessError, ensureAdmin, ensureOwner } from "@/lib/supabase/auth";

beforeEach(() => {
  state.user = { id: "u1", email: "owner@reliqua.test" };
  state.role = "owner";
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
