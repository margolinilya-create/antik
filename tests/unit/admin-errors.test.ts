import { describe, it, expect } from "vitest";
import {
  isExpectedFailure,
  itemSaveErrorMessage,
  journalSaveErrorMessage,
  reservationErrorMessage,
  taxonomySaveErrorMessage,
} from "@/lib/admin/errors";

describe("itemSaveErrorMessage", () => {
  it("maps Postgres SQLSTATE to Russian messages", () => {
    expect(itemSaveErrorMessage("23505")).toMatch(/slug уже занят/);
    expect(itemSaveErrorMessage("23514")).toMatch(/по запросу/);
    expect(itemSaveErrorMessage("42501")).toBe("Нет доступа");
  });

  it("P0002 (save_item: предмета нет) — «не найден», а не «проверьте поля»", () => {
    expect(itemSaveErrorMessage("P0002")).toBe("Предмет не найден — обновите страницу.");
  });

  it.each(["23502", "23503", "22P02", "22001"])("прочий код класса 22/23 (%s) — «Проверьте поля»", (code) => {
    expect(itemSaveErrorMessage(code)).toBe("Ошибка сохранения. Проверьте поля.");
  });

  it.each([undefined, null, "", "42703", "42883", "57014", "PGRST202", "08006", "XX000"])(
    "сбой сервера (%j) — не «Проверьте поля»",
    (code) => {
      expect(itemSaveErrorMessage(code)).toBe("Сбой сервера — предмет не сохранён. Попробуйте ещё раз.");
    },
  );
});

describe("journalSaveErrorMessage", () => {
  it("23505 и 42501 — как раньше", () => {
    expect(journalSaveErrorMessage("23505")).toBe("Статья с таким адресом уже есть — измените адрес (slug).");
    expect(journalSaveErrorMessage("42501")).toBe("Нет доступа");
  });

  it("PGRST116 (update ничего не нашёл) — «Статья не найдена»", () => {
    expect(journalSaveErrorMessage("PGRST116")).toBe("Статья не найдена — обновите страницу.");
  });

  it.each(["23502", "23514", "22001"])("прочий код класса 22/23 (%s) — «Проверьте поля»", (code) => {
    expect(journalSaveErrorMessage(code)).toBe("Не удалось сохранить статью. Проверьте поля.");
  });

  it.each([undefined, null, "42703", "57014", "PGRST301"])("сбой сервера (%j)", (code) => {
    expect(journalSaveErrorMessage(code)).toBe("Сбой сервера — статья не сохранена. Попробуйте ещё раз.");
  });
});

describe("reservationErrorMessage — тексты прежние", () => {
  it("P0002 и неизвестный код", () => {
    expect(reservationErrorMessage("P0002")).toBe("Заявка не найдена");
    expect(reservationErrorMessage("57014")).toBe("Не удалось изменить резерв. Попробуйте ещё раз.");
  });
});

describe("isExpectedFailure — что не пишем в журнал (R3)", () => {
  it.each(["23505", "23503", "23514", "42501", "P0002", "PGRST116", "RQ001", "RQ002", "RQ003", "RQ004"])(
    "%s — ожидаемый исход",
    (code) => {
      expect(isExpectedFailure(code)).toBe(true);
    },
  );

  it.each([undefined, null, "", "23502", "22P02", "42703", "42883", "57014", "PGRST202", "P0001", "RQ005"])(
    "%j — сбой, в журнал",
    (code) => {
      expect(isExpectedFailure(code)).toBe(false);
    },
  );
});

describe("taxonomySaveErrorMessage", () => {
  it.each([
    ["сохранить", "23505", "Такой адрес (slug) уже занят — укажите другой."],
    ["сохранить", "23502", "Не удалось сохранить. Проверьте поля."],
    ["сохранить", "57014", "Не удалось сохранить: сбой сервера. Попробуйте ещё раз."],
    ["сохранить", null, "Не удалось сохранить: сбой сервера. Попробуйте ещё раз."],
    ["создать", "23505", "Такой адрес (slug) уже занят — укажите другой."],
    ["создать", "22001", "Не удалось создать. Проверьте поля."],
    ["создать", "42P01", "Не удалось создать: сбой сервера. Попробуйте ещё раз."],
  ] as const)("%s, %j → %s", (verb, code, text) => {
    expect(taxonomySaveErrorMessage(code, verb)).toBe(text);
  });
});
