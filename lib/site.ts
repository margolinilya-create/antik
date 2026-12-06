import { env } from "@/lib/env";

/**
 * Central site / brand constants (NAP — name, address, phone). Used by the
 * footer, contact components and Organization/LocalBusiness JSON-LD.
 * Контакты — null, пока владелец не передал реальные данные.
 */
type Site = {
  name: string;
  legalName: string;
  wordmarkTagline: string;
  readonly url: string;
  tagline: string;
  phone: string | null;
  phoneHref: string | null;
  email: string | null;
  emailHref: string | null;
  telegram: string | null;
  telegramHref: string | null;
  whatsappHref: string | null;
  address: {
    region: string;
    city: string;
    street: string;
    postalCode: string;
    country: string;
  } | null;
  hours: string | null;
  legal: {
    entity: string;
    inn: string;
    ogrn: string;
    legalAddress: string;
    dataController: string;
  };
};

export const site: Site = {
  name: "RELIQUA",
  legalName: "Антикварная галерея RELIQUA",
  /** Latin tagline shown under the wordmark (matches the gallery reference). */
  wordmarkTagline: "FINE ANTIQUES & CURATED OBJECTS",
  get url() {
    return env.siteUrl;
  },
  tagline: "Антиквариат с провенансом и экспертизой",
  // Заполняет владелец; null — не показываем (CLAUDE.md §2.4: никаких выдуманных контактов).
  phone: null,
  phoneHref: null,
  email: null,
  emailHref: null,
  telegram: null,
  telegramHref: null,
  whatsappHref: null,
  address: null,
  hours: null,
  /**
   * Legal requisites for 152-ФЗ / public offer. PLACEHOLDERS — replace with the
   * gallery's real registration data before going live (verify with a lawyer).
   */
  legal: {
    entity: "ИП Фамилия Имя Отчество",
    inn: "000000000000",
    ogrn: "000000000000000",
    legalAddress: "121248, г. Москва, Кутузовский проспект, 12",
    dataController: "Антикварная галерея RELIQUA",
  },
};

export type ContactLink = {
  kind: "phone" | "email" | "telegram" | "whatsapp";
  label: string;
  href: string;
};

/** Только заполненные каналы связи. */
export function contactLinks(): ContactLink[] {
  const out: ContactLink[] = [];
  if (site.phone && site.phoneHref) out.push({ kind: "phone", label: site.phone, href: site.phoneHref });
  if (site.email && site.emailHref) out.push({ kind: "email", label: site.email, href: site.emailHref });
  if (site.telegramHref) out.push({ kind: "telegram", label: "Telegram", href: site.telegramHref });
  if (site.whatsappHref) out.push({ kind: "whatsapp", label: "WhatsApp", href: site.whatsappHref });
  return out;
}

export const guarantees = [
  {
    title: "Гарантия подлинности",
    text: "Каждый предмет проходит атрибуцию. Экспертное заключение — по запросу.",
  },
  {
    title: "Экспертиза и провенанс",
    text: "Прозрачная история, клейма и состояние описаны честно.",
  },
  {
    title: "Персональный подбор",
    text: "Найдём и атрибутируем предмет под ваш запрос — по коллекции и бюджету.",
  },
] as const;
