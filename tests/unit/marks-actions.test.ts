import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pngFixture } from "./diagram-png-fixture";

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
const uploaded = vi.hoisted(() => [] as { path: string; opts: unknown; bytes: unknown }[]);
const uploadError = vi.hoisted(() => ({ value: null as unknown }));
const commons = vi.hoisted(() => ({ file: null as unknown, download: null as unknown }));
vi.mock("@/lib/reference/commons", async (orig) => ({
  ...(await orig<typeof import("@/lib/reference/commons")>()),
  fetchCommonsFile: vi.fn(async () => commons.file),
  downloadCommonsImage: vi.fn(async () => commons.download),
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
          upload: async (path: string, bytes: unknown, opts: unknown) => (
            uploaded.push({ path, opts, bytes }), { data: uploadError.value ? null : { path }, error: uploadError.value }
          ),
        }),
      },
    }),
  };
});

import {
  addMarkDiagram, addMarkImage, deleteMark, importCommonsImage, publishMark, saveMark, updateMarkImage,
} from "@/app/(admin)/admin/marks/actions";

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
  uploaded.length = 0;
  uploadError.value = null;
  commons.file = null;
  commons.download = null;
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

describe("addMarkDiagram", () => {
  const sourceId = "d1000000-0000-4000-8000-000000000001";
  const url = "https://museum.example/collection/1";
  const source = { data: { source: { url } } };
  const bytes = pngFixture();
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const path = `marks/${ID}/reliqua-diagram-${hash}.png`;
  const input = (values: Record<string, string> = {}) => {
    const fd = form({
      kind: "diagram", alt_ru: "Скрещённые мечи", confirmed: "on", source_id: sourceId,
      source_page_url: "https://other.example/", storage_path: "items/1/photo.webp", ...values,
    });
    fd.set("file", new File([bytes], "other.png", { type: "image/png" }));
    return fd;
  };

  it.each([["diagram", "Схема клейма"], ["reading", "По описанию"]])(
    "пишет оригинал %s по хешу без замены, с подписью и проверенным источником",
    async (kind, label) => {
      queue.push({ data: { ...BEFORE.data, status: "published" } }, source, {}, { count: 2 }, { data: { id: "img" } });
      expect(await addMarkDiagram(ID, input({ kind }))).toEqual({ ok: true });
      const expected = path.replace("diagram", kind);
      expect(uploaded).toEqual([{ path: expected, bytes, opts: { contentType: "image/png", upsert: false, cacheControl: "31536000" } }]);
      expect(calls).toContainEqual(["from", ["mark_sources"]]);
      expect(calls).toContainEqual(["eq", ["source_id", sourceId]]);
      expect(calls).toContainEqual(["eq", ["mark_id", ID]]);
      expect(written("insert")).toMatchObject({
        mark_id: ID, source: "own_upload", storage_path: expected, width: 300, height: 256,
        author: "RELIQUA", alt_ru: `${label} · RELIQUA — Скрещённые мечи`, source_page_url: url,
      });
      expect(written("insert")?.sort_order).toBeGreaterThan(2);
      expect(called("update") || called("delete")).toBe(false);
      expect(removed).toEqual([]);
      expect(revalidatePath).toHaveBeenCalledWith("/marki/meissen/mechi");
      expect(revalidatePath).toHaveBeenCalledWith("/marki/meissen");
    },
  );

  it("доступ и идентификатор проверяются до обращения к базе", async () => {
    expect(await addMarkDiagram("нет", input())).toHaveProperty("error");
    auth.denied = true;
    expect(await addMarkDiagram(ID, input())).toEqual({ error: "Нет доступа" });
    expect(calls).toEqual([]);
    expect(uploaded).toEqual([]);
  });

  it.each([
    ["kind", "photo"], ["alt_ru", "  "], ["alt_ru", "По описанию · RELIQUA — Надпись"],
    ["alt_ru", "а".repeat(276)], ["confirmed", "yes"], ["source_id", "x"],
  ])("проверяет поле %s", async (key, value) => {
    expect((await addMarkDiagram(ID, input({ [key]: value }))).fieldErrors?.[key]).toBeTruthy();
    expect(calls).toEqual([]);
    expect(uploaded).toEqual([]);
  });

  it.each([null, "http://museum.example", "https://user:pass@museum.example", "https:///museum.example", "https://mu seum.example"])(
    "у марки нет связи либо источник непригоден (%s)", async (bad) => {
      queue.push(BEFORE, { data: bad ? { source: { url: bad } } : null });
      expect((await addMarkDiagram(ID, input())).fieldErrors?.source_id).toBeTruthy();
      expect(uploaded).toEqual([]);
    },
  );

  it("тип и расширение сами по себе не подтверждают PNG", async () => {
    queue.push(BEFORE, source);
    const fd = input();
    fd.set("file", new File(["<svg/>"], "fake.png", { type: "image/png" }));
    expect((await addMarkDiagram(ID, fd)).fieldErrors?.file).toBeTruthy();
    expect(uploaded).toEqual([]);
  });

  it("проверяет повторы обоих видов, при отказе хранилища старый файл не удаляет", async () => {
    queue.push(BEFORE, source, { data: { id: "img" } });
    expect((await addMarkDiagram(ID, input())).fieldErrors?.file).toBeTruthy();
    expect(calls).toContainEqual(["in", ["storage_path", [path, path.replace("diagram", "reading")]]]);
    expect(uploaded).toEqual([]);
    queue.push(BEFORE, source, {});
    uploadError.value = { statusCode: "409", message: "duplicate" };
    expect((await addMarkDiagram(ID, input())).error).toBeTruthy();
    expect(removed).toEqual([]);
    expect(called("insert")).toBe(false);
  });

  it("при отказе базы удаляет только свой файл, при потере ответа сохраняет привязанный", async () => {
    const denied = { error: { code: "42501" } };
    queue.push(BEFORE, source, {}, { count: 2 }, denied, {});
    expect((await addMarkDiagram(ID, input())).error).toBeTruthy();
    expect(removed).toEqual([[path]]);
    expect(revalidatePath).not.toHaveBeenCalled();
    queue.push(BEFORE, source, {}, { count: 2 }, denied, { data: { id: "img" } });
    expect(await addMarkDiagram(ID, input())).toEqual({ ok: true });
    expect(removed).toEqual([[path]]);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("обход обычной формой запрещён, при правке схемы обновляется только описание", async () => {
    const alt_ru = "Схема клейма · RELIQUA — Мечи";
    const meta = { source: "own_upload", author: "Другой", source_page_url: "https://other.example", alt_ru };
    expect(await addMarkImage(ID, path, meta)).toHaveProperty("error");
    expect(calls).toEqual([]);
    queue.push({ data: { storage_path: path } }, { data: [{ mark_id: ID }] }, BEFORE);
    expect(await updateMarkImage(ID, meta)).toEqual({ ok: true });
    expect(written("update")).toEqual({ alt_ru });
  });

  it("обычное фото по-прежнему допускает правку авторства и ссылки", async () => {
    const meta = { source: "own_upload", author: "Автор", source_page_url: url };
    queue.push({ data: { storage_path: `marks/${ID}/photo.webp` } }, { data: [{ mark_id: ID }] }, BEFORE);
    expect(await updateMarkImage(ID, meta)).toEqual({ ok: true });
    expect(written("update")).toMatchObject(meta);
  });
});

describe("importCommonsImage", () => {
  const FILE = {
    ok: true,
    file: {
      downloadUrl: "https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:X.jpg",
      width: 1920,
      height: 1280,
      author: "Jens Mohr / Hallwylska museet",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  };
  const DOWNLOAD = { ok: true, bytes: new Uint8Array(5), contentType: "image/jpeg", ext: "jpg" };

  it("ссылка не на файл Commons — ошибка у поля, без запросов", async () => {
    const res = await importCommonsImage(ID, { url: "https://example.com/a.jpg", alt_ru: "" });
    expect(res.fieldErrors).toEqual({ commons_url: "Ссылка: страница файла на commons.wikimedia.org" });
    expect(calls).toEqual([]);
    expect(uploaded).toEqual([]);
  });

  it("нет доступа и чужой id — отказ без загрузки", async () => {
    expect(await importCommonsImage("x", { url: "File:X.jpg" })).toEqual({ error: "Марка не найдена — обновите страницу." });
    auth.denied = true;
    expect(await importCommonsImage(ID, { url: "File:X.jpg" })).toEqual({ error: "Нет доступа" });
    expect(uploaded).toEqual([]);
  });

  it("ошибка Commons — её текст, без загрузки", async () => {
    queue.push(BEFORE);
    commons.file = { ok: false, error: "Файл на Commons не найден — проверьте ссылку" };
    expect(await importCommonsImage(ID, { url: "File:X.jpg" })).toEqual({ error: "Файл на Commons не найден — проверьте ссылку" });
    expect(uploaded).toEqual([]);
    expect(called("insert")).toBe(false);
  });

  it("принятый файл — в папку марки, строка с автором и лицензией Commons, в конец списка", async () => {
    queue.push(BEFORE, { count: 1 }, { data: { id: "img" } });
    commons.file = FILE;
    commons.download = DOWNLOAD;
    const res = await importCommonsImage(ID, { url: "https://commons.wikimedia.org/wiki/File:X.jpg", alt_ru: "Мечи на донце" });
    expect(res).toEqual({ ok: true });
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0].path).toMatch(new RegExp(`^marks/${ID}/commons-[0-9a-f-]{36}\\.jpg$`));
    expect(uploaded[0].opts).toMatchObject({ contentType: "image/jpeg", upsert: false });
    expect(written("insert")).toMatchObject({
      mark_id: ID,
      storage_path: uploaded[0].path,
      source: "commons",
      alt_ru: "Мечи на донце",
      author: "Jens Mohr / Hallwylska museet",
      license: "CC BY-SA 3.0",
      license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      source_page_url: "https://commons.wikimedia.org/wiki/File:X.jpg",
      width: 1920,
      height: 1280,
      sort_order: 1,
    });
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("строка не записалась — загруженный файл удаляется", async () => {
    queue.push(BEFORE, { count: 0 }, { error: { code: "42501" } });
    commons.file = FILE;
    commons.download = DOWNLOAD;
    const res = await importCommonsImage(ID, { url: "File:X.jpg" });
    expect(res.error).toBeTruthy();
    expect(removed).toEqual([[uploaded[0].path]]);
  });

  it("хранилище не приняло файл — ошибка, строки нет", async () => {
    queue.push(BEFORE);
    commons.file = FILE;
    commons.download = DOWNLOAD;
    uploadError.value = { statusCode: "403", message: "denied" };
    const res = await importCommonsImage(ID, { url: "File:X.jpg" });
    expect(res).toEqual({ error: "Не удалось сохранить файл в хранилище — попробуйте ещё раз" });
    expect(called("insert")).toBe(false);
  });
});
