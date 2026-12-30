import Link from "next/link";
import { resolveEditorialMarkHref, type BrandEditorial } from "@/lib/knowledge/editorial";
import type { MarkSummary } from "@/lib/reference/types";
import { RichText } from "@/components/content/RichText";
import { BrandImage } from "./BrandImage";
import { BrandSource } from "./BrandSource";

export function BrandHistory({
  body,
  exampleInHeader = false,
  editorial,
  marks = [],
}: {
  exampleInHeader?: boolean;
  body?: string | null;
  editorial?: BrandEditorial | null;
  marks?: MarkSummary[];
}) {
  const timeline = editorial?.timeline ?? [];
  const text = body?.trim();
  const example = editorial?.contextualImage;
  const exampleMarkHref = resolveEditorialMarkHref(example?.markHref, marks);
  if (!text && timeline.length === 0 && !example) return null;
  return (
    <section id="brand-history" aria-labelledby="brand-history-title" className="scroll-mt-32 space-y-8">
      <div>
        {editorial?.historyTitle && <p className="eyebrow text-accent">История</p>}
        <h2 id="brand-history-title" className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          {editorial?.historyTitle || "История"}
        </h2>
      </div>
      {timeline.length > 0 && (
        <ol className="ml-1 space-y-7 border-l border-line pl-6 sm:ml-0 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10 sm:space-y-0 sm:border-l-0 sm:pl-0 lg:grid-cols-3">
          {timeline.map((entry) => (
            <li key={entry.year + entry.title} className="relative min-w-0 sm:border-t sm:border-line sm:pt-5">
              <span aria-hidden className="absolute -left-[1.75rem] top-3 size-1.5 rounded-full bg-accent sm:-top-[3px] sm:left-0" />
              <p className="font-display text-3xl font-medium leading-tight text-accent">{entry.year}</p>
              <h3 className="mt-3 text-base font-semibold leading-6">{entry.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-muted">{entry.text}</p>
              <BrandSource href={entry.sourceUrl} label={entry.sourceTitle || "Источник"} />
            </li>
          ))}
        </ol>
      )}
      {text && (timeline.length > 0 ? (
        <details className="border-y border-line py-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm leading-7 text-ink">Подробнее об истории</summary>
          <div className="max-w-3xl py-5"><RichText text={text} /></div>
        </details>
      ) : <div className="max-w-3xl"><RichText text={text} /></div>)}
      {example && exampleInHeader && <p className="max-w-3xl leading-relaxed">{example.description}</p>}
      {example && !exampleInHeader && (
        <div className="grid items-start gap-7 border-t border-line pt-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] md:gap-10">
          <BrandImage image={example} title={example.title} kindLabel="Музейная иллюстрация" mediaClassName="min-h-52" />
          <div className="max-w-2xl">
            <p className="eyebrow text-accent">Из музейного собрания</p>
            <h3 className="mt-3 font-display text-2xl font-medium leading-snug">{example.title}</h3>
            <p className="mt-5 text-base leading-relaxed text-muted">{example.description}</p>
            {exampleMarkHref && <Link href={exampleMarkHref} className="gallery-text-link mt-5">Изучить клеймо на предмете</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
