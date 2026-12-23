import Link from "next/link";
import { registrationLabel, site } from "@/lib/site";
import { COLLECTORS_PATH, KNOWLEDGE_SECTIONS } from "@/lib/knowledge/navigation";
import { FooterNewsletter } from "@/components/layout/FooterNewsletter";
import { ContactChannels } from "@/components/marketing/ContactChannels";
import { CookieSettingsButton } from "@/components/marketing/CookieSettingsButton";
import type { TaxonomyLink } from "@/lib/queries/taxonomy";
import { isLegalStub } from "@/scripts/launch-markers.mjs";

const COLS = [
  {
    title: "Коллекция",
    links: [
      { href: "/catalog", label: "Весь каталог" },
      { href: "/favorites", label: "Избранное" },
    ],
  },
  {
    title: "Коллекционеру",
    href: COLLECTORS_PATH,
    links: KNOWLEDGE_SECTIONS.map(({ href, label }) => ({ href, label })),
  },
  {
    title: "Галерея",
    links: [
      { href: "/about", label: "О галерее" },
      { href: "/guarantees", label: "Гарантии" },
      { href: "/concierge", label: "Подбор под запрос" },
      { href: "/sell", label: "Продать / оценка" },
      { href: "/faq", label: "Вопросы и ответы" },
    ],
  },
];

/**
 * Подвал витрины. `categories` — видимые разделы (их лендинги): внутренние ссылки на каждый
 * лендинг раздела с любой страницы, в колонке «Коллекция».
 */
export function SiteFooter({ categories = [] }: { categories?: TaxonomyLink[] }) {
  const cols = [
    {
      ...COLS[0],
      links: [
        ...COLS[0].links,
        ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name_ru })),
      ],
    },
    ...COLS.slice(1),
  ];
  return (
    <footer className="mt-28 border-t border-line">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-x-6 gap-y-12 px-5 py-16 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[minmax(14rem,1.5fr)_repeat(3,minmax(0,1fr))_minmax(17rem,2fr)] xl:gap-x-10">
        <div>
          <p className="font-display text-xl tracking-[0.3em] text-ink">
            {site.name}
          </p>
          <p className="mt-1.5 text-[0.5rem] tracking-[0.32em] text-faint">
            {site.wordmarkTagline}
          </p>
          <div className="gold-rule my-4 max-w-[100px]" />
          <p className="text-sm leading-relaxed text-muted">{site.tagline}.</p>
          <ContactChannels variant="list" className="mt-4 max-w-64 text-sm" />
          {(site.address || site.hours) && (
            <ul className="mt-2 space-y-1.5 text-sm text-muted">
              {site.address && <li>{site.address.city}, {site.address.street}</li>}
              {site.hours && <li className="text-faint">{site.hours}</li>}
            </ul>
          )}
        </div>

        {cols.map((c) => (
          <div key={c.title}>
            <p className="eyebrow">
              {c.href ? <Link href={c.href} className="hover:text-ink">{c.title}</Link> : c.title}
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-muted transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Форме подписки — двойная ширина, чтобы поле почты не сжималось между колонками. */}
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="eyebrow">Новые поступления</p>
          <p className="mt-4 mb-3 text-sm text-muted">
            Подпишитесь — сообщим о новинках первыми.
          </p>
          <FooterNewsletter />
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-5 py-6 text-[0.72rem] uppercase tracking-[0.14em] text-faint sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.legalName} · Все предметы уникальны</span>
          {/* Поле касания ссылок — 24 px в высоту (WCAG 2.5.8). */}
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/politika-konfidencialnosti" className="inline-flex min-h-6 items-center transition-colors hover:text-ink">
              Политика конфиденциальности
            </Link>
            <Link href="/oferta" className="inline-flex min-h-6 items-center transition-colors hover:text-ink">
              Оферта
            </Link>
            {/* Кнопка не наследует text-transform от строки — uppercase явно. */}
            <CookieSettingsButton className="inline-flex min-h-6 items-center uppercase transition-colors hover:text-ink" />
          </span>
        </div>
        {/* Реквизиты — только настоящие (§2.4): заглушки подвал не показывает, check:launch падает. */}
        {!isLegalStub(site.legal) && (
          <div className="mx-auto max-w-[1280px] px-5 pb-6 text-[0.68rem] normal-case tracking-normal text-faint">
            {site.legal.entity} · ИНН {site.legal.inn} · {registrationLabel()} {site.legal.ogrn}
          </div>
        )}
      </div>
    </footer>
  );
}

