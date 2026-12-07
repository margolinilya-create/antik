import { test, expect } from "@playwright/test";
import { firstItemPath, loginAsOwner } from "./helpers";

// Dismiss the cookie banner so it never overlays form controls.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

test("sell form requires consent, then submits", async ({ page }) => {
  await page.goto("/sell");
  await page.locator("#sell-name").fill("E2E Тест");
  await page.locator("#sell-email").fill("e2e-sell@example.com");

  const submit = page.getByRole("button", { name: "Отправить на оценку" });
  // Consent is unchecked → native required validation blocks submit.
  await submit.click();
  await expect(page.getByText("Заявка отправлена")).toHaveCount(0);

  await page.locator("#sell-consent").check();
  await submit.click();
  await expect(page.getByText("Заявка отправлена")).toBeVisible();
});

test("make-offer submits with consent", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.getByRole("button", { name: "Предложи свою цену" }).click();
  // Форма открывается по клику — фокус сразу в поле суммы, как у остальных форм карточки.
  await expect(page.locator('input[name="offer_amount"]')).toBeFocused();
  await page.locator('input[name="offer_amount"]').fill("65000");
  await page.locator('input[name="customer_name"]').fill("E2E Тест");
  await page.locator('input[name="phone"]').fill("+70000000000");
  await page.locator("#offer-consent").check();
  await page.getByRole("button", { name: "Отправить" }).click();
  await expect(page.getByText("Предложение отправлено")).toBeVisible();
  // Форма размонтирована — фокус на сообщении, а не в <body>.
  await expect(page.getByRole("status").filter({ hasText: "Предложение отправлено" })).toBeFocused();
});

test("формы карточки: «Отмена» возвращает фокус на кнопку, подписи полей видны", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  for (const name of ["Предложи свою цену", "Запросить фото / видео"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByLabel("Имя *").first()).toBeVisible();
    await page.getByRole("button", { name: "Отмена" }).click();
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  }
});

test("«Состояние»: ссылка открывает запрос фото и ставит фокус в «Имя»", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  const section = page.getByRole("region", { name: "Состояние" });
  test.skip((await section.count()) === 0, "у первого предмета не заполнено состояние");
  await section.getByRole("link", { name: "Запросить фото и отчёт о состоянии" }).click();
  await expect(page.locator('#zapros-media input[name="customer_name"]')).toBeFocused();
});

test("ловушка для ботов: заполненное extra_info — обычный успех, но заявки нет; обычная заявка есть", async ({ page }) => {
  const stamp = Date.now();
  const botName = `Бот-ловушка-${stamp}`;
  const humanName = `Человек-${stamp}`;

  // Бот: человек поле не видит, поэтому значение ставим из теста.
  await page.goto("/sell");
  await page.locator("#sell-name").fill(botName);
  await page.locator("#sell-email").fill("e2e-bot@example.com");
  await page.locator("#sell-consent").check();
  await page.locator("#hp-sell").evaluate((el: HTMLInputElement) => {
    el.value = "https://spam.example";
  });
  await page.getByRole("button", { name: "Отправить на оценку" }).click();
  await expect(page.getByText("Заявка отправлена")).toBeVisible();

  // Человек: ловушка пустая.
  await page.goto("/sell");
  await page.locator("#sell-name").fill(humanName);
  await page.locator("#sell-email").fill("e2e-human@example.com");
  await page.locator("#sell-consent").check();
  await page.getByRole("button", { name: "Отправить на оценку" }).click();
  await expect(page.getByText("Заявка отправлена")).toBeVisible();

  await loginAsOwner(page);
  await page.goto("/admin/inquiries");
  await expect(page.getByText(humanName)).toBeVisible();
  await expect(page.getByText(botName)).toHaveCount(0);
});
