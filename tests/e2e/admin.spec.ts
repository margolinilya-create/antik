import { expect, test } from "@playwright/test";
import { loginAsOwner } from "./helpers";

// Тесты меняют данные локальной БД и возвращают их обратно — строго по очереди.
test.describe.configure({ mode: "serial" });

test("владелец входит: дашборд и меню админки", async ({ page }) => {
  await loginAsOwner(page);
  await expect(page.getByRole("heading", { name: "Дашборд" })).toBeVisible();
  for (const name of ["Предметы", "Заявки", "Справочники"]) {
    await expect(page.getByRole("link", { name }).first()).toBeVisible();
  }
});
