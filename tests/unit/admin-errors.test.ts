import { describe, it, expect } from "vitest";
import { itemSaveErrorMessage } from "@/lib/admin/errors";

describe("itemSaveErrorMessage", () => {
  it("maps Postgres SQLSTATE to Russian messages", () => {
    expect(itemSaveErrorMessage("23505")).toMatch(/slug уже занят/);
    expect(itemSaveErrorMessage("23514")).toMatch(/по запросу/);
    expect(itemSaveErrorMessage("42501")).toBe("Нет доступа");
    expect(itemSaveErrorMessage(undefined)).toBe("Ошибка сохранения. Проверьте поля.");
  });
});
