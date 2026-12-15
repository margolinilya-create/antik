import Link from "next/link";

/** После сверки марки посетитель может предложить предмет или подобрать пару. */
export function MarkServices() {
  return (
    <section aria-labelledby="mark-help" className="border-y border-line py-6">
      <h2 id="mark-help" className="font-display text-2xl font-medium tracking-tight">
        Оценка и подбор фарфора
      </h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
        Чтобы обсудить продажу, покажите предмет целиком и клеймо крупным планом.
        Если ищете пару, укажите размеры и добавьте снимок росписи.
      </p>
      <div className="mt-2 flex flex-wrap gap-x-7">
        <Link href="/sell" className="gallery-text-link">Бесплатная оценка фарфора по фото</Link>
        <Link href="/concierge" className="gallery-text-link">Подобрать пару к предмету</Link>
      </div>
    </section>
  );
}
