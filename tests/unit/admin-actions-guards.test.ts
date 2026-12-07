import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/admin/revalidate", () => ({ revalidateItem: vi.fn(), revalidateItems: vi.fn() }));
const auth = vi.hoisted(() => ({ denied: false }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  const ensure = async () => {
    if (auth.denied) throw new Error("forbidden");
    return admin;
  };
  return { getAdminUser: async () => admin, ensureAdmin: ensure, ensureOwner: ensure };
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

import { revalidatePath } from "next/cache";
import { logError } from "@/lib/logger";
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
  auth.denied = false;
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
    db.byTable.materials = { data: null, error: null, count: 1 } as never;
    expect(await deleteTaxonomyTerm("materials", ID)).toEqual({ ok: true });
  });
});

describe("deleteTaxonomyTerm — настоящая причина отказа", () => {
  const reply = (r: Record<string, unknown>) => {
    db.byTable.categories = { data: null, error: null, ...r } as never;
  };
  const revalidated = () => vi.mocked(revalidatePath).mock.calls.map(([p]) => p);

  beforeEach(() => {
    vi.mocked(logError).mockClear();
    vi.mocked(revalidatePath).mockClear();
  });

  it("нет доступа — «Нет доступа», запросов нет", async () => {
    auth.denied = true;
    expect(await deleteTaxonomyTerm("categories", ID)).toEqual({ error: "Нет доступа" });
    expect(tables).toEqual([]);
  });

  it("неизвестный справочник — точный текст, запросов нет", async () => {
    expect(await deleteTaxonomyTerm("profiles" as never, ID)).toEqual({ error: "Неизвестный справочник" });
    expect(tables).toEqual([]);
  });

  it("не-uuid — «не найдена», запросов нет", async () => {
    expect(await deleteTaxonomyTerm("categories", "1 or 1=1")).toEqual({
      error: "Запись не найдена — обновите страницу.",
    });
    expect(tables).toEqual([]);
  });

  it.each([
    ["1", "1 предмет"],
    ["3", "3 предмета"],
    ["36", "36 предметов"],
  ])("23503 с числом %s — называет «%s»", async (details, phrase) => {
    reply({ error: { code: "23503", details } });
    expect(await deleteTaxonomyTerm("categories", ID)).toEqual({
      error: `Нельзя удалить: запись используется (${phrase}). Сначала выберите для этих предметов другое значение.`,
    });
    expect(logError).not.toHaveBeenCalled();
    expect(revalidated()).toEqual([]);
  });

  it.each([null, "", "abc", "Key (id)=(x) is still referenced", "0"])(
    "23503 без пригодных details (%j) — общий текст",
    async (details) => {
      reply({ error: { code: "23503", details } });
      expect(await deleteTaxonomyTerm("categories", ID)).toEqual({
        error: "Нельзя удалить: запись используется предметами. Сначала выберите для них другое значение.",
      });
      expect(logError).not.toHaveBeenCalled();
      expect(revalidated()).toEqual([]);
    },
  );

  it("другая ошибка БД — «сбой сервера», в лог только scope и code", async () => {
    reply({ error: { code: "57014", message: "секрет", details: "тоже секрет" } });
    expect(await deleteTaxonomyTerm("categories", ID)).toEqual({
      error: "Не удалось удалить: сбой сервера. Попробуйте ещё раз.",
    });
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = vi.mocked(logError).mock.calls[0];
    expect(message).toBe("deleteTaxonomyTerm failed");
    expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
    expect(ctx).toEqual({ scope: "deleteTaxonomyTerm", code: "57014" });
    expect(revalidated()).toEqual([]);
  });

  it("ни ошибки, ни удалённых строк — «не найдена», без ревалидации", async () => {
    reply({ count: 0 });
    expect(await deleteTaxonomyTerm("categories", ID)).toEqual({
      error: "Запись не найдена — обновите страницу.",
    });
    expect(revalidated()).toEqual([]);
  });

  it("запрашивает точное число удалённых строк", async () => {
    reply({ count: 1 });
    await deleteTaxonomyTerm("categories", ID);
    expect(calls.find(([n]) => n === "delete")?.[1]).toEqual([{ count: "exact" }]);
  });

  it("категория: сбрасывает лендинг, каталог, карту сайта и главную", async () => {
    reply({ data: { slug: "farfor" }, count: 1 });
    expect(await deleteTaxonomyTerm("categories", ID)).toEqual({ ok: true });
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/admin/taxonomy", "/catalog", "/sitemap.xml", "/category/farfor", "/"]),
    );
  });

  it("мастер: ещё и /brands; материал — без лендинга и главной", async () => {
    db.byTable.makers = { data: { slug: "meissen" }, error: null, count: 1 } as never;
    await deleteTaxonomyTerm("makers", ID);
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/maker/meissen", "/brands", "/", "/catalog", "/sitemap.xml"]),
    );
    vi.mocked(revalidatePath).mockClear();
    db.byTable.materials = { data: null, error: null, count: 1 } as never;
    await deleteTaxonomyTerm("materials", ID);
    expect(revalidated()).toEqual(expect.arrayContaining(["/admin/taxonomy", "/catalog", "/sitemap.xml"]));
    expect(revalidated()).not.toContain("/");
  });
});
