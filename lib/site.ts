import { env } from "@/lib/env";
import { messengerLinks, type MessengerChannels, type MessengerKind } from "@/lib/messengers";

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
  channels: MessengerChannels;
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
    registrationRegion: string;
    legalAddress: string | null;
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
  tagline: "Антиквариат с гарантией подлинности",
  // Заполняет владелец; null — не показываем (CLAUDE.md §2.4: никаких выдуманных контактов).
  phone: "+7 (951) 680-45-02",
  phoneHref: "tel:+79516804502",
  email: "reliqua.art@gmail.com",
  emailHref: "mailto:reliqua.art@gmail.com",
  // Мессенджеры: имя в Telegram, номер WhatsApp, ссылка на профиль MAX. Набор выбирает владелец.
  channels: { telegram: null, whatsapp: null, max: null },
  address: null,
  hours: null,
  // Владелец указал карточку ИП. Регион регистрации не является адресом галереи.
  legal: {
    entity: "ИП Бурдулюк Алла Александровна",
    inn: "519099709872",
    ogrn: "326784700344581",
    registrationRegion: "Санкт-Петербург",
    legalAddress: null,
  },
};

export function registrationLabel() {
  return site.legal.ogrn.length === 15 ? "ОГРНИП" : "ОГРН";
}

/** Подпись статей журнала: и под заголовком, и `author` в разметке Article. */
export const JOURNAL_AUTHOR = "Редакция RELIQUA";

export type ContactLink = {
  kind: "phone" | "email" | MessengerKind;
  label: string;
  href: string;
};

/** Только заполненные каналы связи. */
export function contactLinks(): ContactLink[] {
  const out: ContactLink[] = [];
  if (site.phone && site.phoneHref) out.push({ kind: "phone", label: site.phone, href: site.phoneHref });
  if (site.email && site.emailHref) out.push({ kind: "email", label: site.email, href: site.emailHref });
  return [...out, ...messengerLinks(site.channels)];
}

export const guarantees = [
  {
    title: "Гарантия подлинности",
    text: "Галерея гарантирует подлинность предметов. Экспертное заключение — по согласованию.",
  },
  {
    title: "Экспертиза и провенанс",
    text: "Уточните, что известно о происхождении, клейме и состоянии выбранного экземпляра.",
  },
  {
    title: "Персональный подбор",
    text: "Опишите предмет и укажите бюджет. При покупке через галерею подбор бесплатный.",
  },
] as const;
