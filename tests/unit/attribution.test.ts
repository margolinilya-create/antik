import { describe, expect, it } from "vitest";
import { buildAttribution, describeAttribution, parseAttributionCookie } from "@/lib/attribution";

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
});
