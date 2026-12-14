import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SourcingForm } from "@/components/marketing/SourcingForm";

export const metadata: Metadata = pageMeta({
  path: "/concierge",
  title: "Подбор антиквариата под запрос — консьерж-сервис",
  description:
    "Подбор антиквариата под заказ. Опишите нужную модель, укажите размеры и бюджет. При покупке через галерею RELIQUA подбор бесплатный.",
});

const steps = [
  { n: "01", t: "Опишите предмет", d: "Укажите фабрику, название модели, размеры и примерный бюджет. Добавьте ссылку на фотографию или на карточку проданного предмета." },
  { n: "02", t: "Уточните пожелания", d: "Нужна точная пара или подойдёт близкий вариант? Напишите, какие отличия в цвете, декоре и состоянии допустимы." },
  { n: "03", t: "Рассмотрите варианты", d: "Когда найдётся подходящий экземпляр, вы сможете обсудить его состояние, запросить снимки и уточнить цену." },
];

export default function ConciergePage() {
  return (
    <div className="space-y-14">
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Подбор под запрос", url: "/concierge" },
        ]}
      />

      <header className="max-w-2xl">
        <p className="eyebrow text-accent">Консьерж-сервис</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Подбор под запрос
        </h1>
        <p className="mt-6 leading-relaxed text-muted">
          Ищете блюдце к фарфоровой чашке, парную статуэтку или вазу определённой
          модели? Расскажите, что нужно для вашей коллекции. При покупке через
          галерею подбор бесплатный.
        </p>
      </header>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="bg-bg p-7">
            <p className="text-2xl font-light text-accent">{s.n}</p>
            <h2 className="mt-3 text-base font-medium text-ink">{s.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
          </div>
        ))}
      </section>

      <section className="max-w-xl">
        <h2 className="mb-6 text-xl font-light tracking-tight">Заявка на подбор</h2>
        <SourcingForm />
      </section>
    </div>
  );
}
