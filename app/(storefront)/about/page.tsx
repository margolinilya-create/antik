import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { ContactChannels } from "@/components/marketing/ContactChannels";
import { contactLinks, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/about",
  title: "О галерее антиквариата",
  description:
    "Познакомьтесь с галереей RELIQUA. Как выбрать предмет, запросить фотографии, уточнить происхождение и состояние или заказать подбор для коллекции.",
});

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
          Антикварная галерея RELIQUA
        </h1>
        <p className="mt-6 text-lg font-light leading-relaxed text-muted">
          В коллекции — фарфор, художественное стекло, серебро, живопись и предметы
          интерьера. Каждый экземпляр представлен в единственном числе. В карточке
          можно рассмотреть фотографии, уточнить состояние и запросить стоимость.
        </p>
      </header>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2">
        <Link href="/concierge" className="bg-bg p-7 text-center hover:bg-surface">
          <h2 className="text-2xl font-light text-accent">Подобрать предмет</h2>
          <p className="mt-2 text-sm text-muted">Опишите модель или пришлите ссылку на похожий экземпляр.</p>
        </Link>
        <Link href="/sell" className="bg-bg p-7 text-center hover:bg-surface">
          <h2 className="text-2xl font-light text-accent">Предложить антиквариат</h2>
          <p className="mt-2 text-sm text-muted">Расскажите о предмете и приложите ссылку на фотографии для бесплатной оценки.</p>
        </Link>
      </section>

      <section className="max-w-3xl space-y-4 text-[0.95rem] leading-[1.8] text-ink/85">
        <h2 className="text-xl font-light tracking-tight text-ink">Экспертиза и подход</h2>
        <div className="gold-rule w-16" />
        <p>
          При выборе фарфора обратите внимание на клеймо и основание, у стекла —
          на подпись, края и следы износа. По одному знаку трудно установить
          историю вещи. Сопоставьте его с формой, материалом и декором.
          Для сравнения загляните в <Link className="underline underline-offset-4" href="/marki">справочник клейм</Link>.
        </p>
        <p>
          Галерея гарантирует подлинность предметов. Если вам нужно экспертное
          заключение, обсудите его с галереей до покупки.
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
