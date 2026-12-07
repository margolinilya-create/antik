import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow: vi.fn() }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { ensureAdmin: async () => admin, ensureOwner: async () => admin, getAdminUser: async () => admin };
});

const ITEM = "a1000000-0000-4000-8000-000000000001";
const M1 = "b1000000-0000-4000-8000-000000000001";
const M2 = "b1000000-0000-4000-8000-000000000002";
const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const queue = vi.hoisted(() => [] as { data?: unknown; error?: unknown; count?: number | null }[]);
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) =>
                Promise.resolve({ data: null, error: null, count: null, ...(queue.shift() ?? {}) }).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return {
    createClient: async () => ({
      from: () => query(),
      rpc: (...args: unknown[]) => (calls.push(["rpc", args]), query()),
    }),
  };
});

import { setItemMarks, updateItemImageShowsMark } from "@/app/(admin)/admin/items/marks-actions";

const called = (method: string) => calls.some(([n]) => n === method);

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  logError.mockClear();
  revalidatePath.mockClear();
});

describe("марки предмета", () => {
  it("не-uuid в списке марок — отказ без вызова RPC", async () => {
    expect(await setItemMarks(ITEM, [M1, "nope"])).toEqual({ error: "Марка не найдена — обновите страницу." });
    expect(called("rpc")).toBe(false);
  });

  it("RPC получает набор без повторов; страницы марок сбрасываются", async () => {
    queue.push({});
    expect(await setItemMarks(ITEM, [M1, M2, M1])).toEqual({ ok: true });
    expect(calls.find(([n]) => n === "rpc")?.[1]).toEqual(["set_item_marks", { p_item_id: ITEM, p_mark_ids: [M1, M2] }]);
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/marki/[maker]/[mark]", "page");
  });

  it("предмета нет (P0002) — «не найден», в журнал не пишем", async () => {
    queue.push({ error: { code: "P0002", message: "item not found" } });
    expect(await setItemMarks(ITEM, [])).toEqual({ error: "Предмет не найден — обновите страницу." });
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("флажок «фото клейма»", () => {
  it("ни одной строки — «Фото не найдено»", async () => {
    queue.push({ data: [] });
    expect(await updateItemImageShowsMark(M1, true)).toEqual({ error: "Фото не найдено — обновите страницу." });
  });

  it("пишет флажок и сбрасывает страницы марок", async () => {
    queue.push({ data: [{ item_id: ITEM }] });
    expect(await updateItemImageShowsMark(M1, true)).toEqual({ ok: true });
    expect(calls.find(([n]) => n === "update")?.[1][0]).toEqual({ shows_mark: true });
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/marki/[maker]/[mark]", "page");
  });
});
