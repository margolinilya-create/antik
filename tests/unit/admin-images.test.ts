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

import { addItemImage, deleteDraftItem, deleteItemImage, moveItemImage } from "@/app/(admin)/admin/actions";

const ID = "90000000-0000-4000-8000-000000000001";
const IMAGES = [
  { id: "a", sort_order: 0, is_primary: false },
  { id: "b", sort_order: 1, is_primary: true },
  { id: "c", sort_order: 2, is_primary: false },
];
const rpcCalls = () => calls.filter(([n]) => n === "rpc").map(([, a]) => a);

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  storage.remove = null;
  storage.list = null;
  logError.mockClear();
  db.result = { data: IMAGES, error: null };
});

describe("moveItemImage — порядок как на витрине, одним RPC", () => {
  it("«c» влево: порядок витрины b, a, c → b, c, a", async () => {
    expect(await moveItemImage("i1", "c", "up")).toEqual({ ok: true });
    expect(rpcCalls()).toEqual([["reorder_item_images", { p_item_id: "i1", p_image_ids: ["b", "c", "a"] }]]);
  });

  it("«a» влево становится обложкой (первое фото)", async () => {
    await moveItemImage("i1", "a", "up");
    expect(rpcCalls()[0]?.[1]).toEqual({ p_item_id: "i1", p_image_ids: ["a", "b", "c"] });
  });

  it("обложку левее некуда — запросов нет", async () => {
    await moveItemImage("i1", "b", "up");
    expect(rpcCalls()).toEqual([]);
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
  it("не uuid — ни одного запроса", async () => {
    expect((await deleteItemImage("1 or 1=1")).error).toBeTruthy();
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
    rowThen({ data: null, error: null });
    db.result = { data: null, error: null };
    expect(await deleteItemImage(IMG)).toEqual({ ok: true });
    const order = names();
    expect(order.indexOf("delete")).toBeGreaterThan(-1);
    expect(order.indexOf("rpc")).toBeGreaterThan(order.indexOf("delete"));
    expect(order.indexOf("storage.remove")).toBeGreaterThan(order.indexOf("rpc"));
    expect(calls.find(([n]) => n === "storage.remove")?.[1]).toEqual([[PATH]]);
    expect(logError).not.toHaveBeenCalled();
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
  ])("%s — в лог с путём, владельцу — «фото снято, файл не удалён»", async (_n, result) => {
    rowThen({ data: null, error: null });
    db.result = { data: null, error: null };
    storage.remove = result;
    const res = await deleteItemImage(IMG);
    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/Фото снято с предмета/);
    expect(res.error).toMatch(/файл не удалось удалить из хранилища/);
    expect(logError).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: "deleteItemImage", paths: [PATH] }),
    );
  });
});

describe("deleteDraftItem — файлы черновика", () => {
  const draft = () =>
    queue.push({ data: { published_at: null, status: "draft" }, error: null }, { data: null, error: null });
  const listArgs = () => calls.find(([n]) => n === "storage.list")?.[1];

  it("список с явным лимитом, удаление всех файлов папки", async () => {
    draft();
    storage.list = { data: [{ name: "a.webp" }, { name: "b.webp" }], error: null };
    await deleteDraftItem(ID);
    expect(listArgs()?.[0]).toBe(`items/${ID}`);
    expect((listArgs()?.[1] as { limit: number }).limit).toBeGreaterThanOrEqual(1000);
    expect(calls.find(([n]) => n === "storage.remove")?.[1]).toEqual([[`items/${ID}/a.webp`, `items/${ID}/b.webp`]]);
    expect(logError).not.toHaveBeenCalled();
  });

  it("список не получен — в лог, удаления нет", async () => {
    draft();
    storage.list = { data: null, error: { message: "boom" } };
    await deleteDraftItem(ID);
    expect(calls.some(([n]) => n === "storage.remove")).toBe(false);
    expect(logError).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ scope: "deleteDraftItem" }));
  });

  it("удаление вернуло пусто — в лог с путями", async () => {
    draft();
    storage.list = { data: [{ name: "a.webp" }], error: null };
    storage.remove = { data: [], error: null };
    await deleteDraftItem(ID);
    expect(logError).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: "deleteDraftItem", paths: [`items/${ID}/a.webp`] }),
    );
  });
});
