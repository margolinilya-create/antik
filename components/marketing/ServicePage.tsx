import type { ReactNode } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildFaqJsonLd, buildServiceJsonLd } from "@/lib/seo/jsonld";

type Props = {
  path: "/sell" | "/concierge";
  label: string;
  title: string;
  intro: string;
  guide: string;
  steps: { title: string; text: string }[];
  example: string;
  questions: { q: string; a: string }[];
  children: ReactNode;
};

/** Видимый текст и поисковая разметка используют одни и те же условия. */
export function ServicePage({ path, label, title, intro, guide, steps, example, questions, children }: Props) {
  const selling = path === "/sell";
  const anchor = selling ? "valuation" : "selection";
  const formTitle = selling ? "Заявка на оценку" : "Заявка на подбор";
  return (
    <div className="space-y-10 sm:space-y-14">
      <JsonLd data={buildServiceJsonLd(path, title, intro)} />
      <JsonLd data={buildFaqJsonLd(questions)} />
      <Breadcrumbs crumbs={[{ name: "Главная", url: "/" }, { name: label, url: path }]} />

      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">{intro}</p>
        <a href={`#${anchor}`} className="gallery-text-link mt-3">
          {selling ? "Перейти к заявке на оценку" : "Перейти к заявке на подбор"} <span aria-hidden>↓</span>
        </a>
      </header>

      <section aria-labelledby="guide-title">
        <h2 id="guide-title" className="font-display text-3xl font-medium tracking-tight">{guide}</h2>
        <ol className="mt-6 grid gap-px border border-line bg-line md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="bg-bg p-5 sm:p-7">
              <p className="eyebrow text-accent" aria-hidden>{String(index + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 font-medium text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <section id={anchor} aria-labelledby="request-title" tabIndex={-1} className="min-w-0 scroll-mt-32">
          <h2 id="request-title" className="mb-6 font-display text-3xl font-medium tracking-tight">{formTitle}</h2>
          {children}
        </section>
        <div className="min-w-0 space-y-9">
          <section aria-labelledby="example-title" className="border-l border-accent pl-5">
            <h2 id="example-title" className="eyebrow text-accent">Пример описания</h2>
            <p className="mt-3 leading-relaxed">{example}</p>
          </section>
          <section aria-labelledby="questions-title">
            <h2 id="questions-title" className="font-display text-3xl font-medium tracking-tight">
              {selling ? "Об оценке и продаже" : "Как проходит подбор"}
            </h2>
            <dl className="mt-5 space-y-5">
              {questions.map(({ q, a }) => (
                <div key={q}>
                  <dt className="font-medium">{q}</dt>
                  <dd className="mt-2 leading-relaxed text-muted">{a}</dd>
                </div>
              ))}
            </dl>
            <Link href="/marki" className="gallery-text-link mt-4">Сравнить клейма фарфора в справочнике</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
