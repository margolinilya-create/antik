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
type Reply = { data: unknown; error: unknown; count?: number | null };
const db = vi.hoisted(() => ({
  byTable: {} as Record<string, Reply>,
  /** Ответы по очереди для таблицы (сначала чтение, потом запись); очередь пуста — byTable. */
  queue: {} as Record<string, Reply[]>,
  signOut: { error: null as unknown },
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (table: string): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) =>
                Promise.resolve(db.queue[table]?.shift() ?? db.byTable[table] ?? { data: null, error: null }).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query(table);
              },
      },
    );
  return {
    createClient: async () => ({
      from: (t: string) => (tables.push(t), query(t)),
      rpc: (...args: unknown[]) => (calls.push(["rpc", args]), query("rpc")),
      auth: { signOut: async () => (calls.push(["signOut", []]), db.signOut) },
    }),
  };
});

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logError } from "@/lib/logger";
import { revalidateItem } from "@/lib/admin/revalidate";
import {
  createTaxonomyTerm,
  createTestimonial,
  deleteDraftItem,
  deleteTaxonomyTerm,
  deleteTestimonial,
  saveItem,
  setItemStatus,
  signOut,
  updateInquiryNote,
  updateInquiryStatus,
  updateTaxonomyTerm,
  updateTestimonial,
} from "@/app/(admin)/admin/actions";

const updated = () => calls.find(([n]) => n === "update")?.[1][0];

beforeEach(() => {
  calls.length = 0;
  tables.length = 0;
  db.byTable = {};
  db.queue = {};
  db.signOut = { error: null };
  auth.denied = false;
  vi.mocked(logError).mockClear();
  vi.mocked(revalidatePath).mockClear();
  vi.mocked(revalidateItem).mockClear();
  vi.mocked(redirect).mockClear();
});

describe("updateInquiryStatus", () => {
  it("неизвестный статус и не-uuid — отказ без запросов", async () => {
    expect((await updateInquiryStatus(ID, "hacked")).error).toBeTruthy();
    expect((await updateInquiryStatus("1 or 1=1", "won")).error).toBeTruthy();
    expect(tables).toEqual([]);
  });

  it.each(["won", "lost"])("«%s» при активном резерве — отказ с подсказкой", async (status) => {
    // «Отказ» сначала проверяет продажу по заявке (C-18): её нет; затем активный резерв — есть.
    if (status === "lost") db.queue.item_reservations = [{ data: [], error: null }];
    db.byTable.item_reservations = { data: [{ id: "r1" }], error: null };
    const res = await updateInquiryStatus(ID, status);
    expect(res.error).toBe("У заявки активный резерв — нажмите «Продано» или «Снять резерв».");
    expect(updated()).toBeUndefined();
  });

  it("«Сделка» без резерва проходит", async () => {
    db.byTable.item_reservations = { data: [], error: null };
    db.byTable.inquiries = { data: null, error: null, count: 1 };
    expect(await updateInquiryStatus(ID, "won")).toEqual({ ok: true });
    expect(updated()).toEqual({ status: "won" });
  });

  it("«В работе» не смотрит на активный резерв — только на продажу по заявке (C-18)", async () => {
    db.byTable.item_reservations = { data: [], error: null };
    db.byTable.inquiries = { data: null, error: null, count: 1 };
    expect(await updateInquiryStatus(ID, "in_progress")).toEqual({ ok: true });
    expect(tables).toEqual(["item_reservations", "inquiries"]);
  });
});

describe("id из клиента", () => {
  it("setItemStatus не-uuid — «не найден», запросов нет", async () => {
    expect(await setItemStatus("i1", "vaza", "sold")).toEqual({ error: "Предмет не найден — обновите страницу." });
    expect(tables).toEqual([]);
  });

  it("saveItem с не-uuid id — «не найден», запросов нет (ни чтения до сохранения, ни save_item)", async () => {
    const fd = new FormData();
    fd.set("id", "i1");
    fd.set("title_ru", "Ваза фарфоровая");
    fd.set("price_on_request", "on");
    expect(await saveItem({}, fd)).toEqual({ error: "Предмет не найден — обновите страницу." });
    expect(tables).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("deleteDraftItem не-uuid — «не найден», запросов нет", async () => {
    expect(await deleteDraftItem("i1")).toEqual({ error: "Предмет не найден — обновите страницу." });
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

/** logError вызван ровно один раз и получил только scope и code (R3). */
function expectLogged(scope: string, code: string | null) {
  expect(logError).toHaveBeenCalledTimes(1);
  const [message, ctx] = vi.mocked(logError).mock.calls[0];
  expect(message).toBe(`${scope} failed`);
  expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
  expect(ctx).toEqual({ scope, code });
}
const methodArgs = (name: string) => calls.find(([n]) => n === name)?.[1];
const SERVER = { code: "57014", message: "секрет", details: "строка целиком", hint: "x" };

describe("setItemStatus — результат вместо исключения", () => {
  it("нет доступа — «Нет доступа», а не исключение; запросов нет", async () => {
    auth.denied = true;
    expect(await setItemStatus(ID, "vaza", "sold")).toEqual({ error: "Нет доступа" });
    expect(tables).toEqual([]);
  });

  it("ошибка записи — «Не удалось сменить статус», в лог scope и code, без ревалидации", async () => {
    db.byTable.items = { data: null, error: SERVER };
    expect(await setItemStatus(ID, "vaza", "sold")).toEqual({
      error: "Не удалось сменить статус. Попробуйте ещё раз.",
    });
    expectLogged("setItemStatus", "57014");
    expect(revalidateItem).not.toHaveBeenCalled();
  });

  it("42501 — тот же текст, но не в журнал (ожидаемый исход)", async () => {
    db.byTable.items = { data: null, error: { code: "42501" } };
    expect((await setItemStatus(ID, "vaza", "sold")).error).toBe("Не удалось сменить статус. Попробуйте ещё раз.");
    expect(logError).not.toHaveBeenCalled();
  });

  it("0 строк (RLS или устаревший id) — «не найден», без ревалидации и лога", async () => {
    db.byTable.items = { data: null, error: null, count: 0 };
    expect(await setItemStatus(ID, "vaza", "sold")).toEqual({ error: "Предмет не найден — обновите страницу." });
    expect(revalidateItem).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("успех — { ok: true }, точный счёт строк, ревалидация как раньше", async () => {
    db.byTable.items = { data: null, error: null, count: 1 };
    expect(await setItemStatus(ID, "vaza", "sold")).toEqual({ ok: true });
    expect(methodArgs("update")).toEqual([{ status: "sold" }, { count: "exact" }]);
    expect(revalidateItem).toHaveBeenCalledWith(expect.anything(), ID);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/items");
  });
});

describe("updateInquiryStatus — проверка резерва и запись", () => {
  it("не-uuid — «Заявка не найдена», запросов нет", async () => {
    expect(await updateInquiryStatus("1 or 1=1", "won")).toEqual({ error: "Заявка не найдена — обновите страницу." });
    expect(tables).toEqual([]);
  });

  it.each(["won", "lost"])("«%s»: чтение резерва упало — статус не меняется, в лог", async (status) => {
    db.byTable.item_reservations = { data: null, error: SERVER };
    expect(await updateInquiryStatus(ID, status)).toEqual({
      error: "Не удалось проверить резерв заявки. Попробуйте ещё раз.",
    });
    expect(updated()).toBeUndefined();
    expect(tables).not.toContain("inquiries");
    expectLogged("updateInquiryStatus", "57014");
  });

  it("ошибка записи — прежний текст и лог", async () => {
    db.byTable.inquiries = { data: null, error: SERVER };
    expect(await updateInquiryStatus(ID, "in_progress")).toEqual({ error: "Не удалось сменить статус" });
    expectLogged("updateInquiryStatus", "57014");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("0 строк — «Заявка не найдена», без ревалидации", async () => {
    db.byTable.inquiries = { data: null, error: null, count: 0 };
    expect(await updateInquiryStatus(ID, "in_progress")).toEqual({
      error: "Заявка не найдена — обновите страницу.",
    });
    expect(methodArgs("update")).toEqual([{ status: "in_progress" }, { count: "exact" }]);
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("updateInquiryNote", () => {
  it("не-uuid — «Заявка не найдена», запросов нет", async () => {
    expect(await updateInquiryNote("q1", "заметка")).toEqual({ error: "Заявка не найдена — обновите страницу." });
    expect(tables).toEqual([]);
  });

  it("ошибка — прежний текст, в лог только scope и code", async () => {
    db.byTable.inquiries = { data: null, error: SERVER };
    expect(await updateInquiryNote(ID, "заметка")).toEqual({ error: "Не удалось сохранить заметку" });
    expectLogged("updateInquiryNote", "57014");
  });

  it("0 строк — «не найдена», без ревалидации", async () => {
    db.byTable.inquiries = { data: null, error: null, count: 0 };
    expect(await updateInquiryNote(ID, "заметка")).toEqual({ error: "Заявка не найдена — обновите страницу." });
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("успех — ok, точный счёт строк", async () => {
    db.byTable.inquiries = { data: null, error: null, count: 1 };
    expect(await updateInquiryNote(ID, "  заметка  ")).toEqual({ ok: true });
    expect(methodArgs("update")).toEqual([{ admin_note: "заметка" }, { count: "exact" }]);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/inquiries");
  });
});

describe("updateTaxonomyTerm — настоящая причина", () => {
  const save = () => updateTaxonomyTerm("categories", ID, { name_ru: "Фарфор", slug: "farfor" });
  const answer = (write: Reply) => {
    db.queue.categories = [{ data: { slug: "farfor" }, error: null }, write];
  };

  it("не-uuid — «Запись не найдена», запросов нет", async () => {
    expect(await updateTaxonomyTerm("categories", "c1", { name_ru: "Фарфор" })).toEqual({
      error: "Запись не найдена — обновите страницу.",
    });
    expect(tables).toEqual([]);
  });

  it("23505 — адрес занят, без лога", async () => {
    answer({ data: null, error: { code: "23505" } });
    expect(await save()).toEqual({ error: "Такой адрес (slug) уже занят — укажите другой." });
    expect(logError).not.toHaveBeenCalled();
  });

  it("прочий класс 23 — «Проверьте поля»", async () => {
    answer({ data: null, error: { code: "23502" } });
    expect(await save()).toEqual({ error: "Не удалось сохранить. Проверьте поля." });
  });

  it("сбой сервера — свой текст и лог только со scope и code", async () => {
    answer({ data: null, error: { code: "42703", message: "column does not exist" } });
    expect(await save()).toEqual({ error: "Не удалось сохранить: сбой сервера. Попробуйте ещё раз." });
    expectLogged("updateTaxonomyTerm", "42703");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("0 строк — «не найдена», без ревалидации", async () => {
    answer({ data: null, error: null, count: 0 });
    expect(await save()).toEqual({ error: "Запись не найдена — обновите страницу." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("прежний slug не прочитан — только лог, запись идёт дальше", async () => {
    db.queue.categories = [{ data: null, error: SERVER }, { data: null, error: null, count: 1 }];
    expect(await save()).toEqual({ ok: true });
    expect(updated()).toMatchObject({ name_ru: "Фарфор", slug: "farfor" });
    expectLogged("updateTaxonomyTerm", "57014");
    expect(revalidatePath).toHaveBeenCalledWith("/category/farfor");
  });

  it("успех — точный счёт строк", async () => {
    answer({ data: null, error: null, count: 1 });
    expect(await save()).toEqual({ ok: true });
    expect(methodArgs("update")?.[1]).toEqual({ count: "exact" });
  });
});

describe("адрес (slug) справочника — общее правило (C-04, D-04)", () => {
  it("правка: кириллица и «..» становятся латиницей", async () => {
    db.queue.eras = [{ data: { slug: "modern" }, error: null }, { data: null, error: null, count: 1 }];
    expect(await updateTaxonomyTerm("eras", ID, { name_ru: "Модерн", slug: "Ваза Мейсен/../x" })).toEqual({ ok: true });
    expect(updated()).toMatchObject({ slug: "vaza-meisen-x" });
  });

  it("правка: адрес из одних знаков — ошибка, записи нет", async () => {
    expect(await updateTaxonomyTerm("eras", ID, { name_ru: "Модерн", slug: "///" })).toEqual({
      error: "Адрес (slug): только латинские буквы, цифры и дефисы",
    });
    expect(updated()).toBeUndefined();
  });

  it("создание: адрес нормализуется, пустой — из названия, название без букв — ошибка", async () => {
    db.byTable.techniques = { data: null, error: null };
    expect(await createTaxonomyTerm("techniques", { name_ru: "Чеканка", slug: "a/../b" })).toEqual({ ok: true });
    // sort_order: новая запись — последней (C-11); справочник здесь пуст.
    expect(methodArgs("insert")?.[0]).toEqual({ name_ru: "Чеканка", slug: "a-b", sort_order: 0 });
    calls.length = 0;
    expect(await createTaxonomyTerm("techniques", { name_ru: "Чеканка" })).toEqual({ ok: true });
    expect(methodArgs("insert")?.[0]).toEqual({ name_ru: "Чеканка", slug: "chekanka", sort_order: 0 });
    calls.length = 0;
    expect(await createTaxonomyTerm("techniques", { name_ru: "— —" })).toEqual({
      error: "Адрес (slug): только латинские буквы, цифры и дефисы",
    });
    expect(methodArgs("insert")).toBeUndefined();
  });
});

describe("createTaxonomyTerm — настоящая причина", () => {
  // Первый запрос — наибольший sort_order справочника (новая запись — последней), он удачен.
  const create = () => {
    db.queue.techniques = [{ data: [], error: null }];
    return createTaxonomyTerm("techniques", { name_ru: "Чеканка" });
  };

  it("23505 — такое значение уже есть (в форме добавления поля адреса нет), без лога", async () => {
    db.byTable.techniques = { data: null, error: { code: "23505" } };
    expect(await create()).toEqual({ error: "Такое значение уже есть: «Чеканка»." });
    expect(logError).not.toHaveBeenCalled();
  });

  it("прочий класс 22 — «Проверьте поля»", async () => {
    db.byTable.techniques = { data: null, error: { code: "22001" } };
    expect(await create()).toEqual({ error: "Не удалось создать. Проверьте поля." });
  });

  it("сбой сервера — свой текст и лог", async () => {
    db.byTable.techniques = { data: null, error: SERVER };
    expect(await create()).toEqual({ error: "Не удалось создать: сбой сервера. Попробуйте ещё раз." });
    expectLogged("createTaxonomyTerm", "57014");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("успех", async () => {
    expect(await create()).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/taxonomy");
  });
});

describe("отзывы", () => {
  const input = {
    author_name: "Анна",
    author_role: null,
    text_ru: "Отличная галерея, всё честно.",
    rating: 5,
    source: "Яндекс Карты",
    source_url: null,
    is_verified: false,
    is_published: false,
    sort_order: 0,
  };
  const form = () => {
    const fd = new FormData();
    fd.set("author_name", input.author_name);
    fd.set("text_ru", input.text_ru);
    fd.set("source", input.source);
    return fd;
  };

  it("create: 23514 — прежний текст, без лога; сбой — с логом", async () => {
    db.byTable.testimonials = { data: null, error: { code: "23514" } };
    expect(await createTestimonial({}, form())).toEqual({ error: "Не удалось добавить отзыв" });
    expect(logError).not.toHaveBeenCalled();
    db.byTable.testimonials = { data: null, error: SERVER };
    expect(await createTestimonial({}, form())).toEqual({ error: "Не удалось добавить отзыв" });
    expectLogged("createTestimonial", "57014");
  });

  it.each([
    ["updateTestimonial", () => updateTestimonial("t1", input)],
    ["deleteTestimonial", () => deleteTestimonial("t1")],
  ] as const)("%s: не-uuid — «Отзыв не найден», запросов нет", async (_n, run) => {
    expect(await run()).toEqual({ error: "Отзыв не найден — обновите страницу." });
    expect(tables).toEqual([]);
  });

  it.each([
    ["updateTestimonial", () => updateTestimonial(ID, input), "Не удалось сохранить отзыв", "update"],
    ["deleteTestimonial", () => deleteTestimonial(ID), "Не удалось удалить отзыв", "delete"],
  ] as const)("%s: ошибка, 0 строк и успех", async (scope, run, text, method) => {
    db.byTable.testimonials = { data: null, error: SERVER };
    expect(await run()).toEqual({ error: text });
    expectLogged(scope, "57014");

    db.byTable.testimonials = { data: null, error: null, count: 0 };
    expect(await run()).toEqual({ error: "Отзыв не найден — обновите страницу." });
    expect(revalidatePath).not.toHaveBeenCalled();

    db.byTable.testimonials = { data: null, error: null, count: 1 };
    expect(await run()).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/testimonials");
    expect(calls.filter(([n]) => n === method).every(([, a]) => a.some((x) => (x as { count?: string })?.count === "exact"))).toBe(true);
  });
});

describe("signOut", () => {
  it("ошибка выхода — только лог, переход на /login остаётся", async () => {
    db.signOut = { error: { name: "AuthRetryableFetchError", status: 0, code: undefined, message: "fetch failed" } };
    await signOut();
    expectLogged("signOut", null);
    expect(redirect).toHaveBeenCalledWith("/login");
  });

  it("успех — без лога", async () => {
    await signOut();
    expect(logError).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/login");
  });
});

describe("saveItem — причина по коду и журнал", () => {
  const form = () => {
    const fd = new FormData();
    fd.set("id", ID);
    fd.set("title_ru", "Ваза фарфоровая");
    fd.set("price_on_request", "on");
    return fd;
  };

  it.each([
    ["23505", /slug уже занят/],
    ["42501", /^Нет доступа$/],
    ["P0002", /^Предмет не найден — обновите страницу\.$/],
  ])("ожидаемый %s — свой текст, без журнала", async (code, text) => {
    db.byTable.rpc = { data: null, error: { code } };
    expect((await saveItem({}, form())).error).toMatch(text);
    expect(logError).not.toHaveBeenCalled();
  });

  it("23514 ограничения цены — текст про цену у поля «Цена», без журнала (C-05)", async () => {
    db.byTable.rpc = {
      data: null,
      error: { code: "23514", message: 'new row for relation "items" violates check constraint "items_price_on_request_hides_price"' },
    };
    expect(await saveItem({}, form())).toEqual({
      error: "Цена «по запросу»: оставьте поле «Цена» пустым.",
      fieldErrors: { price: "Цена «по запросу»: оставьте поле «Цена» пустым." },
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it("23514 другого ограничения — не про цену (C-05)", async () => {
    db.byTable.rpc = {
      data: null,
      error: { code: "23514", message: 'new row for relation "slug_redirects" violates check constraint "slug_redirects_old_path_check"' },
    };
    const res = await saveItem({}, form());
    expect(res.error).toBe("Проверьте поля: адрес (slug) — только латинские буквы, цифры и дефисы.");
    expect(res.fieldErrors).toEqual({ slug: res.error });
    expect(logError).not.toHaveBeenCalled();
  });

  it("23514 неизвестного ограничения — «Проверьте поля» и журнал (scope, code)", async () => {
    db.byTable.rpc = { data: null, error: { code: "23514", message: 'violates check constraint "items_new_check"' } };
    expect(await saveItem({}, form())).toEqual({ error: "Ошибка сохранения. Проверьте поля." });
    expectLogged("saveItem", "23514");
  });

  it("ошибка проверки полей — текст у каждого поля, без запросов к БД (C-02, C-03)", async () => {
    const fd = form();
    fd.set("height_mm", "-12");
    fd.set("year_made_from", "1950");
    fd.set("year_made_to", "1800");
    fd.set("slug", "///");
    const res = await saveItem({}, fd);
    // Порядок лет проверяется вместе с ошибками других полей — всё видно с первой попытки.
    expect(res.fieldErrors).toEqual({
      height_mm: "Высота: целое число от 1 до 100 000 мм",
      slug: "Адрес (slug): только латинские буквы, цифры и дефисы",
      year_made_to: "«Год до» не может быть раньше «Год от»",
    });
    // Несколько полей с ошибкой — сводка у кнопки, тексты — у самих полей.
    expect(res.error).toBe("Проверьте отмеченные поля (3).");
    expect(tables).toEqual([]);
  });

  it("адрес из названия без букв и цифр — ошибка у поля «Адрес»", async () => {
    const fd = form();
    fd.set("title_ru", "— … —");
    const res = await saveItem({}, fd);
    expect(res).toEqual({
      error: "Адрес (slug): только латинские буквы, цифры и дефисы",
      fieldErrors: { slug: "Адрес (slug): только латинские буквы, цифры и дефисы" },
    });
    expect(calls.some(([n]) => n === "rpc")).toBe(false);
    expect(tables).toEqual([]);
  });

  it("кириллица в адресе — в save_item уходит латиница", async () => {
    db.byTable.rpc = { data: ID, error: null };
    const fd = form();
    fd.set("slug", "Ваза Мейсен");
    expect(await saveItem({}, fd)).toEqual({ ok: true });
    const rpc = calls.find(([n, a]) => n === "rpc" && a[0] === "save_item");
    expect((rpc?.[1][1] as { p_item: { slug: string } }).p_item.slug).toBe("vaza-meisen");
  });

  it("сбой сервера (нет функции) — «Сбой сервера», в журнал scope и code", async () => {
    db.byTable.rpc = { data: null, error: { code: "42883", message: "function save_item does not exist" } };
    expect(await saveItem({}, form())).toEqual({ error: "Сбой сервера — предмет не сохранён. Попробуйте ещё раз." });
    expectLogged("saveItem", "42883");
    expect(revalidateItem).not.toHaveBeenCalled();
  });

  it("прочий код класса 23 — «Проверьте поля» и журнал (не ожидаемый исход)", async () => {
    db.byTable.rpc = { data: null, error: { code: "23502" } };
    expect(await saveItem({}, form())).toEqual({ error: "Ошибка сохранения. Проверьте поля." });
    expectLogged("saveItem", "23502");
  });

  it("ни ошибки, ни id — сбой сервера с кодом null", async () => {
    db.byTable.rpc = { data: null, error: null };
    expect(await saveItem({}, form())).toEqual({ error: "Сбой сервера — предмет не сохранён. Попробуйте ещё раз." });
    expectLogged("saveItem", null);
  });

  it("успех — как раньше", async () => {
    db.byTable.rpc = { data: ID, error: null };
    expect(await saveItem({}, form())).toEqual({ ok: true });
    expect(logError).not.toHaveBeenCalled();
  });
});
