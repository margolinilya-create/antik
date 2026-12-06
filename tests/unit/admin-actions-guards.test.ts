import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow: vi.fn() }));
vi.mock("@/lib/admin/revalidate", () => ({ revalidateItem: vi.fn(), revalidateItems: vi.fn() }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

const ID = "90000000-0000-4000-8000-000000000001";
const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const tables = vi.hoisted(() => [] as string[]);
const db = vi.hoisted(() => ({ byTable: {} as Record<string, { data: unknown; error: unknown }> }));
vi.mock("@/lib/supabase/server", () => {
  const query = (table: string): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) =>
                Promise.resolve(db.byTable[table] ?? { data: null, error: null }).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query(table);
              },
      },
    );
  return { createClient: async () => ({ from: (t: string) => (tables.push(t), query(t)) }) };
});

import {
  createTaxonomyTerm,
  deleteDraftItem,
  deleteTaxonomyTerm,
  setItemStatus,
  updateInquiryStatus,
  updateTaxonomyTerm,
} from "@/app/(admin)/admin/actions";

const updated = () => calls.find(([n]) => n === "update")?.[1][0];

beforeEach(() => {
  calls.length = 0;
  tables.length = 0;
  db.byTable = {};
});

describe("updateInquiryStatus", () => {
  it("неизвестный статус и не-uuid — отказ без запросов", async () => {
    expect((await updateInquiryStatus(ID, "hacked")).error).toBeTruthy();
    expect((await updateInquiryStatus("1 or 1=1", "won")).error).toBeTruthy();
    expect(tables).toEqual([]);
  });

  it.each(["won", "lost"])("«%s» при активном резерве — отказ с подсказкой", async (status) => {
    db.byTable.item_reservations = { data: [{ id: "r1" }], error: null };
    const res = await updateInquiryStatus(ID, status);
    expect(res.error).toBe("У заявки активный резерв — нажмите «Продано» или «Снять резерв».");
    expect(updated()).toBeUndefined();
  });

  it("«Сделка» без резерва проходит", async () => {
    db.byTable.item_reservations = { data: [], error: null };
    expect(await updateInquiryStatus(ID, "won")).toEqual({ ok: true });
    expect(updated()).toEqual({ status: "won" });
  });

  it("«В работе» не смотрит на резерв", async () => {
    expect(await updateInquiryStatus(ID, "in_progress")).toEqual({ ok: true });
    expect(tables).toEqual(["inquiries"]);
  });
});

describe("id из клиента", () => {
  it("setItemStatus не-uuid — запросов нет", async () => {
    await setItemStatus("i1", "vaza", "sold");
    expect(tables).toEqual([]);
  });

  it("deleteDraftItem не-uuid — «не найден», запросов нет", async () => {
    expect(await deleteDraftItem("i1")).toEqual({ error: "Предмет не найден" });
    expect(tables).toEqual([]);
  });
});

describe("справочники — белый список таблиц", () => {
  const bad = "profiles" as never;
  it("update / delete / create чужой таблицы — отказ без запросов", async () => {
    expect((await updateTaxonomyTerm(bad, ID, { name_ru: "Фарфор" })).error).toBeTruthy();
    expect((await deleteTaxonomyTerm(bad, ID)).error).toBeTruthy();
    expect((await createTaxonomyTerm(bad, { name_ru: "Фарфор" })).error).toBeTruthy();
    expect(tables).toEqual([]);
  });

  it("__proto__ и constructor не проходят", async () => {
    expect((await deleteTaxonomyTerm("__proto__" as never, ID)).error).toBeTruthy();
    expect((await deleteTaxonomyTerm("constructor" as never, ID)).error).toBeTruthy();
  });

  it("свои таблицы работают", async () => {
    expect(await deleteTaxonomyTerm("materials", ID)).toEqual({ ok: true });
  });
});
