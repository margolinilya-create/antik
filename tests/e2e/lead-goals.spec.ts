import { expect, test, type Locator, type Page } from "@playwright/test";
import { anonClient, loginAsOwner, OWNER } from "./helpers";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

// Никаких внешних уведомлений. В локальном браузере вместо счётчика только список вызовов.
const pilot = [
  { path: "/sell", id: "sell", type: "sell", source: "sell", goal: "lead_sell" },
  { path: "/concierge", id: "src", type: "sourcing", source: "concierge", goal: "lead_sourcing" },
  { id: "cart", type: "reserve", source: "cart", goal: "lead_cart", price: null },
  { id: "cart", type: "reserve", source: "cart", goal: "lead_cart", price: 25000 },
] as const;
const cases = [
  ...pilot,
  { button: "Предложи свою цену", id: "offer", type: "offer", source: "make_offer", goal: "lead_offer" },
  { button: "Запросить фото / видео", id: "media", type: "question", source: "media_request", goal: "lead_media" },
  { button: "Сообщить, если освободится", id: "waitlist", type: "waitlist", source: "waitlist", goal: "lead_waitlist" },
  { path: "/", id: "news", type: null, source: "home", goal: "subscribe" },
  { path: "/catalog", id: "news", type: null, source: "footer", goal: "subscribe" },
] as const;

test.describe("390 px", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const form of cases) checkGoal(form, true);
});

test.describe("1440 px", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const form of pilot) checkGoal(form, false);
});

// Удерживаем первый запрос до повторного касания. Затем пропускаем его на
// настоящий локальный сервер, чтобы проверить и ответ, и число записей в базе.
async function submitTwice(page: Page, submit: Locator, touch: boolean) {
  const gate = Promise.withResolvers<void>();
  const address = page.url();
  let posts = 0;
  await page.route(address, async route => {
    if (route.request().method() === "POST") {
      posts++;
      await gate.promise;
    }
    await route.continue();
  });
  try {
    if (touch) await submit.tap();
    else await submit.click();
    await expect.poll(() => posts).toBe(1);
    await expect(submit).toBeDisabled();
    // Повторное нажатие без ожидания, пока кнопка снова станет доступной.
    if (touch) await submit.tap({ force: true });
    else await submit.click({ force: true });
  } finally {
    gate.resolve();
  }
  return () => posts;
}

function checkGoal(form: (typeof cases)[number], touch: boolean) {
  const scenario = form.id === "cart" ? (form.price == null ? "Запросить стоимость" : "Приобрести") : form.source;
  for (const consent of ["all", "necessary"] as const) {
    test(`${form.goal} · ${scenario} · ${consent} · одна запись и корректный вызов цели`, async ({ page }) => {
      const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
      if (!url || !isLocalSupabaseUrl(url) || resolveNextEnv("TELEGRAM_BOT_TOKEN") || resolveNextEnv("TELEGRAM_CHAT_ID")) {
        throw new Error("Проверка заявок допускает только локальный Supabase без Telegram");
      }
      const counter = Number(resolveNextEnv("NEXT_PUBLIC_YANDEX_METRICA_ID"));
      if (process.env.CI) expect(counter).toBe(123456);
      const key = `test-${form.source}-${consent}-${Date.now()}`;
      const email = `${key}@example.com`;
      const db = anonClient();
      const { error: loginError } = await db.auth.signInWithPassword(OWNER);
      expect(loginError).toBeNull();
      await page.addInitScript((choice) => {
        localStorage.setItem("antik-cookie-consent", choice);
        const events: unknown[][] = [];
        window.ym = (...args: unknown[]) => {
          events.push(args);
          sessionStorage.setItem("test-goals", JSON.stringify(events));
        };
      }, consent);

      let item: { id: string; slug: string; updated_at: string } | undefined;
      let inquiryId: string | undefined;
      try {
        if (form.id === "cart" || "button" in form) {
          // В корзине проверяем оба режима цены независимо от состава тестового каталога.
          const items = db.from("items");
          const columns = "id,slug,updated_at";
          const query = form.id === "cart"
            ? items.insert({ slug: key, title_ru: "Тест корзины", status: "in_stock", price: form.price, price_on_request: form.price == null }).select(columns)
            : form.id === "waitlist"
              ? items.insert({ slug: key, title_ru: "Тест листа ожидания", status: "reserved" }).select(columns)
              : items.select(columns).eq("status", "in_stock").eq("price_on_request", true).limit(1);
          const { data, error } = await query.single();
          if (error || !data) throw new Error("Нет тестового предмета для " + form.id);
          item = data;
          await page.goto(`/item/${data.slug}`);
          // Сверяем предложение с видимой ценой на обеих ширинах до перехода в корзину.
          if (form.id === "cart" || form.id === "waitlist") {
            const products = (await page.locator('script[type="application/ld+json"]').allTextContents())
              .map((text) => JSON.parse(text) as Record<string, unknown>)
              .filter((entry) => entry["@type"] === "Product");
            expect(products).toHaveLength(1);
            if (form.id === "cart" && form.price != null) {
              await expect(page.locator("main")).toContainText(/25\s*000\s*₽/);
              expect(products[0].offers).toMatchObject({
                "@type": "Offer", price: form.price, priceCurrency: "RUB",
                url: products[0].url, availability: "https://schema.org/InStock",
              });
            } else {
              expect(products[0]).not.toHaveProperty("offers");
            }
          }
          const button = form.id === "cart" ? scenario : form.button;
          await page.locator("#item-cta").getByRole("button", { name: button, exact: true }).click();
          if (form.id === "cart") await expect(page).toHaveURL(/\/cart$/);
        } else {
          await page.goto(form.path);
        }
        const check = page.locator(form.id === "news" ? `#consent-news-${form.source}` : `#${form.id}-consent`);
        const target = page.locator("form").filter({ has: check });
        if (form.id !== "news") await target.locator('[name="customer_name"]').fill(key);
        if (form.id === "offer") await target.locator("#offer-amount").fill("65000");
        if ("button" in form) await target.locator('[name="phone"]').fill("+70000000000");
        else await target.locator('[name="email"]').fill(email);
        const submit = target.locator('button[type="submit"]');
        const calls = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("test-goals") ?? "[]"));
        await expect(check).not.toBeChecked();
        await submit.click();
        await expect(check).toBeFocused();
        expect(await check.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
        if (form.id === "sell" || form.id === "src" || form.id === "cart") {
          const expectNoLead = async () => {
            const { data, error } = await db.from("inquiries").select("id").eq("customer_name", key);
            expect(error).toBeNull();
            expect(data).toEqual([]);
            expect(await calls()).toEqual([]);
          };
          await expectNoLead();
          await check.check();
          // Невалидный телефон проходит нативную проверку, но отклоняется сервером.
          const phone = target.locator('[name="phone"]');
          await phone.fill("+7");
          await submit.click();
          await expect(phone).toHaveAttribute("aria-invalid", "true");
          await expect(target.locator('[name="email"]')).toHaveValue(email);
          await expect(check).toBeChecked();
          await expectNoLead();
          await phone.clear();
        } else {
          await check.check();
        }
        const posts = await submitTwice(page, submit, touch);
        const confirmation = /Заявка (принята|отправлена)|Предложение отправлено|Запрос отправлен|Сообщим, если|Вы подписаны/;
        await expect(page.getByRole("status").filter({ hasText: confirmation })).toBeFocused();
        expect(posts()).toBe(1);
        await expect.poll(calls).toEqual(consent === "all" && counter ? [[counter, "reachGoal", form.goal]] : []);
        if (form.id === "news") {
          const { data, error } = await db.from("subscribers").select("source,consent_at").eq("email", email);
          expect(error).toBeNull();
          expect(data).toEqual([{ source: form.source, consent_at: expect.any(String) }]);
        } else {
          const { data: rows, error } = await db.from("inquiries")
            .select("id,type,source,items_snapshot,item_id,offer_amount,consent_at").eq("customer_name", key);
          expect(error).toBeNull();
          expect(rows).toHaveLength(1);
          inquiryId = rows?.[0].id;
          expect(rows?.[0]).toMatchObject({ type: form.type, source: form.source, consent_at: expect.any(String) });
          if (form.id === "cart") expect(rows?.[0].items_snapshot).toMatchObject([{ slug: item?.slug, price: form.price }]);
          if ("button" in form) expect(rows?.[0].item_id).toBe(item?.id);
          if (form.id === "offer") expect(Number(rows?.[0].offer_amount)).toBe(65000);
        }
        if (consent === "necessary") {
          await loginAsOwner(page);
          if (form.id === "news") {
            await page.goto(`/admin/subscribers?q=${encodeURIComponent(email)}`);
            await expect(page.locator("tr[data-subscriber]", { hasText: email })).toHaveCount(1);
          } else {
            await page.goto(`/admin/inquiries?type=${form.type}&id=${inquiryId}`);
            const card = page.locator("[data-inquiry]", { hasText: key });
            await expect(card).toHaveCount(1);
            await expect(card).toContainText("button" in form ? "+70000000000" : email);
            if (item) await expect(card.locator(`a[href="/item/${item.slug}"]`).first()).toBeVisible();
          }
        }
      } finally {
        if ((form.id === "cart" || form.id === "waitlist") && item) {
          const { error } = await db.rpc("set_item_status", {
            p_id: item.id, p_status: "archived", p_expected_updated_at: item.updated_at,
          });
          expect(error).toBeNull();
        }
      }
    });
  }
}
