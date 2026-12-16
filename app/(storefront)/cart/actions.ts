"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { inquirySchema } from "@/lib/validation/inquiry";
import { notifyNewInquiry } from "@/lib/notify";
import { leadRateLimited } from "@/lib/ratelimit";
import { insertWithAttribution, readAttribution } from "@/lib/attribution-server";
import { LEAD_RETRY_ERROR, honeypotTripped } from "@/lib/lead-guard";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { leadFailure, type LeadState } from "@/lib/lead-form";
import { contactInput, leadIssue } from "@/lib/validation/lead";

/** Состояние формы корзины — общее с остальными формами заявок (`lib/lead-form.ts`). */
export type CartInquiryState = LeadState;

interface SnapshotItem {
  currency: string;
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
    const slugs = new Set<string>();
    for (const item of arr) {
      if (typeof item?.slug !== "string" || !item.slug) continue;
      slugs.add(item.slug);
      if (slugs.size > MAX_CART) break;
    }
    return [...slugs];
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
  if (slugs.length > MAX_CART) {
    return leadFailure(formData, `В одной заявке может быть не больше ${MAX_CART} предметов. Уберите лишние и повторите отправку.`);
  }

  if (!isSupabaseConfigured) {
    return leadFailure(formData, "Сервер не настроен. Подключите Supabase.");
  }

  const supabase = await createClient();

  // Re-resolve items from the DB — never trust client-supplied titles/prices.
  // RLS limits rows to published items; only `in_stock` ones go into the заявка.
  const { data: rows, error: lookupError } = await supabase
    .from("items")
    .select("id, slug, title_ru, price, currency, price_on_request, status")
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
    currency: string;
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
    currency: r.currency,
    slug: r.slug,
    title: r.title_ru,
    price: r.price_on_request ? null : r.price,
  }));

  const attribution = await readAttribution();
  const currencies = new Set(snapshot.filter((item) => item.price != null).map((item) => item.currency));
  const total = currencies.size === 1 ? snapshot.reduce((sum, i) => sum + (i.price ?? 0), 0) : null;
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

  await notifyNewInquiry("reserve");

  return { ok: true };
}
