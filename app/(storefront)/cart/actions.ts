"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { inquirySchema } from "@/lib/validation/inquiry";
import { notifyNewInquiry } from "@/lib/notify";
import { leadRateLimited } from "@/lib/ratelimit";
import { insertWithAttribution, readAttribution } from "@/lib/attribution-server";
import { describeAttribution } from "@/lib/attribution";
import { LEAD_RETRY_ERROR, honeypotTripped } from "@/lib/lead-guard";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { leadFailure, type LeadState } from "@/lib/lead-form";
import { contactInput, leadIssue } from "@/lib/validation/lead";

/** Состояние формы корзины — общее с остальными формами заявок (`lib/lead-form.ts`). */
export type CartInquiryState = LeadState;

interface SnapshotItem {
  item_id: string;
  slug: string;
  title: string;
  price: number | null;
}

const MAX_CART = 50;

function parseSlugs(raw: unknown): string[] {
  try {
    const arr = JSON.parse(String(raw ?? "[]"));
    if (!Array.isArray(arr)) return [];
    return arr
      .map((i) => (i && typeof i.slug === "string" ? i.slug : null))
      .filter((s): s is string => Boolean(s))
      .slice(0, MAX_CART);
  } catch {
    return [];
  }
}

/** Multi-item lead from the cart — the single оформление path on the site. */
export async function submitCartInquiry(
  _prev: CartInquiryState,
  formData: FormData,
): Promise<CartInquiryState> {
  if (honeypotTripped(formData)) return { ok: true };
  const parsed = inquirySchema.safeParse({ type: "reserve", ...contactInput(formData) });
  if (!parsed.success) {
    const { error, field } = leadIssue(parsed.error);
    return leadFailure(formData, error, field);
  }

  // 152-ФЗ personal-data consent is required.
  if (formData.get("consent") !== "1") {
    return leadFailure(formData, "Подтвердите согласие на обработку персональных данных", "consent");
  }

  if (await leadRateLimited()) {
    return leadFailure(formData, "Слишком много обращений. Попробуйте позже.");
  }

  const slugs = parseSlugs(formData.get("snapshot"));
  if (slugs.length === 0) return leadFailure(formData, "Корзина пуста");

  if (!isSupabaseConfigured) {
    return leadFailure(formData, "Сервер не настроен. Подключите Supabase.");
  }

  const supabase = await createClient();

  // Re-resolve items from the DB — never trust client-supplied titles/prices.
  // RLS limits rows to published items; only `in_stock` ones go into the заявка.
  const { data: rows, error: lookupError } = await supabase
    .from("items")
    .select("id, slug, title_ru, price, price_on_request, status")
    .in("slug", slugs);
  if (lookupError) {
    // Сбой БД — не «предметы недоступны»: главная заявка не должна терять лид с ложной причиной.
    logError("Поиск предметов корзины не удался", {
      scope: "submitCartInquiry",
      code: errorCode(lookupError),
    });
    return leadFailure(formData, LEAD_RETRY_ERROR);
  }

  const found = (rows as {
    id: string;
    slug: string;
    title_ru: string;
    price: number | null;
    price_on_request: boolean;
    status: string;
  }[]) ?? [];
  const inStock = found.filter((r) => r.status === "in_stock");
  const unavailable = found.filter((r) => r.status !== "in_stock");

  // Резерв и проданное называем по имени (§9), даже если в наличии не осталось ни одного (B-10).
  // Архивных и переименованных среди опубликованных нет — их корзина молча отбрасывает.
  if (unavailable.length > 0) {
    const names = unavailable.map((r) => r.title_ru).join(", ");
    const lead = inStock.length > 0 ? "Некоторые предметы" : "Предметы";
    return leadFailure(formData, `${lead} уже в резерве или проданы: ${names}. Уберите их из корзины.`);
  }
  if (inStock.length === 0) {
    return leadFailure(formData, "Выбранные предметы недоступны.");
  }

  const snapshot: SnapshotItem[] = inStock.map((r) => ({
    item_id: r.id,
    slug: r.slug,
    title: r.title_ru,
    price: r.price_on_request ? null : r.price,
  }));

  const attribution = await readAttribution();
  const total = snapshot.reduce((sum, i) => sum + (i.price ?? 0), 0);
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
    type: "reserve",
    customer_name: parsed.data.customer_name,
    phone: parsed.data.phone,
    email: parsed.data.email,
    telegram: parsed.data.telegram,
    message_ru: parsed.data.message_ru,
    items_snapshot: snapshot,
    total_estimate: total || null,
    source: "cart",
    },
    attribution,
    { scope: "submitCartInquiry" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить заявку. Попробуйте позже.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: parsed.data.customer_name,
    contact: parsed.data.phone ?? parsed.data.email ?? parsed.data.telegram ?? "",
    item: `корзина: ${snapshot.length} предм.`,
  });

  return { ok: true };
}
