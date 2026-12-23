import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

/** Любой запрос к Supabase → db.result (цепочка методов любой длины); очередь — по одному ответу. */
const db = vi.hoisted(() => ({
  result: { data: null as unknown, error: null as unknown, count: undefined as number | undefined },
  queue: [] as { data: unknown; error: unknown; count?: number }[],
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.queue.shift() ?? db.result).then(ok)
            : () => query(),
      },
    );
  return { createClient: async () => ({ from: () => query(), rpc: () => query() }) };
});

const VERSION = "2026-12-15T12:30:01.123456+00:00";
const M1 = "60000000-0000-4000-8000-000000000001";
const X1 = "60000000-0000-4000-8000-000000000002";
const revalidated = () => revalidatePath.mock.calls.map((c) => c[0]);
const pinged = () => pingIndexNow.mock.calls.flatMap((c) => c[0] as string[]);

beforeEach(() => {
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  logError.mockClear();
  db.queue.length = 0;
});

describe("updateTaxonomyTerm — лендинг справочника", () => {
  it("мастер: новый и старый адрес и /brands ревалидируются до пинга IndexNow", async () => {
    db.result = { data: { slug: "faberge" }, error: null, count: 1 }; // slug до правки; запись задела 1 строку
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await updateTaxonomyTerm("makers", M1, { name_ru: "Фаберже", slug: "faberge-house" });
    expect(res).toEqual({ ok: true });
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/maker/faberge-house", "/maker/faberge", "/brands", "/catalog"]),
    );
    expect(pinged()).toContain("/maker/faberge-house");
    const lastRevalidate = Math.max(...revalidatePath.mock.invocationCallOrder);
    expect(lastRevalidate).toBeLessThan(pingIndexNow.mock.invocationCallOrder[0]);
  });

  it("материал: лендинга нет — каталог", async () => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("materials", X1, { name_ru: "Фарфор", slug: "farfor" });
    expect(revalidated()).toContain("/catalog");
    expect(pinged()).toEqual(["/catalog"]);
  });

  // Страница термина словаря показывает название материала или техники и ссылку /catalog?material=<slug>.
  it.each(["materials", "techniques"] as const)("%s: правка сбрасывает страницы словаря", async (table) => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm(table, X1, { name_ru: "Фарфор", slug: "farfor-2" });
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/slovar/[term]", "page");
  });

  it.each(["materials", "techniques"] as const)("%s: удаление сбрасывает страницы словаря", async (table) => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await deleteTaxonomyTerm(table, X1);
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/slovar/[term]", "page");
  });

  it("раздел: страницы словаря не трогает", async () => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("categories", X1, { name_ru: "Фарфор", slug: "farfor" });
    expect(revalidated()).not.toContain("/(storefront)/slovar/[term]");
  });
});

describe("IndexNow после правки предмета", () => {
  it("после массовой правки сообщает об общих страницах один раз", async () => {
    const item = {
      status: "in_stock",
      category: { slug: "farfor" },
      era: [{ slug: "modern" }],
      maker: { slug: "meissen", show_in_store: true },
    };
    db.queue.push({
      data: [
        { ...item, slug: "vaza" },
        { ...item, slug: "chasha", status: "sold", maker: [item.maker] },
      ],
      error: null,
    });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), [M1, X1]);
    expect(pingIndexNow).toHaveBeenCalledTimes(1);
    expect(pinged().sort()).toEqual([
      "/", "/catalog", "/item/vaza", "/item/chasha", "/category/farfor", "/era/modern", "/maker/meissen",
    ].sort());
    expect(Math.max(...revalidatePath.mock.invocationCallOrder)).toBeLessThan(pingIndexNow.mock.invocationCallOrder[0]);
  });

  it("скрытые и неподтверждённые мастера попадают только в сброс кеша", async () => {
    db.queue.push({
      data: [
        { slug: "vaza", status: "in_stock", maker: { slug: "hidden", show_in_store: false } },
        { slug: "chasha", status: "reserved", maker: [{ slug: "unknown" }] },
      ],
      error: null,
    });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), [M1, X1]);
    expect(revalidated()).toEqual(expect.arrayContaining(["/maker/hidden", "/maker/unknown"]));
    expect(pinged()).toEqual(["/", "/catalog", "/item/vaza", "/item/chasha"]);
  });

  it.each([
    ["draft", false],
    // Архив отвечает 308 на раздел: IndexNow сообщает и о перенаправленных адресах (E-24).
    ["archived", true],
    ["in_stock", true],
    ["reserved", true],
    ["sold", true],
  ] as const)("статус %s → адрес предмета в пинге: %s", async (status, pingItem) => {
    db.result = {
      data: [{
        slug: "vaza", status, category: { slug: "farfor" }, era: null,
        maker: { slug: "kuznetsov", show_in_store: true },
      }],
      error: null,
      count: 1,
    };
    const { setItemStatus } = await import("@/app/(admin)/admin/actions");
    db.queue.push({ data: "90000000-0000-4000-8000-000000000001", error: null });
    await setItemStatus("90000000-0000-4000-8000-000000000001", status, VERSION);
    // Страница предмета ревалидируется всегда (черновик должен перестать отдаваться).
    expect(revalidated()).toContain("/item/vaza");
    expect(revalidated()).toContain("/maker/kuznetsov");
    expect(pinged().includes("/item/vaza")).toBe(pingItem);
    const live = status !== "archived" && status !== "draft";
    expect(pinged().includes("/category/farfor")).toBe(live);
    expect(pinged().includes("/maker/kuznetsov")).toBe(live);
  });
});

describe("revalidateItems — предметы не прочитаны", () => {
  it("сбой чтения: лог, сброс по шаблонам с route group, IndexNow — только / и /catalog", async () => {
    db.queue.push({ data: null, error: { code: "57014", message: "timeout", details: "x" } });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), ["90000000-0000-4000-8000-000000000001"]);
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = logError.mock.calls[0];
    expect(message).toBe("revalidateItems failed");
    expect(ctx).toEqual({ scope: "revalidateItems", code: "57014" });
    expect(revalidatePath.mock.calls).toEqual(
      expect.arrayContaining([
        ["/"],
        ["/catalog"],
        ["/sections"],
        ["/sitemap.xml"],
        ["/(storefront)/item/[slug]", "page"],
        ["/(storefront)/category/[slug]", "page"],
        ["/(storefront)/era/[slug]", "page"],
        ["/(storefront)/maker/[slug]", "page"],
      ]),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/brands");
    expect(revalidatePath).toHaveBeenCalledWith("/collectors");
    expect(revalidatePath).toHaveBeenCalledTimes(10);
    expect(pingIndexNow.mock.calls).toEqual([[["/", "/catalog"]]]);
  });

  it("действие всё равно отвечает успехом: данные уже изменены", async () => {
    db.queue.push(
      { data: "90000000-0000-4000-8000-000000000001", error: null }, // RPC статуса
      { data: null, error: { code: "08006", message: "connection" } }, // чтение для ревалидации
    );
    const { setItemStatus } = await import("@/app/(admin)/admin/actions");
    expect(await setItemStatus("90000000-0000-4000-8000-000000000001", "sold", VERSION)).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/item/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/items");
  });

  it("успешное чтение — без лога", async () => {
    db.queue.push({ data: [], error: null });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), ["90000000-0000-4000-8000-000000000001"]);
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("revalidateItems — /brands", () => {
  it("предметы прочитаны — /brands ревалидируется (порядок мастеров и «Сейчас нет в наличии»)", async () => {
    db.queue.push({ data: [{ slug: "vaza", status: "sold", category: null, era: null, maker: null }], error: null });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), ["90000000-0000-4000-8000-000000000001"]);
    expect(revalidated()).toContain("/brands");
  });
});

describe("IndexNow: старый адрес предмета при смене slug (E-24)", () => {
  const ITEM = "90000000-0000-4000-8000-000000000001";
  const form = () => {
    const fd = new FormData();
    fd.set("id", ITEM);
    fd.set("expected_updated_at", VERSION);
    fd.set("title_ru", "Ваза фарфоровая");
    fd.set("slug", "vaza");
    fd.set("price_on_request", "on");
    return fd;
  };
  const row = (slug: string, status: string) => ({ slug, status, category: { slug: "farfor" }, era: null, maker: null });

  it("при правке цены и привязок уведомляет о новых страницах, прежним сбрасывает кеш", async () => {
    const fd = form();
    fd.delete("price_on_request");
    fd.set("price", "15000");
    fd.set("status", "in_stock");
    fd.set("category_id", X1);
    fd.set("maker_id", M1);
    db.queue.push(
      { data: { ...row("vaza", "in_stock"), category: { slug: "steklo" }, maker: { slug: "old" } }, error: null },
      { data: ITEM, error: null },
      { data: [{ ...row("vaza", "in_stock"), maker: { slug: "meissen", show_in_store: true } }], error: null },
    );
    const { saveItem } = await import("@/app/(admin)/admin/actions");
    expect(await saveItem({}, fd)).toEqual({ ok: true });
    expect(revalidated()).toEqual(expect.arrayContaining(["/maker/old", "/category/steklo"]));
    expect(pinged()).toEqual(["/", "/catalog", "/item/vaza", "/category/farfor", "/maker/meissen"]);
  });

  it.each(["in_stock", "reserved", "sold", "archived"])(
    "опубликованный (%s) переименован — в пинге и новый адрес, и старый (теперь 308)",
    async (status) => {
      db.queue.push(
        { data: { slug: "vaza-staraya", status }, error: null }, // предмет до сохранения
        { data: ITEM, error: null }, // save_item
        { data: [row("vaza", status === "archived" ? "archived" : "in_stock")], error: null }, // чтение для ревалидации
      );
      const { saveItem } = await import("@/app/(admin)/admin/actions");
      expect(await saveItem({}, form())).toEqual({ ok: true });
      expect(pinged()).toEqual(expect.arrayContaining(["/item/vaza", "/item/vaza-staraya"]));
    },
  );

  it("черновик переименован — старого адреса в пинге нет: на витрине его не было", async () => {
    db.queue.push(
      { data: { slug: "vaza-staraya", status: "draft" }, error: null },
      { data: ITEM, error: null },
      { data: [row("vaza", "draft")], error: null },
    );
    const { saveItem } = await import("@/app/(admin)/admin/actions");
    await saveItem({}, form());
    expect(pinged().filter((p) => p.startsWith("/item/"))).toEqual([]);
  });

  it("slug не менялся — адрес в пинге один раз", async () => {
    db.queue.push(
      { data: { slug: "vaza", status: "in_stock" }, error: null },
      { data: ITEM, error: null },
      { data: [row("vaza", "in_stock")], error: null },
    );
    const { saveItem } = await import("@/app/(admin)/admin/actions");
    await saveItem({}, form());
    expect(pinged().filter((p) => p === "/item/vaza")).toHaveLength(1);
    expect(pinged()).not.toContain("/item/vaza-staraya");
  });

  it("не прочитали предмет до сохранения — сохранение идёт, сбой в журнале (scope и код)", async () => {
    db.queue.push(
      { data: null, error: { code: "57014", message: "timeout" } },
      { data: ITEM, error: null },
      { data: [row("vaza", "in_stock")], error: null },
    );
    const { saveItem } = await import("@/app/(admin)/admin/actions");
    expect(await saveItem({}, form())).toEqual({ ok: true });
    // Своё сообщение: в журнале чтение до сохранения не путается с отказом самого сохранения.
    expect(logError).toHaveBeenCalledWith("saveItem prefetch failed", { scope: "saveItem", code: "57014" });
    expect(logError).not.toHaveBeenCalledWith("saveItem failed", expect.anything());
    expect(pinged()).toContain("/item/vaza");
  });
});

describe("справочник «разделы»: подвал на всех страницах (колонка «Разделы»)", () => {
  const C1 = "70000000-0000-4000-8000-000000000001";

  it("правка раздела — сброс layout витрины", async () => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await updateTaxonomyTerm("categories", C1, { name_ru: "Фарфор", slug: "farfor" })).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("удаление раздела — сброс layout витрины", async () => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await deleteTaxonomyTerm("categories", C1)).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("новый раздел — сброс layout витрины", async () => {
    db.result = { data: null, error: null, count: 1 };
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await createTaxonomyTerm("categories", { name_ru: "Часы", slug: "chasy" })).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("эпоха и мастер — layout не сбрасывается (в подвале их нет)", async () => {
    db.result = { data: { slug: "modern" }, error: null, count: 1 };
    const { updateTaxonomyTerm, createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("eras", C1, { name_ru: "Модерн", slug: "modern" });
    await updateTaxonomyTerm("makers", C1, { name_ru: "Мейсен", slug: "meissen" });
    await createTaxonomyTerm("eras", { name_ru: "Ампир", slug: "ampir" });
    expect(revalidatePath).not.toHaveBeenCalledWith("/", "layout");
  });
});
