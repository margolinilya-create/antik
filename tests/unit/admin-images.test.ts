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

const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const db = vi.hoisted(() => ({ result: { data: null as unknown, error: null as unknown } }));
/** Ответы запросов по очереди; очередь пуста — общий db.result. */
const queue = vi.hoisted(() => [] as { data: unknown; error: unknown }[]);
/** Ответы Storage; null — успех: remove() возвращает удалённые объекты, list() — пусто. */
const storage = vi.hoisted(() => ({
  remove: null as { data: unknown; error: unknown } | null,
  list: null as { data: unknown; error: unknown } | null,
}));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(queue.shift() ?? db.result).then(ok)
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
      storage: {
        from: () => ({
          remove: async (paths: string[]) => (
            calls.push(["storage.remove", [paths]]),
            storage.remove ?? { data: paths.map((name) => ({ name })), error: null }
          ),
          list: async (...args: unknown[]) => (
            calls.push(["storage.list", args]), storage.list ?? { data: [], error: null }
          ),
        }),
      },
    }),
  };
});

import {
  addItemImage,
  deleteDraftItem,
  deleteItemImage,
  moveItemImage,
  updateItemImageAlt,
} from "@/app/(admin)/admin/actions";
import { revalidateItem } from "@/lib/admin/revalidate";
import { revalidatePath } from "next/cache";

const ID = "90000000-0000-4000-8000-000000000001";
const A = "90000000-0000-4000-8000-0000000000a1";
const B = "90000000-0000-4000-8000-0000000000b1";
const C = "90000000-0000-4000-8000-0000000000c1";
const IMAGES = [
  { id: A, sort_order: 0, is_primary: false },
  { id: B, sort_order: 1, is_primary: true },
  { id: C, sort_order: 2, is_primary: false },
];
const rpcCalls = () => calls.filter(([n]) => n === "rpc").map(([, a]) => a);

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  storage.remove = null;
  storage.list = null;
  logError.mockClear();
  vi.mocked(revalidateItem).mockClear();
  vi.mocked(revalidatePath).mockClear();
  db.result = { data: IMAGES, error: null };
});

/** logError вызван ровно один раз и получил только scope и code (R3). */
function expectLogged(scope: string, code: string | null) {
  expect(logError).toHaveBeenCalledTimes(1);
  const [message, ctx] = logError.mock.calls[0];
  expect(message).toBe(`${scope} failed`);
  expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
  expect(ctx).toEqual({ scope, code });
}
const SERVER = { code: "57014", message: "секрет", details: "строка целиком" };

describe("moveItemImage — порядок как на витрине, одним RPC", () => {
  it("«c» влево: порядок витрины b, a, c → b, c, a", async () => {
    expect(await moveItemImage(ID, C, "up")).toEqual({ ok: true });
    expect(rpcCalls()).toEqual([["reorder_item_images", { p_item_id: ID, p_image_ids: [B, C, A] }]]);
  });

  it("«a» влево становится обложкой (первое фото)", async () => {
    await moveItemImage(ID, A, "up");
    expect(rpcCalls()[0]?.[1]).toEqual({ p_item_id: ID, p_image_ids: [A, B, C] });
  });

  it("обложку левее некуда — запросов нет", async () => {
    await moveItemImage(ID, B, "up");
    expect(rpcCalls()).toEqual([]);
  });

  it("список фото не прочитан — «Не удалось переставить фото» и лог, RPC нет", async () => {
    db.result = { data: null, error: SERVER };
    expect(await moveItemImage(ID, C, "up")).toEqual({ error: "Не удалось переставить фото" });
    expect(rpcCalls()).toEqual([]);
    expectLogged("moveItemImage", "57014");
  });

  it("RPC упал — прежний текст и лог", async () => {
    queue.push({ data: IMAGES, error: null }, { data: null, error: SERVER });
    expect(await moveItemImage(ID, C, "up")).toEqual({ error: "Не удалось переставить фото" });
    expectLogged("moveItemImage", "57014");
    expect(revalidateItem).not.toHaveBeenCalled();
  });

  it("фото уже нет у предмета — «не найдено», а не ok", async () => {
    const GONE = "90000000-0000-4000-8000-0000000000d1";
    expect(await moveItemImage(ID, GONE, "up")).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(rpcCalls()).toEqual([]);
  });

  it.each([
    ["предмет", "i1", C],
    ["фото", ID, "c"],
  ])("не-uuid (%s) — «не найдено», запросов нет", async (_n, itemId, imageId) => {
    expect(await moveItemImage(itemId, imageId, "up")).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(calls).toEqual([]);
  });
});

describe("addItemImage — blur_data_url", () => {
  const insertArg = () => calls.find(([n]) => n === "insert")?.[1][0] as Record<string, unknown>;

  it("валидный data URL сохраняется", async () => {
    db.result = { data: null, error: null };
    await addItemImage({ item_id: ID, storage_path: `items/${ID}/a.webp`, blur_data_url: "data:image/webp;base64,UklGRg==" });
    expect(insertArg().blur_data_url).toBe("data:image/webp;base64,UklGRg==");
  });

  it("мусор вместо data URL → null", async () => {
    db.result = { data: null, error: null };
    await addItemImage({ item_id: ID, storage_path: `items/${ID}/a.webp`, blur_data_url: "javascript:alert(1)" });
    expect(insertArg().blur_data_url).toBeNull();
  });
});

describe("addItemImage — сбои", () => {
  it("число фото не прочитано — ошибка и лог, вставки нет (иначе фото молча стало бы обложкой)", async () => {
    db.result = { data: null, error: SERVER };
    expect(await addItemImage({ item_id: ID, storage_path: `items/${ID}/a.webp` })).toEqual({
      error: "Не удалось сохранить изображение",
    });
    expect(calls.some(([n]) => n === "insert")).toBe(false);
    expectLogged("addItemImage", "57014");
  });

  it("вставка упала — прежний текст и лог; 23503 (предмета нет) — без лога", async () => {
    queue.push({ data: null, error: null, count: 0 } as never, { data: null, error: SERVER });
    expect((await addItemImage({ item_id: ID, storage_path: `items/${ID}/a.webp` })).error).toBe(
      "Не удалось сохранить изображение",
    );
    expectLogged("addItemImage", "57014");
    logError.mockClear();
    queue.push({ data: null, error: null, count: 0 } as never, { data: null, error: { code: "23503" } });
    expect((await addItemImage({ item_id: ID, storage_path: `items/${ID}/a.webp` })).error).toBe(
      "Не удалось сохранить изображение",
    );
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("addItemImage — путь и id", () => {
  const OTHER = "90000000-0000-4000-8000-000000000002";
  it.each([
    ["не uuid", "i1", "items/i1/a.webp"],
    ["чужая папка", ID, `items/${OTHER}/a.webp`],
    ["обход каталога", ID, `items/${ID}/../${OTHER}/a.webp`],
    ["без префикса", ID, "a.webp"],
  ])("%s — отказ, записи нет", async (_n, itemId, path) => {
    db.result = { data: null, error: null };
    expect(await addItemImage({ item_id: itemId, storage_path: path })).toEqual({ error: "Недопустимый путь файла" });
    expect(calls.some(([n]) => n === "insert")).toBe(false);
  });
});

describe("deleteItemImage — id", () => {
  it("не uuid — «не найдено», ни одного запроса", async () => {
    expect(await deleteItemImage("1 or 1=1")).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(calls).toEqual([]);
  });
});

describe("deleteItemImage — сначала строка, потом файл", () => {
  const IMG = "90000000-0000-4000-8000-0000000000f1";
  const PATH = `items/${ID}/a.webp`;
  const names = () => calls.map(([n]) => n);
  /** Строка фото, результат delete, оставшиеся фото (затем RPC порядка — общий ответ). */
  const rowThen = (deleted: { data: unknown; error: unknown }) =>
    queue.push({ data: { storage_path: PATH, item_id: ID }, error: null }, deleted, { data: IMAGES, error: null });

  it("успех: строка удалена, порядок выровнен, затем удалён файл — { ok: true }", async () => {
    rowThen({ data: null, error: null, count: 1 } as never);
    db.result = { data: null, error: null };
    expect(await deleteItemImage(IMG)).toEqual({ ok: true });
    const order = names();
    expect(order.indexOf("delete")).toBeGreaterThan(-1);
    expect(order.indexOf("rpc")).toBeGreaterThan(order.indexOf("delete"));
    expect(order.indexOf("storage.remove")).toBeGreaterThan(order.indexOf("rpc"));
    expect(calls.find(([n]) => n === "storage.remove")?.[1]).toEqual([[PATH]]);
    expect(calls.find(([n]) => n === "delete")?.[1]).toEqual([{ count: "exact" }]);
    expect(logError).not.toHaveBeenCalled();
  });

  it("строка фото не прочитана (сбой, а не «нет строки») — «Не удалось удалить фото» и лог, удаления нет", async () => {
    queue.push({ data: null, error: SERVER });
    expect(await deleteItemImage(IMG)).toEqual({ error: "Не удалось удалить фото" });
    expect(names()).not.toContain("delete");
    expect(names()).not.toContain("storage.remove");
    expectLogged("deleteItemImage", "57014");
  });

  it("строки нет — «Фото не найдено», без лога", async () => {
    queue.push({ data: null, error: null });
    expect(await deleteItemImage(IMG)).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(names()).not.toContain("delete");
    expect(logError).not.toHaveBeenCalled();
  });

  it("delete не задел ни одной строки — «не найдено», файл не удаляется, порядок не трогается", async () => {
    rowThen({ data: null, error: null, count: 0 } as never);
    expect(await deleteItemImage(IMG)).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(names()).not.toContain("storage.remove");
    expect(names()).not.toContain("rpc");
    expect(revalidateItem).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("delete упал — текст прежний, лог со scope и code", async () => {
    rowThen({ data: null, error: SERVER });
    expect(await deleteItemImage(IMG)).toEqual({ error: "Не удалось удалить фото" });
    expect(names()).not.toContain("storage.remove");
    expectLogged("deleteItemImage", "57014");
  });

  it("сбой выравнивания порядка — в лог только scope и code, удаление остаётся успешным", async () => {
    queue.push(
      { data: { storage_path: PATH, item_id: ID }, error: null },
      { data: null, error: null, count: 1 } as never,
      { data: IMAGES, error: null },
      { data: null, error: SERVER },
    );
    expect(await deleteItemImage(IMG)).toEqual({ ok: true });
    expectLogged("deleteItemImage", "57014");
  });

  it("строку удалить не удалось — ошибка, файл не тронут", async () => {
    rowThen({ data: null, error: { code: "42501", message: "denied" } });
    const res = await deleteItemImage(IMG);
    expect(res.error).toBe("Не удалось удалить фото");
    expect(names()).not.toContain("storage.remove");
    expect(names()).not.toContain("rpc");
  });

  it.each([
    ["ошибка Storage", { data: null, error: { message: "boom" } }],
    ["пустой ответ (файл не виден — нет SELECT-политики)", { data: [], error: null }],
  ])("%s — в лог без пути, владельцу — «фото снято, файл не удалён»", async (_n, result) => {
    rowThen({ data: null, error: null, count: 1 } as never);
    db.result = { data: null, error: null };
    storage.remove = result;
    const res = await deleteItemImage(IMG);
    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/Фото снято с предмета/);
    expect(res.error).toMatch(/файл не удалось удалить из хранилища/);
    expect(logError).toHaveBeenCalledWith(
      expect.anything(),
      // Без путей и id (CLAUDE.md §9): scope, код и число файлов.
      expect.objectContaining({ scope: "deleteItemImage", count: 1, removed: 0 }),
    );
  });
});

describe("deleteDraftItem — файлы черновика", () => {
  const draft = () =>
    queue.push(
      { data: { published_at: null, status: "draft" }, error: null },
      { data: null, error: null, count: 1 } as never,
    );
  const listArgs = () => calls.find(([n]) => n === "storage.list")?.[1];

  it("список с явным лимитом, удаление всех файлов папки", async () => {
    draft();
    storage.list = { data: [{ name: "a.webp" }, { name: "b.webp" }], error: null };
    await deleteDraftItem(ID, "2026-12-15T12:30:01Z");
    expect(listArgs()?.[0]).toBe(`items/${ID}`);
    expect((listArgs()?.[1] as { limit: number }).limit).toBeGreaterThanOrEqual(1000);
    expect(calls.find(([n]) => n === "storage.remove")?.[1]).toEqual([[`items/${ID}/a.webp`, `items/${ID}/b.webp`]]);
    expect(logError).not.toHaveBeenCalled();
  });

  it("список не получен — в лог, удаления нет", async () => {
    draft();
    storage.list = { data: null, error: { message: "boom" } };
    await deleteDraftItem(ID, "2026-12-15T12:30:01Z");
    expect(calls.some(([n]) => n === "storage.remove")).toBe(false);
    expect(logError).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ scope: "deleteDraftItem" }));
  });

  it("удаление вернуло пусто — в лог без путей", async () => {
    draft();
    storage.list = { data: [{ name: "a.webp" }], error: null };
    storage.remove = { data: [], error: null };
    await deleteDraftItem(ID, "2026-12-15T12:30:01Z");
    expect(logError).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: "deleteDraftItem", count: 1, removed: 0 }),
    );
    expect(JSON.stringify(logError.mock.calls)).not.toContain(ID);
  });
});

describe("deleteDraftItem — сбои и «не найден»", () => {
  const names = () => calls.map(([n]) => n);

  it("строка не прочитана (сбой) — «Не удалось удалить черновик» и лог, удаления нет", async () => {
    queue.push({ data: null, error: SERVER });
    expect(await deleteDraftItem(ID, "2026-12-15T12:30:01Z")).toEqual({ error: "Не удалось удалить черновик" });
    expect(names()).not.toContain("delete");
    expectLogged("deleteDraftItem", "57014");
  });

  it("строки нет — «Предмет не найден», без лога", async () => {
    queue.push({ data: null, error: null });
    expect(await deleteDraftItem(ID, "2026-12-15T12:30:01Z")).toEqual({ error: "Предмет не найден — обновите страницу." });
    expect(logError).not.toHaveBeenCalled();
  });

  it("delete упал — тот же текст и лог, файлы не трогаются", async () => {
    queue.push({ data: { published_at: null, status: "draft" }, error: null }, { data: null, error: SERVER });
    expect(await deleteDraftItem(ID, "2026-12-15T12:30:01Z")).toEqual({ error: "Не удалось удалить черновик" });
    expect(names()).not.toContain("storage.list");
    expectLogged("deleteDraftItem", "57014");
  });

  it("delete не задел строк — конфликт версий, файлы не трогаются", async () => {
    queue.push({ data: { published_at: null, status: "draft" }, error: null }, { data: null, error: null, count: 0 } as never);
    expect(await deleteDraftItem(ID, "2026-12-15T12:30:01Z")).toEqual({ error: "Черновик изменён или уже удалён. Обновите страницу для проверки." });
    expect(calls).toContainEqual(["eq", ["updated_at", "2026-12-15T12:30:01Z"]]);
    expect(calls).toContainEqual(["eq", ["status", "draft"]]);
    expect(calls).toContainEqual(["is", ["published_at", null]]);
    expect(names()).not.toContain("storage.list");
    expect(calls.find(([n]) => n === "delete")?.[1]).toEqual([{ count: "exact" }]);
  });

  it("список файлов не получен — в лог только scope и code", async () => {
    queue.push({ data: { published_at: null, status: "draft" }, error: null }, { data: null, error: null, count: 1 } as never);
    storage.list = { data: null, error: { message: "boom", statusCode: "500" } };
    await deleteDraftItem(ID, "2026-12-15T12:30:01Z");
    expectLogged("deleteDraftItem", null);
  });
});

describe("updateItemImageAlt", () => {
  const IMG = "90000000-0000-4000-8000-0000000000f2";

  it("не-uuid — «Фото не найдено», запросов нет", async () => {
    expect(await updateItemImageAlt("x", "Ваза", null)).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(calls).toEqual([]);
  });

  it("ошибка — прежний текст и лог", async () => {
    queue.push({ data: null, error: SERVER });
    expect(await updateItemImageAlt(IMG, "Ваза", null)).toEqual({ error: "Не удалось сохранить alt-текст" });
    expectLogged("updateItemImageAlt", "57014");
    expect(revalidateItem).not.toHaveBeenCalled();
  });

  it("ни одной строки не изменено — «Фото не найдено», без ревалидации", async () => {
    queue.push({ data: [], error: null }, { data: null, error: null });
    expect(await updateItemImageAlt(IMG, "Ваза", null)).toEqual({ error: "Фото не найдено — обновите страницу." });
    expect(revalidateItem).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("вызов старой формы без исходного описания не выполняет запросов", async () => {
    expect((await updateItemImageAlt(IMG, "Ваза", undefined as never)).error).toContain("Обновите");
    expect(calls).toEqual([]);
  });

  it.each(["Старый текст", "", "  Ваза "])("сравнивает исходный текст «%s» посимвольно, при конфликте возвращает актуальный", async (old) => {
    queue.push({ data: [], error: null }, { data: { alt_ru: "Чужая правка" }, error: null });
    const result = await updateItemImageAlt(IMG, "Ваза", old);
    expect(result.error).toContain("изменилось");
    expect(result.currentAlt).toBe("Чужая правка");
    expect(calls).toContainEqual(["eq", ["alt_ru", old]]);
    expect(revalidateItem).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("удалённое описание при конфликте — null, фото остаётся", async () => {
    queue.push({ data: [], error: null }, { data: { alt_ru: null }, error: null });
    const result = await updateItemImageAlt(IMG, "Правка", "Старый текст");
    expect(result.currentAlt).toBeNull();
    expect(result.error).toContain("изменилось");
  });

  it("успех — предмет для ревалидации берётся из изменённой строки, одним запросом", async () => {
    queue.push({ data: [{ item_id: ID }], error: null });
    expect(await updateItemImageAlt(IMG, "  Ваза  ", null)).toEqual({ ok: true });
    expect(calls).toContainEqual(["is", ["alt_ru", null]]);
    expect(calls.filter(([n]) => n === "update").map(([, a]) => a)).toEqual([[{ alt_ru: "Ваза" }]]);
    expect(calls.filter(([n]) => n === "select").map(([, a]) => a)).toEqual([["item_id"]]);
    expect(revalidateItem).toHaveBeenCalledWith(expect.anything(), ID);
  });
});
