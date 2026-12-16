import { expect, test, type Page } from "@playwright/test";
import { OWNER, anonClient, intakeFixtureClient, loginAsOwner } from "./helpers";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

test.describe.configure({ mode: "serial", timeout: 60_000 });

// Два настоящих окна одного владельца. Подготовка и контроль — только локальный
// Supabase, записи из интерфейса проходят через Server Actions и PostgREST.
async function prepare(page: Page, count: number) {
  if (!isLocalSupabaseUrl(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL") ?? "")) throw new Error("Нужен локальный Supabase");
  await loginAsOwner(page);
  const db = anonClient();
  expect((await db.auth.signInWithPassword(OWNER)).error).toBeNull();
  const id = crypto.randomUUID();
  const title = "Тестовая ваза " + id;
  const original = "Исходное описание";
  const inquiryIds = Array.from({ length: count }, () => crypto.randomUUID());
  const item = await db.from("items").insert({
    id, slug: "e2e-conflict-" + id, title_ru: title, description_ru: original,
    price_on_request: true, status: "in_stock",
  });
  expect(item.error).toBeNull();

  const insertInquiries = async () => {
    const result = await intakeFixtureClient().from("inquiries").insert(inquiryIds.map((inquiryId, index) => ({
      id: inquiryId, type: "question", item_id: id, customer_name: "Тест двух вкладок " + index,
      phone: "+70000000000", source: "e2e",
    })));
    expect(result.error).toBeNull();
  };

  const verify = async (inquiryId: string, itemStatus: string, inquiryStatus: string) => {
    const [current, inquiry, active] = await Promise.all([
      db.from("items").select("status, description_ru").eq("id", id).single(),
      db.from("inquiries").select("status").eq("id", inquiryId).single(),
      db.from("item_reservations").select("inquiry_id").eq("item_id", id).is("closed_at", null),
    ]);
    expect(current.data).toEqual({ status: itemStatus, description_ru: original });
    expect(inquiry.data).toEqual({ status: inquiryStatus });
    expect(active.data).toEqual(itemStatus === "reserved" ? [{ inquiry_id: inquiryId }] : []);
  };

  // При сбое посередине остаётся только архив, как для любого опубликованного предмета.
  const cleanup = async () => {
    const { data: inquiries, error } = await db.from("inquiries").select("id,status,updated_at").in("id", inquiryIds);
    expect(error).toBeNull();
    for (const q of inquiries ?? []) {
      if (q.status === "won") {
        const undo = await db.rpc("cancel_inquiry_sale", {
          p_inquiry_id: q.id, p_expected_updated_at: q.updated_at, p_expected_item_ids: [id],
        });
        expect(undo.error).toBeNull();
      }
    }
    const active = await db.from("item_reservations").select("inquiry_id").eq("item_id", id).is("closed_at", null);
    expect(active.error).toBeNull();
    for (const r of active.data ?? []) {
      const release = await db.rpc("change_inquiry_reservation", {
        p_inquiry_id: r.inquiry_id, p_action: "released", p_expected_item_ids: [id],
        p_expected_updated_at: inquiries!.find((q) => q.id === r.inquiry_id)!.updated_at,
      });
      expect(release.error).toBeNull();
    }
    const current = await db.from("items").select("updated_at").eq("id", id).single();
    expect(current.error).toBeNull();
    const archived = await db.rpc("set_item_status", {
      p_id: id, p_status: "archived", p_expected_updated_at: current.data!.updated_at,
    });
    expect(archived.error).toBeNull();
  };
  return { id, title, inquiryIds, insertInquiries, verify, cleanup };
}

test("две вкладки — старая карточка не отменяет резерв, продажу и подтверждённый возврат", async ({ page, context }) => {
  const other = await context.newPage();
  const { id, title, inquiryIds: [inquiryId], insertInquiries, verify, cleanup } = await prepare(page, 1);
  try {
    await insertInquiries();
    const editorUrl = `/admin/items/${id}/edit`;
    const inquiryUrl = `/admin/inquiries?id=${inquiryId}`;
    const listUrl = `/admin/items?q=${id}`;
    await page.goto(editorUrl);
    const form = page.locator("#item-editor-form");
    const version = form.locator('[name="expected_updated_at"]');
    const before = await version.inputValue();
    expect(before).toBeTruthy();
    const description = form.locator('[name="description_ru"]');
    const draft = "Описание в первой вкладке " + id;
    await description.fill(draft);
    await expect(page.getByText("Есть изменения", { exact: true })).toBeVisible();

    const saveStale = async (status: string) => {
      await page.getByRole("button", { name: "Сохранить", exact: true }).click();
      const alert = form.getByRole("alert");
      await expect(alert).toContainText("Карточка изменилась");
      await expect(alert).toContainText(`«${status}»`);
      await expect(alert.getByRole("link")).toHaveAttribute("href", editorUrl);
      await expect(description).toHaveValue(draft);
      await expect(version).toHaveValue(before);
      await expect(form.locator('[name="status"]')).toHaveValue("in_stock");
    };

    await other.goto(inquiryUrl);
    const card = other.locator(`[data-inquiry="${inquiryId}"]`);
    const status = card.getByRole("combobox", { name: "Статус заявки" });
    await card.getByRole("button", { name: "Зарезервировать", exact: true }).click();
    await expect(status).toHaveValue("in_progress");
    await expect(card.getByText(/резерв этой заявки/)).toBeVisible();
    await saveStale("В резерве");
    await verify(inquiryId, "reserved", "in_progress");

    // Даже со свежей версией списка прямой переход в «Продано» не закрывает резерв.
    await other.goto(listUrl);
    const row = other.locator(`#item-${id}`);
    const quick = row.getByRole("combobox", { name: "Статус: " + title, exact: true });
    await quick.selectOption("sold");
    const goToInquiry = row.getByRole("alert").getByRole("link", { name: "Открыть заявку" });
    await expect(goToInquiry).toHaveAttribute("href", inquiryUrl);
    await expect(quick).toHaveValue("reserved");
    await verify(inquiryId, "reserved", "in_progress");
    await goToInquiry.click();

    other.once("dialog", (d) => d.accept());
    await card.getByRole("button", { name: "Продано", exact: true }).click();
    await expect(status).toHaveValue("won");
    await expect(card.getByText("Продано по этой заявке.")).toBeVisible();
    await saveStale("Продано");
    await verify(inquiryId, "sold", "won");

    // Отмена продажи через предмет недоступна даже после подтверждения.
    await other.goto(listUrl);
    await expect(quick).toHaveValue("sold");
    other.once("dialog", (d) => d.accept());
    await quick.selectOption("in_stock");
    await expect(goToInquiry).toHaveAttribute("href", inquiryUrl);
    await expect(quick).toHaveValue("sold");
    await verify(inquiryId, "sold", "won");
    await goToInquiry.click();

    const undo = card.getByRole("button", { name: "Вернуть в продажу" });
    other.once("dialog", (d) => d.dismiss());
    await undo.click();
    await verify(inquiryId, "sold", "won");
    other.once("dialog", (d) => d.accept());
    await undo.click();
    await expect(status).toHaveValue("in_progress");
    await expect(card.getByRole("button", { name: "Зарезервировать", exact: true })).toBeVisible();
    // Статус снова совпадает с исходным, версия по-прежнему устарела.
    await saveStale("В наличии");
    await verify(inquiryId, "in_stock", "in_progress");
  } finally {
    await other.close();
    await cleanup();
  }
});

test("две вкладки — две заявки на один предмет, подтверждается только один резерв", async ({ page, context }) => {
  const other = await context.newPage();
  const { inquiryIds, insertInquiries, verify, cleanup } = await prepare(page, 2);
  try {
    await insertInquiries();
    const tabs = [page, other];
    const cards = tabs.map((tab, i) => tab.locator(`[data-inquiry="${inquiryIds[i]}"]`));
    const reserve = cards.map((card) => card.getByRole("button", { name: "Зарезервировать", exact: true }));
    await Promise.all(tabs.map((tab, i) => tab.goto(`/admin/inquiries?id=${inquiryIds[i]}`)));
    await Promise.all(reserve.map((button) => expect(button).toBeVisible()));
    await Promise.all(reserve.map((button) => button.click()));

    const outcomes = await Promise.all(cards.map(async (card) => {
      const success = card.getByRole("button", { name: "Снять резерв" });
      const refused = card.getByRole("alert").filter({ hasText: "Резерв не поставлен" });
      await expect(success.or(refused)).toBeVisible();
      return success.isVisible();
    }));
    expect(outcomes.filter(Boolean)).toHaveLength(1);
    const winner = outcomes.indexOf(true);
    await verify(inquiryIds[winner], "reserved", "in_progress");
    await expect(cards[1 - winner].getByRole("combobox", { name: "Статус заявки" })).toHaveValue("new");
    await expect(cards[1 - winner].getByRole("link", { name: "другая заявка" }))
      .toHaveAttribute("href", `/admin/inquiries?id=${inquiryIds[winner]}`);
    tabs[winner].once("dialog", (d) => d.accept());
    await cards[winner].getByRole("button", { name: "Снять резерв" }).click();
    await expect(reserve[winner]).toBeVisible();
    await verify(inquiryIds[winner], "in_stock", "in_progress");
  } finally {
    await other.close();
    await cleanup();
  }
});
