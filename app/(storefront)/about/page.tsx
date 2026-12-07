import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { ContactChannels } from "@/components/marketing/ContactChannels";
import { contactLinks, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/about",
  title: "О галерее — экспертиза и провенанс",
  description:
    "Антикварная галерея с экспертизой и провенансом: атрибуция, честное описание состояния, персональный подбор. Продажа уникальных предметов.",
});

const stats = [
  { value: "100%", label: "предметов с атрибуцией" },
  { value: "Под запрос", label: "персональный подбор редких предметов" },
];

export default function AboutPage() {
  return (
    <div className="space-y-16">
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "О галерее", url: "/about" },
        ]}
      />

      <header className="max-w-3xl">
        <p className="eyebrow text-accent">О галерее</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Антиквариат, которому можно доверять
        </h1>
        <p className="mt-6 text-lg font-light leading-relaxed text-muted">
          {site.name} — кураторская галерея антиквариата. Мы отбираем предметы с
          прозрачной историей, проверяем подлинность и честно описываем
          состояние. Наша задача — чтобы каждая покупка приносила уверенность и
          удовольствие коллекционеру.
        </p>
      </header>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {stats.map((s) => (
          <div key={s.label} className="bg-bg p-7 text-center">
            <p className="text-3xl font-light text-accent">{s.value}</p>
            <p className="mt-2 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="max-w-3xl space-y-4 text-[0.95rem] leading-[1.8] text-ink/85">
        <h2 className="text-xl font-light tracking-tight text-ink">Экспертиза и подход</h2>
        <div className="gold-rule w-16" />
        <p>
          Каждый предмет в нашей галерее проходит профессиональную оценку. Мы
          изучаем происхождение, период создания, сохранность и художественную
          ценность, чтобы предоставить достоверную информацию и обеспечить
          уверенность при выборе.
        </p>
        <p>
          Мы придерживаемся принципов прозрачности, экспертности и уважения к
          истории каждого произведения, предлагая только тщательно отобранные
          предметы искусства и антиквариата.
        </p>
      </section>

      <GuaranteesStrip />

      {(contactLinks().length > 0 || site.address || site.hours) && (
        <section className="max-w-3xl">
          <h2 className="mb-4 text-xl font-light tracking-tight">Связаться с нами</h2>
          <ContactChannels />
          {(site.address || site.hours) && (
            <p className="mt-4 text-sm text-muted">
              {[site.address && `${site.address.city}, ${site.address.street}`, site.hours]
                .filter(Boolean)
                .join(". ")}
              .
            </p>
          )}
        </section>
      )}
    </div>
  );
}
