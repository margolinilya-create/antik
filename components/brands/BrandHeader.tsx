/** Compact introduction. Product and museum photographs belong in the page body. */
export function BrandHeader({
  title,
  originalName,
  meta = [],
  intro,
}: {
  title: string;
  originalName?: string | null;
  meta?: string[];
  intro?: string | null;
}) {
  const details = [...new Set([originalName?.trim().toLowerCase() === title.trim().toLowerCase() ? null : originalName, ...meta].filter((value): value is string => Boolean(value?.trim())))];
  return (
    <header className="max-w-4xl">
      <h1 className="font-display text-4xl font-medium leading-[1.12] tracking-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">
        {title}
      </h1>
      {details.length > 0 && (
        <p className="mt-4 text-sm leading-6 text-muted">{details.join(" · ")}</p>
      )}
      {intro?.trim() && (
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-ink/85 sm:text-lg">{intro}</p>
      )}
    </header>
  );
}
