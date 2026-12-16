import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAttribution, describeAttribution } from "@/lib/attribution";
import { parseAttributionCookie, parseStoredAttribution } from "@/lib/attribution-schema";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));

const now = new Date("2026-12-06T10:00:00Z");

describe("buildAttribution", () => {
  it("забирает метки, домен реферера и страницу входа", () => {
    const a = buildAttribution(
      new URL("https://reliqua.ru/item/vaza?utm_source=yandex&utm_medium=cpc&utm_campaign=vazy&yclid=123&foo=bar"),
      "https://yandex.ru/search/?text=ваза",
      now,
    );
    expect(a).toEqual({
      utm_source: "yandex", utm_medium: "cpc", utm_campaign: "vazy", yclid: "123",
      ref: "yandex.ru", landing: "/item/vaza", ts: "2026-12-06T10:00:00.000Z",
    });
  });
  it("обрезает длинные значения до 200 символов и не берёт свой домен как реферер", () => {
    const a = buildAttribution(new URL(`https://reliqua.ru/?utm_source=${"x".repeat(500)}`), "https://reliqua.ru/catalog", now);
    expect(a.utm_source).toHaveLength(200);
    expect(a.ref).toBeUndefined();
  });
});

describe("parseAttributionCookie", () => {
  it("мусор и пустое → null", () => {
    expect(parseAttributionCookie(undefined)).toBeNull();
    expect(parseAttributionCookie("%%%")).toBeNull();
    expect(parseAttributionCookie(encodeURIComponent("[1]"))).toBeNull();
  });
  it("валидная кука", () => {
    const raw = encodeURIComponent(JSON.stringify({ utm_source: "vk", landing: "/", ts: now.toISOString() }));
    expect(parseAttributionCookie(raw)).toMatchObject({ utm_source: "vk" });
  });
  it("уже декодированная строка JSON (так отдаёт cookies() в Next)", () => {
    const raw = JSON.stringify({ utm_source: "vk", landing: "/", ts: now.toISOString() });
    expect(parseAttributionCookie(raw)).toMatchObject({ utm_source: "vk" });
  });
  it("метка с «%» переживает encode → decode (как в Next) → parse", () => {
    const a = buildAttribution(new URL("https://reliqua.ru/?utm_campaign=50%25off"), "", now);
    expect(a.utm_campaign).toBe("50%off");
    const decodedByNext = decodeURIComponent(encodeURIComponent(JSON.stringify(a)));
    expect(parseAttributionCookie(decodedByNext)).toMatchObject({ utm_campaign: "50%off" });
  });
});

describe("describeAttribution", () => {
  it("коротко для заявки и Telegram", () => {
    expect(describeAttribution({ utm_source: "yandex", utm_medium: "cpc", utm_campaign: "vazy", landing: "/", ts: "" }))
      .toBe("yandex / cpc / vazy");
    expect(describeAttribution({ ref: "vk.com", landing: "/item/a", ts: "" })).toBe("vk.com → /item/a");
    expect(describeAttribution({ landing: "/", ts: "" })).toBe("прямой заход → /");
    expect(describeAttribution(null)).toBeNull();
  });
  it("не-строки (запись мимо сайта) не роняют и не попадают в подпись", () => {
    const bad = { utm_source: { toString: 1 }, utm_medium: 5, ref: ["x"], landing: { a: 1 } } as never;
    expect(() => describeAttribution(bad)).not.toThrow();
    expect(describeAttribution(bad)).toBe("прямой заход → /");
    expect(describeAttribution({ utm_source: "yandex", utm_medium: { toString: 1 } } as never)).toBe("yandex");
    expect(describeAttribution("yandex" as never)).toBeNull();
  });
});

describe("parseStoredAttribution — атрибуция из БД для инбокса", () => {
  it("строки без ts проходят, лишние ключи отбрасываются, размер не проверяется", () => {
    const long = "я".repeat(500);
    expect(parseStoredAttribution({ utm_source: long, landing: "/", evil: { x: 1 } })).toEqual({
      utm_source: long,
      landing: "/",
    });
    expect(parseStoredAttribution({})).toEqual({});
  });
  it.each([
    [{ utm_source: { toString: 1 } }],
    [{ utm_source: null }],
    [{ ts: 1 }],
    [42],
    [["yandex"]],
    ["yandex"],
    [null],
    [undefined],
  ])("%j → null", (v) => {
    expect(parseStoredAttribution(v)).toBeNull();
  });
});

describe("lib/attribution.ts — клиентский модуль", () => {
  it("без zod: модуль грузится в бандл каждой страницы витрины", () => {
    const src = readFileSync(path.resolve(__dirname, "../../lib/attribution.ts"), "utf8");
    expect(src).not.toMatch(/from\s+["']zod/);
  });
});

const cookieOf = (o: object) => encodeURIComponent(JSON.stringify(o));
const wellFormed = (s: string) => {
  try {
    encodeURIComponent(s);
    return !s.includes("\u0000");
  } catch {
    return false;
  }
};

describe("безопасность атрибуции для jsonb", () => {
  it("кука с U+0000, одиночным суррогатом или превышающая лимит → null", () => {
    expect(parseAttributionCookie(cookieOf({ ts: "t", utm_source: "a\u0000b" }))).toBeNull();
    expect(parseAttributionCookie(JSON.stringify({ ts: "t", utm_source: "a\ud83d" }))).toBeNull();
    expect(parseAttributionCookie(JSON.stringify({ ts: "t", utm_source: "\ude00" }))).toBeNull();
    const big = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map((k) => [k, "я".repeat(200)]));
    expect(parseAttributionCookie(cookieOf({ ts: "t", ...big }))).toBeNull();
  });
  it("валидная пара суррогатов проходит", () => {
    expect(parseAttributionCookie(cookieOf({ ts: "t", utm_source: "😀" }))).toMatchObject({ utm_source: "😀" });
  });
  it("buildAttribution не рвёт суррогатную пару и отбрасывает U+0000", () => {
    const a = buildAttribution(new URL(`https://reliqua.ru/?utm_source=${"a".repeat(199)}${encodeURIComponent("😀")}&utm_medium=x%00y`), "", now);
    expect(a.utm_source).toBe("a".repeat(199));
    expect(wellFormed(a.utm_source!)).toBe(true);
    expect(a.utm_medium).toBeUndefined();
    expect(parseAttributionCookie(cookieOf(a))).not.toBeNull();
  });
});

describe("insertWithAttribution", () => {
  beforeEach(() => logError.mockClear());
  const attr = { ts: "t", utm_source: "y" };
  it("первая вставка упала — повтор без ключа attribution", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValueOnce({ error: { code: "22P05" } }).mockResolvedValueOnce({ error: null });
    const r = await insertWithAttribution(insert, { a: 1 }, attr, { scope: "t" });
    expect(r.error).toBeNull();
    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[0][0]).toEqual({ a: 1, attribution: attr });
    expect("attribution" in insert.mock.calls[1][0]).toBe(false);
  });
  it("первая попытка с атрибуцией отклонена, повтор прошёл — в журнале причина без message", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: "22P05", message: "unsupported Unicode escape sequence" } })
      .mockResolvedValueOnce({ error: null });
    await insertWithAttribution(insert, { a: 1 }, attr, { scope: "t" });
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(String), { scope: "t", code: "22P05" });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("Unicode");
  });
  it("обе попытки отклонены — в журнале одна запись, с кодом повтора", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: "22P05", message: "a" } })
      .mockResolvedValueOnce({ error: { code: "42501", message: "b", details: "Failing row contains (Иван)" } });
    await insertWithAttribution(insert, { a: 1 }, attr, { scope: "t" });
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(String), { scope: "t", code: "42501" });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("Иван");
  });
  it("ожидаемый отказ (isExpected) в журнал не пишется", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValue({ error: { code: "23505" } });
    await insertWithAttribution(insert, {}, null, { scope: "t", isExpected: () => true });
    await insertWithAttribution(insert, {}, attr, { scope: "t", isExpected: () => true });
    expect(insert).toHaveBeenCalledTimes(2);
    expect(logError).not.toHaveBeenCalled();
  });
  it("без атрибуции отказ вставки пишется один раз", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValue({ error: { code: "x" } });
    await insertWithAttribution(insert, {}, null, { scope: "t" });
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(String), { scope: "t", code: "x" });
  });
  it("без атрибуции — одна попытка, ключа нет", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValue({ error: { code: "x" } });
    const r = await insertWithAttribution(insert, { a: 1 }, null, { scope: "t" });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(r.error).toEqual({ code: "x" });
    expect("attribution" in insert.mock.calls[0][0]).toBe(false);
  });
  it("обе попытки упали — возвращается ошибка повтора", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValueOnce({ error: "first" }).mockResolvedValueOnce({ error: "second" });
    expect((await insertWithAttribution(insert, {}, attr, { scope: "t" })).error).toBe("second");
  });
  it("успех с первой попытки — без повтора и без лога", async () => {
    const { insertWithAttribution } = await import("@/lib/attribution-server");
    const insert = vi.fn().mockResolvedValue({ error: null });
    await insertWithAttribution(insert, {}, attr, { scope: "t" });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(logError).not.toHaveBeenCalled();
  });
});
