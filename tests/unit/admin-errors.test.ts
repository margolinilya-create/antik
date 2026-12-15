import { describe, it, expect } from "vitest";
import {
  isExpectedFailure,
  itemSaveError,
  itemSaveErrorMessage,
  journalSaveErrorMessage,
  reservationErrorMessage,
  taxonomySaveErrorMessage,
} from "@/lib/admin/errors";

describe("itemSaveErrorMessage", () => {
  it("maps Postgres SQLSTATE to Russian messages", () => {
    expect(itemSaveErrorMessage("23505")).toMatch(/slug уже занят/);
    expect(itemSaveErrorMessage("23514", "items_price_on_request_hides_price")).toMatch(/по запросу/);
    expect(itemSaveErrorMessage("42501")).toBe("Нет доступа");
  });

  it("23514 различается по имени ограничения (C-05): цена — только для ограничения цены", () => {
    expect(itemSaveErrorMessage("23514", "items_price_on_request_hides_price")).toBe(
      "Цена «по запросу»: оставьте поле «Цена» пустым.",
    );
    for (const c of ["slug_redirects_old_path_check", "slug_redirects_new_path_check", "items_slug_check"]) {
      expect(itemSaveErrorMessage("23514", c), c).toBe(
        "Проверьте поля: адрес (slug) — только латинские буквы, цифры и дефисы.",
      );
    }
    for (const c of [
      null,
      undefined,
      "items_weight_check",
      "something_else",
      "item_images_storage_path_check",
      "journal_posts_cover_path_check",
      "items_slugline_check",
    ]) {
      expect(itemSaveErrorMessage("23514", c), String(c)).toBe("Ошибка сохранения. Проверьте поля.");
      expect(itemSaveErrorMessage("23514", c)).not.toMatch(/по запросу/);
    }
  });

  it("itemSaveError: имя ограничения берётся из текста ошибки Postgres, поле — для подсветки", () => {
    expect(
      itemSaveError({
        code: "23514",
        message: 'new row for relation "items" violates check constraint "items_price_on_request_hides_price"',
      }),
    ).toEqual({ error: "Цена «по запросу»: оставьте поле «Цена» пустым.", field: "price" });
    expect(
      itemSaveError({
        code: "23514",
        message: 'new row for relation "slug_redirects" violates check constraint "slug_redirects_old_path_check"',
      }),
    ).toEqual({ error: "Проверьте поля: адрес (slug) — только латинские буквы, цифры и дефисы.", field: "slug" });
    expect(itemSaveError({ code: "23505", message: "duplicate key" })).toEqual({
      error: "Такой slug уже занят — измените название или укажите свой slug.",
      field: "slug",
    });
    expect(itemSaveError({ code: "23514", message: "" })).toEqual({ error: "Ошибка сохранения. Проверьте поля." });
    expect(itemSaveError(null)).toEqual({ error: "Сбой сервера — предмет не сохранён. Попробуйте ещё раз." });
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
  it.each(["23505", "23503", "23514", "42501", "P0002", "PGRST116", "RQ001", "RQ002", "RQ003", "RQ004", "RQ005", "RQ006", "RQ007", "RQ008", "RQ009", "RQ010", "IT001", "IT002"])(
    "%s — ожидаемый исход",
    (code) => {
      expect(isExpectedFailure(code)).toBe(true);
    },
  );

  it.each([undefined, null, "", "23502", "22P02", "42703", "42883", "57014", "PGRST202", "P0001", "RQ011"])(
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

describe("slug-CHECK 0029 в справочниках и журнале — текст про адрес", () => {
  const SLUG_TEXT = "Проверьте поля: адрес (slug) — только латинские буквы, цифры и дефисы.";

  it.each([
    "categories_slug_check",
    "eras_slug_check",
    "makers_slug_check",
    "materials_slug_check",
    "techniques_slug_check",
    "slug_redirects_old_path_check",
    "slug_redirects_new_path_check",
  ])("справочник: %s", (constraint) => {
    expect(taxonomySaveErrorMessage("23514", "сохранить", constraint)).toBe(SLUG_TEXT);
    expect(taxonomySaveErrorMessage("23514", "создать", constraint)).toBe(SLUG_TEXT);
  });

  it.each(["journal_posts_slug_check", "slug_redirects_old_path_check"])("статья: %s", (constraint) => {
    expect(journalSaveErrorMessage("23514", constraint)).toBe(SLUG_TEXT);
  });

  it("предмет: items_slug_check — тот же текст и поле slug", () => {
    expect(
      itemSaveError({
        code: "23514",
        message: 'new row for relation "items" violates check constraint "items_slug_check"',
      }),
    ).toEqual({ error: SLUG_TEXT, field: "slug" });
  });

  it("прочие CHECK — по-прежнему «Проверьте поля»", () => {
    expect(taxonomySaveErrorMessage("23514", "сохранить", "makers_founded_year_check")).toBe(
      "Не удалось сохранить. Проверьте поля.",
    );
    expect(taxonomySaveErrorMessage("23514", "создать", null)).toBe("Не удалось создать. Проверьте поля.");
    expect(journalSaveErrorMessage("23514", "journal_posts_cover_path_check")).toBe(
      "Не удалось сохранить статью. Проверьте поля.",
    );
    expect(journalSaveErrorMessage("23514")).toBe("Не удалось сохранить статью. Проверьте поля.");
  });
});
