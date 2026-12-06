import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { ensureAdmin: async () => admin, ensureOwner: async () => admin, getAdminUser: async () => admin };
});

const ID = "80000000-0000-4000-8000-000000000001";
const calls = vi.hoisted(() => [] as [string, unknown[]][]);
/** Ответы по очереди: сначала «как было» (select), затем результат записи. */
const queue = vi.hoisted(() => [] as { data: unknown; error: unknown }[]);
const removed = vi.hoisted(() => [] as string[][]);
/** Ответ remove(); null — успех: возвращаются удалённые объекты. */
const removeResult = vi.hoisted(() => ({ value: null as { data: unknown; error: unknown } | null }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(queue.shift() ?? { data: null, error: null }).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return {
    createClient: async () => ({
      from: () => query(),
      storage: {
        from: () => ({
          remove: async (paths: string[]) => (
            removed.push(paths), removeResult.value ?? { data: paths.map((name) => ({ name })), error: null }
          ),
        }),
      },
    }),
  };
});

import { saveJournalPost, setJournalCover } from "@/app/(admin)/admin/journal/actions";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const written = (method: "insert" | "update") =>
  calls.find(([n]) => n === method)?.[1][0] as Record<string, unknown> | undefined;

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  removed.length = 0;
  removeResult.value = null;
  logError.mockClear();
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  redirect.mockClear();
});

describe("saveJournalPost", () => {
  it("новая статья-черновик: slug из заголовка, published_at = null, переход в редактор", async () => {
    queue.push({ data: { id: ID }, error: null });
    await saveJournalPost({}, form({ title_ru: "Клейма на серебре", body_ru: "Текст" }));
    // slugify (cyrillic-to-translit-js) пишет «й» как «i»: «Клейма» → «kleima».
    expect(written("insert")).toMatchObject({ slug: "kleima-na-serebre", published_at: null, body_ru: "Текст" });
    expect(pingIndexNow).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(`/admin/journal/${ID}/edit`);
  });

  it("публикация черновика: дата ставится, витрина и IndexNow узнают", async () => {
    queue.push({ data: { slug: "kleyma", published_at: null }, error: null }, { data: { id: ID }, error: null });
    const res = await saveJournalPost({}, form({ id: ID, title_ru: "Клейма", slug: "kleyma", publish: "on" }));
    expect(res).toEqual({ ok: true });
    expect(typeof written("update")?.published_at).toBe("string");
    expect(revalidatePath).toHaveBeenCalledWith("/journal/kleyma");
    expect(pingIndexNow).toHaveBeenCalledWith(["/journal", "/journal/kleyma"]);
  });

  it("правка опубликованной не сдвигает дату", async () => {
    queue.push({ data: { slug: "kleyma", published_at: "2026-01-01T00:00:00Z" }, error: null }, { data: { id: ID }, error: null });
    await saveJournalPost({}, form({ id: ID, title_ru: "Клейма", slug: "kleyma", publish: "on" }));
    expect(written("update")?.published_at).toBe("2026-01-01T00:00:00Z");
  });

  it("правка с пустым адресом оставляет прежний slug", async () => {
    queue.push({ data: { slug: "kleyma", published_at: "2026-01-01T00:00:00Z" }, error: null }, { data: { id: ID }, error: null });
    await saveJournalPost({}, form({ id: ID, title_ru: "Совсем другой заголовок", slug: "", publish: "on" }));
    expect(written("update")?.slug).toBe("kleyma");
  });

  it("занятый адрес — понятная ошибка", async () => {
    queue.push({ data: null, error: { code: "23505" } });
    const res = await saveJournalPost({}, form({ title_ru: "Клейма", slug: "kleyma" }));
    expect(res.error).toMatch(/адрес/);
  });

  it("чужой id — отказ без записи", async () => {
    const res = await saveJournalPost({}, form({ id: "1 or 1=1", title_ru: "Клейма" }));
    expect(res.error).toBeTruthy();
    expect(written("update")).toBeUndefined();
  });
});

describe("setJournalCover", () => {
  it("путь только из папки этой статьи", async () => {
    const res = await setJournalCover(ID, "items/other/a.webp");
    expect(res.error).toBeTruthy();
    expect(written("update")).toBeUndefined();
  });

  it("новая обложка: запись пути, старый файл статьи удаляется", async () => {
    queue.push(
      { data: { slug: "kleyma", published_at: "2026-01-01T00:00:00Z", cover_path: `journal/${ID}/old.webp` }, error: null },
      { data: null, error: null },
    );
    expect(await setJournalCover(ID, `journal/${ID}/new.webp`)).toEqual({ ok: true });
    expect(written("update")).toEqual({ cover_path: `journal/${ID}/new.webp` });
    expect(removed).toEqual([[`journal/${ID}/old.webp`]]);
    expect(revalidatePath).toHaveBeenCalledWith("/journal/kleyma");
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    ["ошибка Storage", { data: null, error: { message: "boom" } }],
    ["пустой ответ", { data: [], error: null }],
  ])("старый файл не удалён (%s) — в лог, смена обложки остаётся успешной", async (_n, result) => {
    queue.push(
      { data: { slug: "kleyma", published_at: null, cover_path: `journal/${ID}/old.webp` }, error: null },
      { data: null, error: null },
    );
    removeResult.value = result;
    expect(await setJournalCover(ID, `journal/${ID}/new.webp`)).toEqual({ ok: true });
    expect(logError).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: "setJournalCover", paths: [`journal/${ID}/old.webp`] }),
    );
  });
});
