import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ denied: false }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  const ensure = async () => {
    if (auth.denied) throw new Error("forbidden");
    return admin;
  };
  return { ensureAdmin: ensure, ensureOwner: ensure, getAdminUser: async () => admin };
});

const ID = "b1000000-0000-4000-8000-000000000001";
const MAKER = "a1000000-0000-4000-8000-000000000001";
const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const queue = vi.hoisted(() => [] as { data?: unknown; error?: unknown; count?: number | null }[]);
const removed = vi.hoisted(() => [] as string[][]);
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
      from: (table: string) => (calls.push(["from", [table]]), query()),
      storage: {
        from: () => ({
          remove: async (paths: string[]) => (removed.push(paths), { data: paths.map((name) => ({ name })), error: null }),
        }),
      },
    }),
  };
});

import { addMarkImage, deleteMark, publishMark, saveMark } from "@/app/(admin)/admin/marks/actions";

const form = (fields: Record<string, string | string[]>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) fd.append(k, x);
  return fd;
};
const written = (method: "insert" | "update") =>
  calls.find(([n]) => n === method)?.[1][0] as Record<string, unknown> | undefined;
const called = (method: string) => calls.some(([n]) => n === method);
const MEISSEN = { data: { slug: "meissen", country_code: "DE" } };
const BEFORE = { data: { slug: "mechi", status: "draft", maker: { slug: "meissen", country_code: "DE" } } };

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  removed.length = 0;
  auth.denied = false;
  logError.mockClear();
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  redirect.mockClear();
});

describe("saveMark", () => {
  it("нет доступа — ни одного запроса", async () => {
    auth.denied = true;
    expect(await saveMark({}, form({ maker_id: MAKER, name_ru: "Мечи" }))).toEqual({ error: "Нет доступа" });
    expect(calls).toEqual([]);
  });

  it("новая марка: адрес из названия, черновик без IndexNow, переход в редактор", async () => {
    queue.push(MEISSEN, { data: { id: ID } });
    await saveMark({}, form({ maker_id: MAKER, name_ru: "Мечи", colors: ["blue", "cobalt"], is_approximate: "on" }));
    expect(written("insert")).toMatchObject({
      maker_id: MAKER,
      slug: "mechi",
      name_ru: "Мечи",
      colors: ["blue", "cobalt"],
      is_approximate: true,
    });
    expect(written("insert")).not.toHaveProperty("status");
    expect(revalidatePath).toHaveBeenCalledWith("/marki/meissen/mechi");
    expect(revalidatePath).toHaveBeenCalledWith("/marki/strana/germaniya");
    expect(pingIndexNow).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(`/admin/marks/${ID}/edit`);
  });

  it("ошибки полей — у полей, без записи", async () => {
    const res = await saveMark({}, form({ maker_id: MAKER, name_ru: "", year_from: "1900", year_to: "1800" }));
    expect(res.fieldErrors).toEqual({
      name_ru: "Укажите название",
      year_to: "«Год до» не может быть раньше «Год от»",
    });
    expect(res.error).toBe("Проверьте отмеченные поля (2).");
    expect(called("insert") || called("update")).toBe(false);
  });

  it("чужой id — «не найдена», без запросов", async () => {
    expect(await saveMark({}, form({ id: "x", maker_id: MAKER, name_ru: "Мечи" }))).toEqual({
      error: "Марка не найдена — обновите страницу.",
    });
    expect(calls).toEqual([]);
  });

  it("занятый адрес у фабрики — текст у поля slug, в журнал не пишем", async () => {
    queue.push(BEFORE, MEISSEN, {
      error: { code: "23505", message: 'duplicate key value violates unique constraint "marks_maker_slug_key"' },
    });
    const res = await saveMark({}, form({ id: ID, maker_id: MAKER, name_ru: "Мечи", slug: "mechi-2" }));
    expect(res).toEqual({
      error: "Такой адрес (slug) уже есть у этой фабрики.",
      fieldErrors: { slug: "Такой адрес (slug) уже есть у этой фабрики." },
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it("сбой сервера — в журнал только scope и code", async () => {
    queue.push(BEFORE, MEISSEN, { error: { code: "57014", message: "секрет", details: "строка" } });
    const res = await saveMark({}, form({ id: ID, maker_id: MAKER, name_ru: "Мечи" }));
    expect(res.error).toBe("Не удалось сохранить: сбой сервера. Попробуйте ещё раз.");
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "saveMark", code: "57014" });
  });

  it("правка с пустым адресом оставляет прежний slug", async () => {
    queue.push(BEFORE, MEISSEN, { data: { id: ID } });
    expect(await saveMark({}, form({ id: ID, maker_id: MAKER, name_ru: "Другое", slug: "" }))).toEqual({ ok: true });
    expect(written("update")?.slug).toBe("mechi");
  });
});

describe("publishMark", () => {
  it("«Проверено и опубликовать»: статус, дата и кто проверил; IndexNow узнаёт", async () => {
    queue.push({ data: [{ slug: "mechi", maker: { slug: "meissen", country_code: "DE" } }] });
    expect(await publishMark(ID)).toEqual({ ok: true });
    expect(written("update")).toMatchObject({ status: "published", verified_by: "u1" });
    expect(typeof written("update")?.verified_at).toBe("string");
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/marki/meissen/mechi"]));
  });

  it("ни одной строки — «не найдена»", async () => {
    queue.push({ data: [] });
    expect(await publishMark(ID)).toEqual({ error: "Марка не найдена — обновите страницу." });
  });
});

describe("deleteMark (Review Focus 4)", () => {
  it("опубликованную не удаляем", async () => {
    queue.push({ data: { ...BEFORE.data, status: "published", images: [] } });
    expect(await deleteMark(ID)).toEqual({
      error: "Опубликованную марку удалить нельзя — сначала снимите её с публикации.",
    });
    expect(called("delete")).toBe(false);
  });

  it("черновик: строка и файлы фото удалены, переход к списку", async () => {
    queue.push({ data: { ...BEFORE.data, images: [{ storage_path: `marks/${ID}/a.webp` }] } }, { count: 1 });
    await deleteMark(ID);
    expect(called("delete")).toBe(true);
    expect(removed).toEqual([[`marks/${ID}/a.webp`]]);
    expect(redirect).toHaveBeenCalledWith("/admin/marks");
  });
});

describe("addMarkImage (Review Focus 3)", () => {
  const meta = {
    source: "commons",
    author: "Jane Doe",
    license: "CC BY-SA 4.0",
    source_page_url: "https://commons.wikimedia.org/wiki/File:X.jpg",
  };

  it("файл не из папки марки — отказ без записи", async () => {
    expect(await addMarkImage(ID, "items/x/a.webp", meta)).toEqual({ error: "Недопустимый путь файла" });
    expect(await addMarkImage(ID, `marks/${ID}/../a.webp`, meta)).toEqual({ error: "Недопустимый путь файла" });
    expect(calls).toEqual([]);
  });

  it("Commons без лицензии — ошибки у полей, без записи", async () => {
    const res = await addMarkImage(ID, `marks/${ID}/a.webp`, { source: "commons" });
    expect(res.fieldErrors).toMatchObject({ author: "Commons: укажите автора", license: "Commons: укажите лицензию" });
    expect(called("insert")).toBe(false);
  });

  it("принятое фото — в конец списка, с атрибуцией", async () => {
    queue.push(BEFORE, { count: 2 }, { data: { id: "img" } });
    expect(await addMarkImage(ID, `marks/${ID}/a.webp`, meta, { width: 800, height: 600 })).toEqual({ ok: true });
    expect(written("insert")).toMatchObject({
      mark_id: ID,
      storage_path: `marks/${ID}/a.webp`,
      source: "commons",
      license: "CC BY-SA 4.0",
      sort_order: 2,
      width: 800,
      height: 600,
    });
  });
});
