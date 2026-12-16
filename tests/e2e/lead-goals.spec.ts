import { expect, test, type Locator, type Page } from "@playwright/test";
import { anonClient, loginAsOwner, OWNER } from "./helpers";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

// Никаких внешних уведомлений. В локальном браузере вместо счётчика только список вызовов.
const cases = [
  { path: "/sell", id: "sell", type: "sell", source: "sell", goal: "lead_sell" },
  { path: "/concierge", id: "src", type: "sourcing", source: "concierge", goal: "lead_sourcing" },
  { path: "/cart", id: "cart", type: "reserve", source: "cart", goal: "lead_cart" },
  { button: "Предложи свою цену", id: "offer", type: "offer", source: "make_offer", goal: "lead_offer" },
  { button: "Запросить фото / видео", id: "media", type: "question", source: "media_request", goal: "lead_media" },
  { button: "Сообщить, если освободится", id: "waitlist", type: "waitlist", source: "waitlist", goal: "lead_waitlist" },
  { path: "/", id: "news", type: null, source: "home", goal: "subscribe" },
  { path: "/catalog", id: "news", type: null, source: "footer", goal: "subscribe" },
] as const;

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// Удерживаем первый запрос до повторного касания. Затем пропускаем его на
// настоящий локальный сервер, чтобы проверить и ответ, и число записей в базе.
async function submitTwice(page: Page, submit: Locator) {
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
    await submit.tap();
    await expect.poll(() => posts).toBe(1);
    await expect(submit).toBeDisabled();
    // У обычного tap есть автодожидание доступности кнопки.
    await submit.tap({ force: true });
  } finally {
    gate.resolve();
  }
  return () => posts;
}

for (const form of cases) {
  for (const consent of ["all", "necessary"] as const) {
    test(`${form.goal} · ${form.source} · ${consent} · одна запись и корректный вызов цели`, async ({ page }) => {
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
          // Отдельный предмет для листа ожидания. Статус других предметов не трогаем.
          const query = form.id === "waitlist"
            ? db.from("items").insert({ slug: key, title_ru: "Тест листа ожидания", status: "reserved" }).select("id,slug,updated_at")
            : db.from("items").select("id,slug,updated_at").eq("status", "in_stock").eq("price_on_request", true).limit(1);
          const { data, error } = await query.single();
          if (error || !data) throw new Error("Нет тестового предмета для " + form.id);
          item = data;
          await page.goto(`/item/${data.slug}`);
          const button = form.id === "cart" ? "Запросить стоимость" : form.button;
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
        await expect(check).not.toBeChecked();
        await submit.click();
        await expect(check).toBeFocused();
        expect(await check.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
        await check.check();
        const posts = consent === "necessary" ? await submitTwice(page, submit) : undefined;
        if (!posts) await submit.click();
        const confirmation = /Заявка (принята|отправлена)|Предложение отправлено|Запрос отправлен|Сообщим, если|Вы подписаны/;
        await expect(page.getByRole("status").filter({ hasText: confirmation })).toBeFocused();
        if (posts) expect(posts()).toBe(1);
        const calls = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("test-goals") ?? "[]"));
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
          if (form.id === "cart") expect(rows?.[0].items_snapshot).toMatchObject([{ slug: item?.slug }]);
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
        if (form.id === "waitlist" && item) {
          const { error } = await db.rpc("set_item_status", {
            p_id: item.id, p_status: "archived", p_expected_updated_at: item.updated_at,
          });
          expect(error).toBeNull();
        }
      }
    });
  }
}
