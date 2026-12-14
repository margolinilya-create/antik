import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));

import { notifyNewInquiry } from "@/lib/notify";

const NAME = "Секретнова Аграфена";
const CONTACT = "+79991234567";
const EMAIL = "agrafena@example.com";
const TOKEN = "123456:SECRET-TOKEN";
const lead = "offer";

const PII = [NAME, CONTACT, EMAIL, "vaza", "yandex", "Аграфена"];

beforeEach(() => {
  logError.mockClear();
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
  vi.stubEnv("TELEGRAM_CHAT_ID", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function allOutput(...spies: { mock: { calls: unknown[][] } }[]): string {
  return JSON.stringify(spies.flatMap((s) => s.mock.calls));
}

describe("Telegram не настроен", () => {
  it("в журнал идёт только факт заявки, без имени и контакта (PII-1)", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await notifyNewInquiry(lead);
    expect(info).toHaveBeenCalledTimes(1);
    const out = allOutput(info, error, warn, log, logError);
    for (const secret of PII) expect(out).not.toContain(secret);
    expect(String(info.mock.calls[0].join(" "))).toMatch(/Telegram не настроен/);
  });
});

describe("Telegram настроен", () => {
  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
    vi.stubEnv("TELEGRAM_CHAT_ID", "42");
  });

  it.each(["reserve", "offer", "sell", "sourcing", "question", "waitlist"] as const)(
    "%s — только фиксированный тип заявки и ссылка на соответствующий раздел",
    async (kind) => {
      const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}'));
      vi.stubGlobal("fetch", fetchMock);
      await notifyNewInquiry(kind);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
      expect(options.redirect).toBe("error");
      const labels = {
        reserve: "Запрос из корзины", offer: "Предложение цены", sell: "Оценка предмета",
        sourcing: "Подбор предмета", question: "Запрос фото или видео", waitlist: "Лист ожидания",
      };
      expect(JSON.parse(options.body)).toEqual({
        chat_id: "42",
        text: `RELIQUA · Новая заявка\n${labels[kind]}\nhttps://reliqua.ru/admin/inquiries?type=${kind}`,
        link_preview_options: { is_disabled: true },
      });
    },
  );

  it("не отправляет произвольные строки, введённые в форму", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry(NAME as "sell");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("успех с первой попытки — тихо", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry(lead);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(logError).not.toHaveBeenCalled();
  });

  it("5xx, затем успех — повтор, в журнале пусто", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry(lead);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(logError).not.toHaveBeenCalled();
  });

  it("4xx — без повтора, одна запись с кодом ответа, без текста сообщения", async () => {
    const fetchMock = vi.fn(async () => new Response("bad", { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry(lead);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "notify", code: 400 });
    const out = JSON.stringify(logError.mock.calls);
    for (const secret of [...PII, TOKEN]) expect(out).not.toContain(secret);
  });

  it("5xx на обеих попытках — одна запись с кодом последнего ответа", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry("sell");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "notify", code: 503 });
    expect(JSON.stringify(logError.mock.calls)).not.toContain(EMAIL);
  });

  it("сеть упала на обеих попытках — одна запись, code null, без текста ошибки fetch", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error(`fetch failed for https://api.telegram.org/bot${TOKEN}/sendMessage`);
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(notifyNewInquiry(lead)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "notify", code: null });
    expect(JSON.stringify(logError.mock.calls)).not.toContain(TOKEN);
  });

  it("сеть упала, потом 5xx — запись про последнюю попытку (код 500)", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(new Response("", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewInquiry(lead);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "notify", code: 500 });
  });
});
