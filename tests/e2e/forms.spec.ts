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

test("sell form accepts one email contact and still requires consent", async ({ page }) => {
  await page.goto("/sell");
  await page.locator("#sell-name").fill("E2E Тест");
  await page.locator("#sell-email").fill("e2e-sell@example.com");
  await expect(page.locator("#sell-phone")).toHaveValue("");
  await expect(page.locator("#sell-telegram")).toHaveValue("");
  await expect(page.getByText("Оставьте один удобный контакт: телефон, Telegram или email.", { exact: true })).toBeVisible();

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
  await expect(page.locator("[data-inquiry-list]").getByText(humanName)).toBeVisible();
  await expect(page.getByText(botName)).toHaveCount(0);
});

// ── W2-P: ошибка сервера не стирает введённое (B-01), ошибка связана с полем, успех — status ──

/** Телефон «abc» браузер пропускает (type=tel не проверяет), а сервер отвергает — настоящая ошибка сервера. */
const BAD_PHONE = "abc";
const PHONE_ERROR = "Телефон: только цифры, пробелы и знаки + - ( )";

async function expectPhoneErrorLinked(page: import("@playwright/test").Page, phone: import("@playwright/test").Locator) {
  const alert = page.getByRole("alert").filter({ hasText: PHONE_ERROR });
  await expect(alert).toBeVisible();
  const alertId = await alert.getAttribute("id");
  expect(alertId).toBeTruthy();
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  await expect(phone).toHaveAttribute("aria-describedby", alertId!);
  await expect(phone).toBeFocused();
}

test("предложение цены: ошибка сервера — всё введённое и согласие на месте, ошибка у поля телефона", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.getByRole("button", { name: "Предложи свою цену" }).click();
  const form = page.locator("form").filter({ has: page.locator("#offer-amount") });
  await form.locator("#offer-amount").fill("65 000");
  await form.locator("#offer-name").fill("E2E Покупатель");
  await form.locator("#offer-phone").fill(BAD_PHONE);
  await form.locator("#offer-telegram").fill("@e2e_buyer");
  await form.locator("#offer-consent").check();
  await form.getByRole("button", { name: "Отправить" }).click();

  await expectPhoneErrorLinked(page, form.locator("#offer-phone"));
  await expect(form.locator("#offer-amount")).toHaveValue("65 000");
  await expect(form.locator("#offer-name")).toHaveValue("E2E Покупатель");
  await expect(form.locator("#offer-phone")).toHaveValue(BAD_PHONE);
  await expect(form.locator("#offer-telegram")).toHaveValue("@e2e_buyer");
  await expect(form.locator("#offer-consent")).toBeChecked();

  // Исправили телефон — заявка уходит, фокус на сообщении.
  await form.locator("#offer-phone").fill("+7 900 000-00-00");
  await form.getByRole("button", { name: "Отправить" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Предложение отправлено" })).toBeFocused();
});

test("продать / оценка: ошибка сервера не стирает ввод; успех — role=status с фокусом", async ({ page }) => {
  await page.goto("/sell");
  const values = {
    "#sell-name": "E2E Продавец",
    "#sell-phone": BAD_PHONE,
    "#sell-telegram": "@e2e_seller",
    "#sell-email": "e2e-seller@example.com",
    "#sell-message": "Ваза Мейсен, XIX век, клеймо на дне.",
  };
  for (const [sel, v] of Object.entries(values)) await page.locator(sel).fill(v);
  await page.locator("#sell-consent").check();
  await page.getByRole("button", { name: "Отправить на оценку" }).click();

  await expectPhoneErrorLinked(page, page.locator("#sell-phone"));
  for (const [sel, v] of Object.entries(values)) await expect(page.locator(sel)).toHaveValue(v);
  await expect(page.locator("#sell-consent")).toBeChecked();
  // С JS введённое живёт только в свойстве .value: ни атрибута value=, ни текста в textarea —
  // Вебвизор Метрики (MutationObserver) не видит ПДн в изменениях DOM.
  const attrs = await page.locator("form").filter({ has: page.locator("#sell-name") }).evaluate((form) =>
    [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=hidden]), textarea")].map(
      (el) => ({ name: el.name, attr: el.getAttribute("value"), text: el instanceof HTMLTextAreaElement ? el.textContent : "" }),
    ),
  );
  for (const a of attrs) {
    if (a.name === "consent") continue; // value="1" — значение флажка, не ввод
    expect(a.attr ?? "", a.name).toBe("");
    expect(a.text, a.name).toBe("");
  }

  await page.locator("#sell-phone").fill("8 (900) 000-00-00");
  await page.getByRole("button", { name: "Отправить на оценку" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Заявка отправлена" })).toBeFocused();
});

test("запрос стоимости: ни «₽», ни «Ориентировочно»; ошибка сервера не стирает ввод", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.getByRole("button", { name: /^(Запросить стоимость|Приобрести)$/ }).click();
  await page.waitForURL("**/cart");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1, name: "Выбранные предметы" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Запрос стоимости" })).toBeVisible();
  await expect(main.getByRole("button", { name: "Запросить стоимость" })).toBeVisible();
  // В снимке витрины все цены «по запросу» — суммы нет вовсе.
  await expect(main).not.toContainText("₽");
  await expect(main).not.toContainText(/ориентировочно/i);

  const values = {
    "#cart-name": "E2E Корзина",
    "#cart-phone": BAD_PHONE,
    "#cart-telegram": "@e2e_cart",
    "#cart-email": "e2e-cart@example.com",
    "#cart-message": "Позвоните вечером",
  };
  for (const [sel, v] of Object.entries(values)) await page.locator(sel).fill(v);
  await page.locator("#cart-consent").check();
  await page.getByRole("button", { name: "Запросить стоимость" }).click();

  await expectPhoneErrorLinked(page, page.locator("#cart-phone"));
  for (const [sel, v] of Object.entries(values)) await expect(page.locator(sel)).toHaveValue(v);
  await expect(page.locator("#cart-consent")).toBeChecked();
});

test.describe("без JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("продать / оценка: форма отправляется, ошибка видна, введённое возвращается", async ({ page }) => {
    await page.goto("/sell");
    await page.locator("#sell-name").fill("E2E Без JS");
    await page.locator("#sell-phone").fill(BAD_PHONE);
    await page.locator("#sell-message").fill("Самовар");
    await page.locator("#sell-consent").check();
    await page.getByRole("button", { name: "Отправить на оценку" }).click();
    await expect(page.getByText(PHONE_ERROR)).toBeVisible();
    await expect(page.locator("#sell-name")).toHaveValue("E2E Без JS");
    await expect(page.locator("#sell-phone")).toHaveValue(BAD_PHONE);
    await expect(page.locator("#sell-message")).toHaveValue("Самовар");
    await expect(page.locator("#sell-consent")).toBeChecked();
    await expect(page.locator("#sell-phone")).toHaveAttribute("aria-invalid", "true");
  });
});
