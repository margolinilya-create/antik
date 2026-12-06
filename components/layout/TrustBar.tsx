/**
 * Thin site-wide trust strip, shown above the header on every storefront
 * page. Compact echo of the homepage GuaranteesStrip. На телефоне пункты
 * переносятся на вторую строку, а не уезжают за край: прокручиваемую полосу
 * не видно и с клавиатуры до неё не добраться.
 */
const POINTS = [
  "Гарантия подлинности",
  "Экспертиза и провенанс",
  "Персональный подбор",
];

export function TrustBar() {
  return (
    <aside aria-label="Преимущества галереи" className="border-b border-line bg-elevated/60">
      <ul className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-5 py-2 text-[0.62rem] uppercase tracking-[0.16em] text-faint sm:gap-x-6">
        {POINTS.map((p, i) => (
          <li key={p} className="flex items-center gap-x-6 whitespace-nowrap">
            {i > 0 && (
              <span aria-hidden className="hidden text-line sm:inline">
                ·
              </span>
            )}
            {p}
          </li>
        ))}
      </ul>
    </aside>
  );
}
