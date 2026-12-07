import { describe, expect, it } from "vitest";
import { itemMessage, maxHref, messengerLinks, telegramHref, whatsappHref } from "@/lib/messengers";

const text = "Здравствуйте! Интересует предмет: Ваза — https://example.com/item/vaza";

describe("telegramHref", () => {
  it("имя с @ или без, текст закодирован", () => {
    expect(telegramHref("@test_channel", text)).toBe(`https://t.me/test_channel?text=${encodeURIComponent(text)}`);
    expect(telegramHref("test_channel")).toBe("https://t.me/test_channel");
  });
  it.each(["", "abc", "1abcde", "test channel", "https://t.me/test_channel", null])("неверное имя %j — null", (v) => {
    expect(telegramHref(v)).toBeNull();
  });
});

describe("whatsappHref", () => {
  it("номер с кодом страны, лишние символы убираются", () => {
    expect(whatsappHref("+7 (000) 000-00-00", text)).toBe(`https://wa.me/70000000000?text=${encodeURIComponent(text)}`);
  });
  it("российский номер с 8 приводится к 7", () => {
    expect(whatsappHref("8 (000) 000-00-00")).toBe("https://wa.me/70000000000");
  });
  it.each(["", "123", "0123456789", "+7 000 abc", null])("неверный номер %j — null", (v) => {
    expect(whatsappHref(v)).toBeNull();
  });
});

describe("maxHref", () => {
  it("только https://max.ru/<путь>", () => {
    expect(maxHref("https://max.ru/test")).toBe("https://max.ru/test");
  });
  it.each(["http://max.ru/test", "https://max.ru/", "https://evil.example/max.ru", "https://max.ru.evil.example/x", "max.ru/test", null])(
    "%j — null",
    (v) => {
      expect(maxHref(v)).toBeNull();
    },
  );
});

describe("messengerLinks", () => {
  it("только заполненные каналы, порядок Telegram → WhatsApp → MAX; у MAX нет текста", () => {
    const links = messengerLinks({ telegram: "test_channel", whatsapp: "70000000000", max: "https://max.ru/test" }, text);
    expect(links.map((l) => l.kind)).toEqual(["telegram", "whatsapp", "max"]);
    expect(links.map((l) => l.label)).toEqual(["Telegram", "WhatsApp", "MAX"]);
    expect(links[2].href).toBe("https://max.ru/test");
    expect(messengerLinks({ telegram: null, whatsapp: null, max: null })).toEqual([]);
  });
});

describe("itemMessage", () => {
  it("название и адрес предмета", () => {
    expect(itemMessage("Ваза", "https://example.com/item/vaza")).toBe(text);
  });
});
