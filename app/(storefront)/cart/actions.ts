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

export interface CartInquiryState {
  ok?: boolean;
  error?: string;
}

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
  const parsed = inquirySchema.safeParse({
    type: "reserve",
    customer_name: formData.get("customer_name"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    telegram: formData.get("telegram") || undefined,
    message_ru: formData.get("message_ru") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля формы" };
  }

  // 152-ФЗ personal-data consent is required.
  if (formData.get("consent") !== "1") {
    return { error: "Подтвердите согласие на обработку персональных данных" };
  }

  if (await leadRateLimited()) {
    return { error: "Слишком много обращений. Попробуйте позже." };
  }

  const slugs = parseSlugs(formData.get("snapshot"));
  if (slugs.length === 0) return { error: "Корзина пуста" };

  if (!isSupabaseConfigured) {
    return { error: "Сервер не настроен. Подключите Supabase." };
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
    return { error: LEAD_RETRY_ERROR };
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

  if (inStock.length === 0) {
    return { error: "Выбранные предметы недоступны." };
  }
  if (unavailable.length > 0) {
    return {
      error: `Некоторые предметы уже в резерве или проданы: ${unavailable
        .map((r) => r.title_ru)
        .join(", ")}. Уберите их из корзины.`,
    };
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
  if (error) return { error: "Не удалось отправить заявку. Попробуйте позже." };

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: parsed.data.customer_name,
    contact: parsed.data.phone ?? parsed.data.email ?? parsed.data.telegram ?? "",
    item: `корзина: ${snapshot.length} предм.`,
  });

  return { ok: true };
}
