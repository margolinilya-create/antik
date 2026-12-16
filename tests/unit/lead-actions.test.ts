import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Общие для всех семи действий заявок: журнал отказов вставки, ловушка для ботов, ошибка поиска предмета.
const h = vi.hoisted(() => ({
  sdk: vi.fn(),
  setCookie: vi.fn(),
  logError: vi.fn(),
  notifyNewInquiry: vi.fn(async () => {}),
  limited: vi.fn(async () => false),
  lookup: { data: null as unknown, error: null as unknown },
  insertError: null as unknown,
  inserts: [] as { table: string; row: Record<string, unknown> }[],
}));

vi.mock("@/lib/env", () => ({
  isSupabaseConfigured: true,
  env: { siteUrl: "https://reliqua.ru", supabaseUrl: "https://db.example", supabaseAnonKey: "anon" },
}));
vi.mock("@/lib/logger", () => ({ logError: h.logError }));
vi.mock("@/lib/notify", () => ({
  notifyNewInquiry: h.notifyNewInquiry,
}));
vi.mock("@/lib/ratelimit", () => ({ leadRateLimited: h.limited }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    getAll: () => [{ name: "session", value: "admin" }],
    set: h.setCookie,
  }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: h.sdk.mockImplementation(() => ({
    from: (table: string) => ({
      insert: async (row: Record<string, unknown>) => {
        h.inserts.push({ table, row });
        return { error: h.insertError };
      },
      select: () => {
        const q = {
          eq: () => q,
          in: async () => h.lookup,
          maybeSingle: async () => h.lookup,
          single: async () => h.lookup,
        };
        return q;
      },
    }),
  })),
}));

import {
  makeOffer,
  requestInfo,
  sellRequest,
  sourcingRequest,
  subscribeNewsletter,
  waitlistRequest,
} from "@/app/(storefront)/leads";
import { submitCartInquiry } from "@/app/(storefront)/cart/actions";
import { createClient } from "@/lib/supabase/server";

type Action = (prev: object, fd: FormData) => Promise<{ ok?: boolean; error?: string }>;

const NAME = "Секретнова Аграфена";
const PHONE = "+79991234567";
const RETRY = "Не удалось отправить заявку. Попробуйте ещё раз чуть позже.";

function contactForm(extra: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("customer_name", NAME);
  fd.set("phone", PHONE);
  fd.set("consent", "1");
  for (const [k, v] of Object.entries(extra)) fd.set(k, v);
  return fd;
}

interface Case {
  name: string;
  action: Action;
  scope: string;
  table: string;
  notification: string | null;
  form: () => FormData;
  lookup?: unknown;
}

const CASES: Case[] = [
  {
    name: "subscribeNewsletter",
    action: subscribeNewsletter as Action,
    scope: "subscribeNewsletter",
    table: "subscribers",
    notification: null,
    form: () => {
      const fd = new FormData();
      fd.set("email", "agrafena@example.com");
      fd.set("consent", "1");
      return fd;
    },
  },
  {
    name: "makeOffer",
    action: makeOffer as Action,
    scope: "makeOffer",
    table: "inquiries",
    notification: "offer",
    form: () => contactForm({ offer_amount: "50000", item_slug: "vaza" }),
    lookup: { id: "i1" },
  },
  {
    name: "sellRequest",
    action: sellRequest as Action,
    scope: "sellRequest",
    table: "inquiries",
    notification: "sell",
    form: () => contactForm(),
  },
  {
    name: "sourcingRequest",
    action: sourcingRequest as Action,
    scope: "sourcingRequest",
    table: "inquiries",
    notification: "sourcing",
    form: () => contactForm(),
  },
  {
    name: "requestInfo",
    action: requestInfo as Action,
    scope: "requestInfo",
    table: "inquiries",
    notification: "question",
    form: () => contactForm({ item_slug: "vaza" }),
    lookup: { id: "i1" },
  },
  {
    name: "waitlistRequest",
    action: waitlistRequest as Action,
    scope: "waitlistRequest",
    table: "inquiries",
    notification: "waitlist",
    form: () => contactForm({ item_slug: "vaza" }),
    lookup: { id: "i1", title_ru: "Ваза", status: "reserved" },
  },
  {
    name: "submitCartInquiry",
    action: submitCartInquiry as Action,
    scope: "submitCartInquiry",
    table: "inquiries",
    notification: "reserve",
    form: () => contactForm({ snapshot: JSON.stringify([{ slug: "vaza" }]) }),
    lookup: [
      { id: "i1", slug: "vaza", title_ru: "Ваза", price: null, price_on_request: true, status: "in_stock" },
    ],
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("RELIQUA_ENV", "test");
  vi.stubEnv("RELIQUA_INTAKE_KEY", undefined);
  h.limited.mockImplementation(async () => false);
  h.lookup = { data: null, error: null };
  h.insertError = null;
  h.inserts = [];
});

afterEach(() => vi.unstubAllEnvs());

function setLookup(c: Case) {
  h.lookup = { data: c.lookup ?? null, error: null };
}

describe.each(CASES)("$name", (c) => {
  it("использует anon без сессии, ключ остаётся в заголовке клиента", async () => {
    const key = "a0".repeat(32);
    vi.stubEnv("RELIQUA_ENV", "production");
    vi.stubEnv("RELIQUA_INTAKE_KEY", key);
    setLookup(c);
    const result = await c.action({}, c.form());
    expect(result).toEqual({ ok: true });
    expect(h.sdk).toHaveBeenCalledExactlyOnceWith("https://db.example", "anon", expect.any(Object));
    const options = h.sdk.mock.calls[0][2];
    expect(options.global.headers).toEqual({ "x-reliqua-intake": key });
    expect(options.cookies.getAll()).toEqual([]);
    options.cookies.setAll([{ name: "session", value: "" }]);
    expect(h.setCookie).not.toHaveBeenCalled();
    expect(JSON.stringify([result, h.inserts, h.logError.mock.calls])).not.toContain(key);
  });

  it("без ключа в production или при превышении лимита не обращается к БД", async () => {
    vi.stubEnv("RELIQUA_ENV", "production");
    expect(await c.action({}, c.form())).toMatchObject({ error: RETRY, values: { consent: true } });
    vi.stubEnv("RELIQUA_INTAKE_KEY", "a".repeat(64));
    h.limited.mockResolvedValueOnce(true);
    expect(await c.action({}, c.form())).toMatchObject({ error: "Слишком много обращений. Попробуйте позже." });
    expect(h.sdk).not.toHaveBeenCalled();
    expect(h.notifyNewInquiry).not.toHaveBeenCalled();
  });

  it("после записи только тип заявки, подписка без уведомления", async () => {
    setLookup(c);
    expect(await c.action({}, c.form())).toEqual({ ok: true });
    expect(h.inserts).toHaveLength(1);
    expect(h.sdk.mock.calls[0][2].global.headers["x-reliqua-intake"]).toBe("1".repeat(64));
    if (c.notification) {
      expect(h.notifyNewInquiry).toHaveBeenCalledExactlyOnceWith(c.notification);
      expect(h.inserts[0].row.type).toBe(c.notification);
    } else {
      expect(h.notifyNewInquiry).not.toHaveBeenCalled();
    }
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("отказ вставки пишется в журнал один раз: только scope и code", async () => {
    setLookup(c);
    h.insertError = {
      code: "42501",
      message: `new row violates policy for ${NAME}`,
      details: `Failing row contains (${NAME}, ${PHONE})`,
      hint: "agrafena@example.com",
    };
    const res = await c.action({}, c.form());
    expect(res.ok).toBeUndefined();
    expect(res.error).toBeTruthy();
    expect(h.logError).toHaveBeenCalledTimes(1);
    const [text, ctx] = h.logError.mock.calls[0] as unknown as [string, unknown];
    expect(typeof text).toBe("string");
    expect(ctx).toEqual({ scope: c.scope, code: "42501" });
    const dump = JSON.stringify(h.logError.mock.calls);
    for (const secret of [NAME, PHONE, "agrafena", "vaza", "violates", "Failing row"]) {
      expect(dump).not.toContain(secret);
    }
    expect(h.notifyNewInquiry).not.toHaveBeenCalled();
  });

  it("ловушка заполнена: успех, без вставки, уведомления и лимитера, одна запись honeypot", async () => {
    setLookup(c);
    const fd = c.form();
    fd.set("extra_info", "http://spam.example");
    expect(await c.action({}, fd)).toEqual({ ok: true });
    expect(h.inserts).toHaveLength(0);
    expect(h.notifyNewInquiry).not.toHaveBeenCalled();
    expect(h.limited).not.toHaveBeenCalled();
    expect(h.logError).toHaveBeenCalledTimes(1);
    const [text, ctx] = h.logError.mock.calls[0] as unknown as [string, unknown];
    expect(typeof text).toBe("string");
    expect(ctx).toEqual({ scope: "honeypot", code: null });
    expect(JSON.stringify(h.logError.mock.calls)).not.toContain("spam.example");
  });

  it("ловушка пустая — поведение прежнее", async () => {
    setLookup(c);
    const fd = c.form();
    fd.set("extra_info", "");
    expect(await c.action({}, fd)).toEqual({ ok: true });
    expect(h.inserts).toHaveLength(1);
    expect(h.limited).toHaveBeenCalledTimes(1);
  });
});

describe("ключ приёма заявок", () => {
  it.each(["1".repeat(64), "A".repeat(64), "b".repeat(63), "d".repeat(65), "c".repeat(64) + " "])(
    "неверный или тестовый ключ в production отклоняется без раскрытия значения (%#)",
    async (key) => {
      vi.stubEnv("RELIQUA_ENV", "production");
      vi.stubEnv("RELIQUA_INTAKE_KEY", key);
      const result = await sellRequest({}, contactForm());
      expect(result.error).toBe(RETRY);
      expect(h.sdk).not.toHaveBeenCalled();
      expect(JSON.stringify([result, h.logError.mock.calls])).not.toContain(key);
    },
  );

  it("обычный клиент получает сессию без заголовка формы", async () => {
    vi.stubEnv("RELIQUA_INTAKE_KEY", "e".repeat(64));
    await createClient();
    const options = h.sdk.mock.calls[0][2];
    expect(options.global).toBeUndefined();
    expect(options.cookies.getAll()).toEqual([{ name: "session", value: "admin" }]);
  });
});

describe("ловушка из одних пробелов — всё равно бот", () => {
  it.each(CASES)("$name", async (c) => {
    setLookup(c);
    const fd = c.form();
    fd.set("extra_info", " ");
    expect(await c.action({}, fd)).toEqual({ ok: true });
    expect(h.inserts).toHaveLength(0);
    expect(h.limited).not.toHaveBeenCalled();
    expect(h.logError.mock.calls[0][1]).toEqual({ scope: "honeypot", code: null });
  });
});

describe("подписка: повторный адрес — не отказ", () => {
  it("23505 считается успехом и не пишется в журнал, уведомления нет", async () => {
    h.insertError = { code: "23505", message: "duplicate key value" };
    expect(await subscribeNewsletter({}, CASES[0].form())).toEqual({ ok: true });
    expect(h.logError).not.toHaveBeenCalled();
    expect(h.notifyNewInquiry).not.toHaveBeenCalled();
  });
});

describe("ловушка стоит до проверок формы", () => {
  it("бот без имени и согласия тоже получает успех, а не ошибку проверки", async () => {
    const fd = new FormData();
    fd.set("extra_info", "x");
    expect(await sellRequest({}, fd)).toEqual({ ok: true });
    expect(h.logError).toHaveBeenCalledTimes(1);
  });
});

describe("корзина и лист ожидания: сбой поиска предмета", () => {
  const dbError = { code: "57014", message: `timeout for ${NAME}`, details: "vaza" };

  it.each([CASES[6], CASES[5]])("$name: текст повтора, без вставки и уведомления, в журнале scope и code", async (c) => {
    h.lookup = { data: null, error: dbError };
    expect(await c.action({}, c.form())).toEqual({ error: RETRY, values: expect.any(Object) });
    expect(h.inserts).toHaveLength(0);
    expect(h.notifyNewInquiry).not.toHaveBeenCalled();
    expect(h.logError).toHaveBeenCalledTimes(1);
    const [, ctx] = h.logError.mock.calls[0] as unknown as [string, unknown];
    expect(ctx).toEqual({ scope: c.scope, code: "57014" });
    expect(JSON.stringify(h.logError.mock.calls)).not.toContain(NAME);
  });

  it("корзина: ошибка без кода — code null", async () => {
    h.lookup = { data: null, error: { message: "fetch failed" } };
    await submitCartInquiry({}, CASES[6].form());
    expect(h.logError.mock.calls[0][1]).toEqual({ scope: "submitCartInquiry", code: null });
  });

  it("лист ожидания: удачный поиск без строки — прежний текст «Предмет недоступен.»", async () => {
    h.lookup = { data: null, error: null };
    expect(await waitlistRequest({}, CASES[5].form())).toEqual({ error: "Предмет недоступен.", values: expect.any(Object) });
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("корзина: удачный поиск без строк — прежний текст «Выбранные предметы недоступны.»", async () => {
    h.lookup = { data: [], error: null };
    expect(await submitCartInquiry({}, CASES[6].form())).toEqual({
      error: "Выбранные предметы недоступны.",
      values: expect.any(Object),
    });
    expect(h.logError).not.toHaveBeenCalled();
  });
});

describe("предложение и запрос фото: сбой поиска предмета не блокирует заявку", () => {
  const dbError = { code: "57014", message: "canceling statement", details: `row ${NAME}` };

  it.each([CASES[1], CASES[4]])("$name: заявка сохранена и отправлена, ошибка в журнале, slug остаётся в заявке", async (c) => {
    h.lookup = { data: null, error: dbError };
    expect(await c.action({}, c.form())).toEqual({ ok: true });
    expect(h.inserts).toHaveLength(1);
    const row = h.inserts[0].row;
    expect(row.item_id).toBeNull();
    // Без item_id предмет опознаётся по slug в тексте заявки, который видит владелец в инбоксе.
    expect(String(row.message_ru)).toContain("vaza");
    expect(h.notifyNewInquiry).toHaveBeenCalledExactlyOnceWith(c.notification);
    expect(h.logError).toHaveBeenCalledTimes(1);
    expect(h.logError.mock.calls[0][1]).toEqual({ scope: c.scope, code: "57014" });
    expect(JSON.stringify(h.logError.mock.calls)).not.toContain("vaza");
  });

  it.each([CASES[1], CASES[4]])("$name: предмета нет (не ошибка) — не логируется", async (c) => {
    h.lookup = { data: null, error: null };
    expect(await c.action({}, c.form())).toEqual({ ok: true });
    expect(h.logError).not.toHaveBeenCalled();
  });

  it.each([CASES[1], CASES[4]])("$name: предмет найден — item_id проставлен, сообщение без служебной приписки", async (c) => {
    h.lookup = { data: { id: "item-1" }, error: null };
    await c.action({}, c.form());
    expect(h.inserts[0].row.item_id).toBe("item-1");
    expect(String(h.inserts[0].row.message_ru ?? "")).not.toContain("vaza");
  });

  it.each([CASES[1], CASES[4]])("$name: длинный slug при сбое поиска обрезается в заявке до 200 символов", async (c) => {
    h.lookup = { data: null, error: { code: "57014" } };
    const fd = c.form();
    fd.set("item_slug", "x".repeat(500));
    await c.action({}, fd);
    const note = String(h.inserts[0].row.message_ru).match(/Предмет \(slug\): (x+)/);
    expect(note?.[1]).toHaveLength(200);
  });
});

// ── W2-P: форма не теряет ввод (B-01), ошибка привязана к полю (B-05), лимиты и очистка ──

describe.each(CASES)("$name: ошибка проверки возвращает введённое и поле ошибки (B-01, B-05)", (c) => {
  it("ошибка в поле: текст по-русски, поле, введённые значения и согласие", async () => {
    setLookup(c);
    const fd = c.form();
    const field = c.name === "subscribeNewsletter" ? "email" : "phone";
    fd.set(field, "abc");
    fd.set("message_ru", "Хочу узнать подробнее");
    const res = await c.action({}, fd);
    expect(res.ok).toBeUndefined();
    expect(res).toMatchObject({ field, values: { [field]: "abc", consent: true } });
    expect(res.error).toMatch(/[А-Яа-я]/);
    if (c.name !== "subscribeNewsletter") {
      expect(res).toMatchObject({ values: { customer_name: NAME, message_ru: "Хочу узнать подробнее" } });
    }
    expect(h.inserts).toHaveLength(0);
  });

  it.each([null, "on", "true"])("согласие %s вместо 1: ошибка поля до лимитера и БД", async (value) => {
    setLookup(c);
    const fd = c.form();
    if (value === null) fd.delete("consent");
    else fd.set("consent", value);
    const res = await c.action({}, fd);
    expect(res).toMatchObject({
      error: "Подтвердите согласие на обработку персональных данных",
      field: "consent",
      values: { consent: false },
    });
    expect(h.inserts).toHaveLength(0);
    expect(h.limited).not.toHaveBeenCalled();
    expect(h.sdk).not.toHaveBeenCalled();
  });

  it("отказ БД: введённое тоже возвращается — посетитель повторит, не набирая заново", async () => {
    setLookup(c);
    h.insertError = { code: "08006", message: "connection failure" };
    const res = await c.action({}, c.form());
    expect(res.error).toBeTruthy();
    expect(res).toMatchObject({ values: { consent: true } });
    expect((res as { field?: string }).field).toBeUndefined();
  });

  it("эхо введённого ограничено: огромное поле не уходит обратно целиком", async () => {
    setLookup(c);
    const fd = c.form();
    fd.set("message_ru", "я".repeat(50_000));
    fd.set(c.name === "subscribeNewsletter" ? "email" : "customer_name", "x".repeat(50_000));
    const res = (await c.action({}, fd)) as { values?: Record<string, string> };
    for (const v of Object.values(res.values ?? {})) {
      if (typeof v === "string") expect(v.length).toBeLessThanOrEqual(5000);
    }
  });
});

describe("управляющие символы не доходят до БД (B-11)", () => {
  it.each(CASES.slice(1))("$name: NUL и C0 вырезаны из текста заявки", async (c) => {
    setLookup(c);
    const fd = c.form();
    fd.set("customer_name", "Агра\u0000фена");
    fd.set("message_ru", "a\u0000b\u0007c");
    expect(await c.action({}, fd)).toEqual({ ok: true });
    const row = h.inserts[0].row;
    expect(row.customer_name).toBe("Аграфена");
    expect(String(row.message_ru)).toContain("abc");
    expect(JSON.stringify(row)).not.toMatch(/\\u000[0-7]/);
  });
});

describe("предложение цены: сумма (D-07)", () => {
  it.each([
    ["10000000000", "Сумма: не больше 9 999 999 999"],
    ["0.001", "Укажите сумму предложения"],
    ["abc", "Укажите сумму предложения"],
  ])("%s — «%s» у поля суммы, без вставки и без журнала", async (raw, error) => {
    setLookup(CASES[1]);
    const res = await makeOffer({}, contactForm({ offer_amount: raw, item_slug: "vaza" }));
    expect(res).toMatchObject({ error, field: "offer_amount", values: { offer_amount: raw } });
    expect(h.inserts).toHaveLength(0);
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("9 999 999 999 проходит и пишется как есть", async () => {
    setLookup(CASES[1]);
    expect(await makeOffer({}, contactForm({ offer_amount: "9 999 999 999", item_slug: "vaza" }))).toEqual({ ok: true });
    expect(h.inserts[0].row.offer_amount).toBe(9_999_999_999);
  });
});

describe("подписка: источник из белого списка (D-08)", () => {
  it.each([
    ["footer", "footer"],
    ["home", "home"],
    ["x".repeat(300), "site"],
    ["<script>", "site"],
  ])("source=%s → %s, подписка проходит", async (source, stored) => {
    const fd = CASES[0].form();
    fd.set("source", source);
    expect(await subscribeNewsletter({}, fd)).toEqual({ ok: true });
    expect(h.inserts[0].row.source).toBe(stored);
  });
});

describe("корзина: недоступные предметы названы и когда в наличии нет ни одного (B-10)", () => {
  const cart = (rows: unknown[]) => {
    h.lookup = { data: rows, error: null };
    return contactForm({ snapshot: JSON.stringify(rows.map((r) => ({ slug: (r as { slug: string }).slug }))) });
  };
  const row = (slug: string, title: string, status: string) => ({
    id: `id-${slug}`,
    slug,
    title_ru: title,
    price: null,
    price_on_request: true,
    status,
  });

  it("все в резерве или проданы — названы по имени", async () => {
    const res = await submitCartInquiry(
      {},
      cart([row("lev", "«Лев» Bing & Grøndahl", "reserved"), row("vaza", "Ваза", "sold")]),
    );
    expect(res.error).toBe("Предметы уже в резерве или проданы: «Лев» Bing & Grøndahl, Ваза. Уберите их из корзины.");
    expect(h.inserts).toHaveLength(0);
  });

  it("часть недоступна — прежний текст «Некоторые предметы…»", async () => {
    const res = await submitCartInquiry({}, cart([row("lev", "Лев", "reserved"), row("vaza", "Ваза", "in_stock")]));
    expect(res.error).toBe("Некоторые предметы уже в резерве или проданы: Лев. Уберите их из корзины.");
  });
});
