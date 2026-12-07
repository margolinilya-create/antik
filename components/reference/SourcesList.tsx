import type { Source } from "@/lib/reference/types";

const RELIABILITY: Record<Source["reliability"], string> = {
  primary: "первоисточник",
  authoritative: "справочник",
  secondary: "вторичный",
};

/** Источники фактов. Внешние ссылки — только http(s), без передачи веса (nofollow). */
export function SourcesList({ sources, title = "Источники" }: { sources: Source[]; title?: string }) {
  if (sources.length === 0) return null;
  return (
    <section aria-labelledby="sources-title" className="max-w-3xl">
      <h2 id="sources-title" className="text-xl font-light tracking-tight">
        {title}
      </h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
        {sources.map((s) => {
          const label = [s.author, s.title, s.publisher, s.year].filter(Boolean).join(", ");
          return (
            <li key={s.id}>
              {s.url && /^https?:\/\//i.test(s.url) ? (
                <a
                  href={s.url}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-ink link-underline pb-0.5 hover:text-accent"
                >
                  {label}
                </a>
              ) : (
                <span className="text-ink">{label}</span>
              )}
              {s.locator && <span>, {s.locator}</span>}
              <span className="text-faint"> · {RELIABILITY[s.reliability]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
