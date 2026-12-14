import { expect, test } from "@playwright/test";
import { anonClient, OWNER } from "./helpers";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

// Никаких внешних уведомлений. В локальном браузере вместо счётчика только список вызовов.
const cases = [
  { path: "/sell", id: "sell", type: "sell", source: "sell", goal: "lead_sell" },
  { path: "/concierge", id: "src", type: "sourcing", source: "concierge", goal: "lead_sourcing" },
  { path: "/cart", id: "cart", type: "reserve", source: "cart", goal: "lead_cart" },
] as const;

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const form of cases) {
  for (const consent of ["all", "necessary"] as const) {
    test(`${form.goal} · ${consent} · одна заявка и корректный вызов цели`, async ({ page }) => {
      const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
      if (!url || !isLocalSupabaseUrl(url) || resolveNextEnv("TELEGRAM_BOT_TOKEN") || resolveNextEnv("TELEGRAM_CHAT_ID")) {
        throw new Error("Проверка заявок допускает только локальный Supabase без Telegram");
      }
      const counter = Number(resolveNextEnv("NEXT_PUBLIC_YANDEX_METRICA_ID"));
      if (process.env.CI) expect(counter).toBe(123456);
      const email = `test-${form.id}-${consent}-${Date.now()}@example.com`;
      const db = anonClient();
      await page.addInitScript((choice) => {
        localStorage.setItem("antik-cookie-consent", choice);
        const events: unknown[][] = [];
        window.ym = (...args: unknown[]) => {
          events.push(args);
          sessionStorage.setItem("test-goals", JSON.stringify(events));
        };
      }, consent);

      let slug: string | undefined;
      if (form.id === "cart") {
        const { data, error } = await db.from("items").select("slug")
          .eq("status", "in_stock").eq("price_on_request", true).limit(1).single();
        if (error || !data) throw new Error("Нет тестового предмета в наличии");
        slug = data.slug;
        await page.goto(`/item/${slug}`);
        await page.locator("#item-cta").getByRole("button", { name: "Запросить стоимость" }).click();
        await expect(page).toHaveURL(/\/cart$/);
      } else {
        await page.goto(form.path);
      }
      const name = page.locator(`#${form.id}-name`);
      await name.fill("Тест RELIQUA");
      await page.locator(`#${form.id}-email`).fill(email);
      await page.locator(`#${form.id}-consent`).check();
      await page.locator("form").filter({ has: name }).locator('button[type="submit"]').click();
      await expect(page.getByRole("status").filter({ hasText: /Заявка (принята|отправлена)/ })).toBeFocused();
      const calls = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("test-goals") ?? "[]"));
      await expect.poll(calls).toEqual(consent === "all" && counter ? [[counter, "reachGoal", form.goal]] : []);
      const { error: loginError } = await db.auth.signInWithPassword(OWNER);
      expect(loginError).toBeNull();
      const { data: rows, error } = await db.from("inquiries")
        .select("type,source,items_snapshot").eq("email", email);
      expect(error).toBeNull();
      expect(rows).toHaveLength(1);
      expect(rows?.[0]).toMatchObject({ type: form.type, source: form.source });
      if (slug) expect(rows?.[0].items_snapshot).toMatchObject([{ slug }]);
    });
  }
}
