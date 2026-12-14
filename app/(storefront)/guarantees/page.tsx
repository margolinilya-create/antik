import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { ContactChannels } from "@/components/marketing/ContactChannels";
import { contactLinks } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/guarantees",
  title: "Гарантия подлинности антиквариата",
  description:
    "Галерея RELIQUA гарантирует подлинность предметов. Как уточнить состояние, запросить дополнительные фотографии и согласовать экспертное заключение.",
});

const blocks = [
  {
    title: "Подлинность и экспертиза",
    items: [
      "При обсуждении атрибуции можно уточнить сведения о клеймах, материалах и происхождении вещи.",
      "Экспертное заключение предоставляется по согласованию.",
      "Гарантируем подлинность предметов.",
    ],
  },
  {
    title: "Состояние и описание",
    items: [
      "Если для вас важны сколы, трещины или следы реставрации, укажите это в заявке.",
      "В карточке предмета можно запросить фотографии отдельных деталей или видео.",
    ],
  },
  {
    title: "Подбор и сопровождение",
    items: [
      "Персональный подбор предметов под ваш запрос, коллекцию и бюджет.",
      "Возможность и срок резерва согласуем отдельно.",
      "При покупке через галерею подбор бесплатный.",
    ],
  },
];

export default function GuaranteesPage() {
  return (
    <div className="space-y-14">
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Гарантии", url: "/guarantees" },
        ]}
      />

      <header className="max-w-2xl">
        <p className="eyebrow text-accent">Условия покупки</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Гарантии
        </h1>
        <p className="mt-6 leading-relaxed text-muted">
          Галерея гарантирует подлинность предметов. До покупки можно уточнить состояние
          конкретного экземпляра и обсудить возможность получения экспертного заключения.
        </p>
      </header>

      <GuaranteesStrip />

      <div className="grid gap-10 md:grid-cols-3">
        {blocks.map((b) => (
          <section key={b.title}>
            <h2 className="text-lg font-light tracking-tight">{b.title}</h2>
            <div className="gold-rule my-4 w-12" />
            <ul className="space-y-3 text-sm leading-relaxed text-muted">
              {b.items.map((it) => (
                <li key={it} className="flex gap-2.5">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
                  {it}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {contactLinks().length > 0 && (
        <section className="max-w-2xl">
          <h2 className="mb-4 text-lg font-light tracking-tight">Остались вопросы?</h2>
          <ContactChannels />
        </section>
      )}
    </div>
  );
}
