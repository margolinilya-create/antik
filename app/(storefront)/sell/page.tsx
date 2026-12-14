import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SellForm } from "@/components/marketing/SellForm";

export const metadata: Metadata = pageMeta({
  path: "/sell",
  title: "Продать антиквариат — бесплатная оценка",
  description:
    "Предложите галерее антикварный фарфор, стекло, серебро или другой предмет. Как описать состояние, показать клеймо и получить бесплатную оценку.",
});

const steps = [
  { n: "01", t: "Опишите предмет", d: "Укажите размеры, состояние и всё, что известно о происхождении. Если есть сколы или следы реставрации, опишите их." },
  { n: "02", t: "Покажите детали", d: "Добавьте ссылку на фото предмета целиком, основания, клейм и повреждений. Проверьте, что снимки открываются без регистрации." },
  { n: "03", t: "Обсудите условия", d: "Оставьте контакт для ответа. Если предмет заинтересует галерею, обсудим цену и возможные условия продажи." },
];

export default function SellPage() {
  return (
    <div className="space-y-14">
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Продать / оценка", url: "/sell" },
        ]}
      />

      <header className="max-w-2xl">
        <p className="eyebrow text-accent">Бесплатная оценка</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Продать антиквариат
        </h1>
        <p className="mt-6 leading-relaxed text-muted">
          Предложите галерее фарфор, художественное стекло, серебро, живопись
          или другой предмет. Для первой оценки расскажите о нём и покажите
          фотографии. Условия возможной продажи согласуем с вами отдельно.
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
        <h2 className="mb-6 text-xl font-light tracking-tight">Заявка на оценку</h2>
        <SellForm />
      </section>
    </div>
  );
}

