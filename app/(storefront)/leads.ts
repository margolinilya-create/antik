"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { notifyNewInquiry, notifyNewSubscriber } from "@/lib/notify";
import { leadRateLimited } from "@/lib/ratelimit";
import { insertWithAttribution, readAttribution } from "@/lib/attribution-server";
import { describeAttribution } from "@/lib/attribution";
import { LEAD_RETRY_ERROR, honeypotTripped } from "@/lib/lead-guard";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { hasConsent, leadFailure, type LeadState } from "@/lib/lead-form";
import {
  contactInput,
  contactSchema,
  leadIssue,
  newsletterEmail,
  newsletterSource,
  parseOfferAmount,
} from "@/lib/validation/lead";

const RATE_ERROR = "Слишком много обращений. Попробуйте позже.";
const CONSENT_ERROR = "Подтвердите согласие на обработку персональных данных";

function notConfigured(formData: FormData): LeadState {
  return leadFailure(formData, "Сервер не настроен. Подключите Supabase.");
}

/**
 * Общие проверки заявки: форма (схема), согласие на обработку ПДн (152-ФЗ), лимит обращений.
 * Ошибка — с полем и введённым: форма покажет его снова (B-01, B-05).
 */
async function checkContact(formData: FormData) {
  const parsed = contactSchema.safeParse(contactInput(formData));
  if (!parsed.success) {
    const { error, field } = leadIssue(parsed.error);
    return { failure: leadFailure(formData, error, field) } as const;
  }
  if (!hasConsent(formData)) return { failure: leadFailure(formData, CONSENT_ERROR, "consent") } as const;
  if (await leadRateLimited()) return { failure: leadFailure(formData, RATE_ERROR) } as const;
  return { data: parsed.data } as const;
}

/**
 * Предмет по slug для заявки «предложение» / «запрос фото». Сбой поиска заявку не блокирует
 * (потерянный лид дороже), но пишется в журнал; предмет тогда опознаётся по slug в тексте заявки.
 */
async function findItemForLead(
  supabase: Awaited<ReturnType<typeof createClient>>,
  itemSlug: string | null,
  scope: string,
): Promise<{ itemId: string | null; lookupFailed: boolean }> {
  if (!itemSlug) return { itemId: null, lookupFailed: false };
  const { data, error } = await supabase
    .from("items")
    .select("id")
    .eq("slug", itemSlug)
    .maybeSingle();
  if (error) {
    logError("Поиск предмета для заявки не удался, заявка сохранена без привязки", {
      scope,
      code: errorCode(error),
    });
    return { itemId: null, lookupFailed: true };
  }
  return { itemId: (data as { id: string } | null)?.id ?? null, lookupFailed: false };
}

/** Строка для текста заявки, когда предмет не удалось привязать по `item_id`. */
function unlinkedItemNote(itemSlug: string | null, lookupFailed: boolean): string | null {
  return lookupFailed && itemSlug ? `Предмет (slug): ${itemSlug.slice(0, 200)}` : null;
}

/** Unique-violation (Postgres 23505) = already subscribed → treat as success. */
function isDuplicateSubscriber(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null | undefined;
  return e?.code === "23505" || /duplicate|unique/i.test(typeof e?.message === "string" ? e.message : "");
}

/** Newsletter / new-arrivals subscription. */
export async function subscribeNewsletter(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  const parsed = newsletterEmail.safeParse(formData.get("email"));
  if (!parsed.success) return leadFailure(formData, leadIssue(parsed.error).error, "email");
  const email = parsed.data;
  if (!hasConsent(formData)) return leadFailure(formData, CONSENT_ERROR, "consent");
  if (await leadRateLimited()) return leadFailure(formData, RATE_ERROR);
  if (!isSupabaseConfigured) return notConfigured(formData);
  const attribution = await readAttribution();
  const supabase = await createClient();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("subscribers").insert(row),
    { email, source: newsletterSource(formData.get("source")) },
    attribution,
    { scope: "subscribeNewsletter", isExpected: isDuplicateSubscriber },
  );
  const isDuplicate = isDuplicateSubscriber(error);
  if (error && !isDuplicate) {
    return leadFailure(formData, "Не удалось подписаться. Попробуйте позже.");
  }
  if (!error) await notifyNewSubscriber(email); // new subscriber only
  return { ok: true };
}

/** "Сделать предложение" — a price offer on a specific item. */
export async function makeOffer(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  // Сумма — первое поле формы, её ошибка — первой; до лимитера, как и остальная проверка полей.
  const offer = parseOfferAmount(formData.get("offer_amount"));
  if ("error" in offer) return leadFailure(formData, offer.error, "offer_amount");
  const amount = offer.amount;
  const checked = await checkContact(formData);
  if (checked.failure) return checked.failure;
  const contact = checked.data;
  if (!isSupabaseConfigured) return notConfigured(formData);

  const supabase = await createClient();
  const itemSlug = String(formData.get("item_slug") ?? "") || null;
  const { itemId, lookupFailed } = await findItemForLead(supabase, itemSlug, "makeOffer");
  const itemNote = unlinkedItemNote(itemSlug, lookupFailed);

  const attribution = await readAttribution();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
      item_id: itemId,
      type: "offer",
      customer_name: contact.customer_name,
      phone: contact.phone,
      email: contact.email,
      telegram: contact.telegram,
      message_ru: [contact.message_ru, itemNote].filter(Boolean).join("\n\n") || undefined,
      offer_amount: amount,
      source: "make_offer",
    },
    attribution,
    { scope: "makeOffer" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить предложение.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: contact.customer_name,
    contact: contact.phone ?? contact.email ?? contact.telegram ?? "",
    item: `предложение ${amount.toLocaleString("ru-RU")} ₽ · ${itemSlug ?? ""}`,
  });
  return { ok: true };
}

/** "Продать / оценка" — consignment & valuation request. */
export async function sellRequest(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  const checked = await checkContact(formData);
  if (checked.failure) return checked.failure;
  const contact = checked.data;
  if (!isSupabaseConfigured) return notConfigured(formData);

  const supabase = await createClient();
  const attribution = await readAttribution();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
      type: "sell",
      customer_name: contact.customer_name,
      phone: contact.phone,
      email: contact.email,
      telegram: contact.telegram,
      message_ru: contact.message_ru,
      source: "sell",
    },
    attribution,
    { scope: "sellRequest" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить заявку.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: contact.customer_name,
    contact: contact.phone ?? contact.email ?? contact.telegram ?? "",
    item: "продать / оценка",
  });
  return { ok: true };
}

/** "Подбор под запрос" — concierge / personal-sourcing request. */
export async function sourcingRequest(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  const checked = await checkContact(formData);
  if (checked.failure) return checked.failure;
  const contact = checked.data;
  if (!isSupabaseConfigured) return notConfigured(formData);

  const supabase = await createClient();
  const attribution = await readAttribution();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
      type: "sourcing",
      customer_name: contact.customer_name,
      phone: contact.phone,
      email: contact.email,
      telegram: contact.telegram,
      message_ru: contact.message_ru,
      source: "concierge",
    },
    attribution,
    { scope: "sourcingRequest" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить заявку.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: contact.customer_name,
    contact: contact.phone ?? contact.email ?? contact.telegram ?? "",
    item: "подбор под запрос",
  });
  return { ok: true };
}

/** "Запросить фото / видео / отчёт о состоянии" — extra-media request on an item. */
export async function requestInfo(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  const checked = await checkContact(formData);
  if (checked.failure) return checked.failure;
  const contact = checked.data;
  if (!isSupabaseConfigured) return notConfigured(formData);

  const supabase = await createClient();
  const itemSlug = String(formData.get("item_slug") ?? "") || null;
  const { itemId, lookupFailed } = await findItemForLead(supabase, itemSlug, "requestInfo");
  const itemNote = unlinkedItemNote(itemSlug, lookupFailed);

  const message = [
    contact.message_ru || "Прошу прислать дополнительные фото / видео и отчёт о состоянии предмета.",
    itemNote,
  ]
    .filter(Boolean)
    .join("\n\n");

  const attribution = await readAttribution();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
      item_id: itemId,
      type: "question",
      customer_name: contact.customer_name,
      phone: contact.phone,
      email: contact.email,
      telegram: contact.telegram,
      message_ru: message,
      source: "media_request",
    },
    attribution,
    { scope: "requestInfo" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить запрос.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: contact.customer_name,
    contact: contact.phone ?? contact.email ?? contact.telegram ?? "",
    item: `доп. материалы · ${itemSlug ?? ""}`,
  });
  return { ok: true };
}

/** «Сообщить, если освободится» — лист ожидания на предмет в резерве. */
export async function waitlistRequest(
  _prev: LeadState,
  formData: FormData,
): Promise<LeadState> {
  if (honeypotTripped(formData)) return { ok: true };
  const checked = await checkContact(formData);
  if (checked.failure) return checked.failure;
  const contact = checked.data;
  if (!isSupabaseConfigured) return notConfigured(formData);

  const supabase = await createClient();
  const itemSlug = String(formData.get("item_slug") ?? "");
  const { data, error: lookupError } = await supabase
    .from("items")
    .select("id, title_ru, status")
    .eq("slug", itemSlug)
    .maybeSingle();
  if (lookupError) {
    logError("Поиск предмета для листа ожидания не удался", {
      scope: "waitlistRequest",
      code: errorCode(lookupError),
    });
    return leadFailure(formData, LEAD_RETRY_ERROR);
  }
  const item = data as { id: string; title_ru: string; status: string } | null;
  if (item?.status === "in_stock") {
    return leadFailure(formData, "Предмет уже доступен — его можно приобрести на странице.");
  }
  if (!item || item.status !== "reserved") return leadFailure(formData, "Предмет недоступен.");

  const message = contact.message_ru || `Сообщить, если освободится: ${item.title_ru}`;

  const attribution = await readAttribution();
  const { error } = await insertWithAttribution(
    (row) => supabase.from("inquiries").insert(row),
    {
      item_id: item.id,
      type: "waitlist",
      customer_name: contact.customer_name,
      phone: contact.phone,
      email: contact.email,
      telegram: contact.telegram,
      message_ru: message,
      source: "waitlist",
    },
    attribution,
    { scope: "waitlistRequest" },
  );
  if (error) return leadFailure(formData, "Не удалось отправить заявку.");

  await notifyNewInquiry({
    source: describeAttribution(attribution),
    name: contact.customer_name,
    contact: contact.phone ?? contact.email ?? contact.telegram ?? "",
    item: `лист ожидания · ${item.title_ru}`,
  });
  return { ok: true };
}
