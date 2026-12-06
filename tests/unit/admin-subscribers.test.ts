import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: {} }));
const owner = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock("@/lib/supabase/auth", async () => {
  const real = await vi.importActual<typeof import("@/lib/supabase/auth")>("@/lib/supabase/auth");
  return { AdminAccessError: real.AdminAccessError, ensureOwner: owner.fn, ensureAdmin: owner.fn };
});

const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const db = vi.hoisted(() => ({ result: { data: null as unknown, error: null as unknown, count: 1 as number | null } }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) => Promise.resolve(db.result).then(ok, fail)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return { createClient: async () => ({ from: (t: string) => (calls.push(["from", [t]]), query()) }) };
});

import { AdminAccessError } from "@/lib/supabase/auth";
import { deleteSubscriber } from "@/app/(admin)/admin/subscribers/actions";
import { listSubscribers } from "@/lib/queries/admin-subscribers";
import { subscribersCsv } from "@/lib/admin/subscriber-csv";

const ID = "70000000-0000-4000-8000-000000000001";

beforeEach(() => {
  calls.length = 0;
  revalidatePath.mockClear();
  owner.fn.mockReset();
  owner.fn.mockResolvedValue({ id: "u1", role: "owner", email: null, full_name: null });
  db.result = { data: null, error: null, count: 1 };
});

describe("deleteSubscriber", () => {
  it("владелец удаляет по id", async () => {
    expect(await deleteSubscriber(ID)).toEqual({ ok: true });
    expect(calls).toEqual(expect.arrayContaining([["from", ["subscribers"]], ["eq", ["id", ID]]]));
    expect(revalidatePath).toHaveBeenCalledWith("/admin/subscribers");
  });

  it("не владелец — отказ без запроса к БД", async () => {
    owner.fn.mockRejectedValue(new AdminAccessError("owner-only"));
    expect((await deleteSubscriber(ID)).error).toMatch(/владел/);
    expect(calls).toEqual([]);
  });

  it("мусор вместо id — отказ", async () => {
    expect((await deleteSubscriber("1 or 1=1")).error).toBeTruthy();
    expect(calls).toEqual([]);
  });

  it("строка не удалилась (RLS или уже удалена) — сообщение, а не «успех»", async () => {
    db.result = { data: null, error: null, count: 0 };
    expect((await deleteSubscriber(ID)).error).toMatch(/не найден/);
  });
});

describe("listSubscribers", () => {
  it("поиск по email экранируется, страница 2 → range(50, 99)", async () => {
    db.result = { data: [], error: null, count: 0 };
    await listSubscribers({ q: "a_b", page: 2 });
    expect(calls).toEqual(
      expect.arrayContaining([["ilike", ["email", "%a\\_b%"]], ["range", [50, 99]]]),
    );
  });
});

describe("subscribersCsv", () => {
  it("дата по Москве, email, форма, источник", () => {
    const csv = subscribersCsv([
      { id: ID, email: "a@example.com", source: "footer", attribution: { utm_source: "yandex" }, created_at: "2026-12-06T10:00:00Z" },
    ]);
    expect(csv.slice(1).split("\r\n")[0]).toBe("Дата подписки;Email;Форма;Источник визита");
    expect(csv).toContain("06.12.2026, 13:00:00;a@example.com;footer;");
  });
});
