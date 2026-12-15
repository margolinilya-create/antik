import Image from "next/image";
import Link from "next/link";
import type { BrandIdentity } from "@/lib/knowledge/identity";
import { BrandSource } from "./BrandSource";

/** Compact introduction. Product and museum photographs belong in the page body. */
export function BrandHeader({
  title,
  originalName,
  meta = [],
  intro,
  identity,
  eyebrow,
}: {
  title: string;
  originalName?: string | null;
  meta?: string[];
  intro?: string | null;
  identity?: BrandIdentity | null;
  eyebrow?: string;
}) {
  const details = [...new Set([originalName, ...meta].filter((value): value is string => Boolean(value?.trim())))];
  const picture = identity && (
    <Image
      src={identity.src}
      alt={identity.alt}
      width={identity.width}
      height={identity.height}
      sizes="144px"
      className={(identity.kind === "logo"
        ? "h-auto max-h-14 w-auto max-w-36 object-contain"
        : "h-auto max-h-16 w-auto max-w-24 object-contain") + (identity.needsDarkBackground ? " bg-ink p-2" : "")}
    />
  );
  return (
    <header className="max-w-4xl">
      {identity && (
        <figure className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1">
          {identity.kind === "historical-mark" ? (
            <Link href={identity.sourceUrl} aria-label={`Открыть клеймо · ${identity.alt}`}>{picture}</Link>
          ) : picture}
          <figcaption className="min-w-0">
            <p className="text-xs leading-5 text-muted">{identity.caption}</p>
            {identity.credit && <p className="text-xs leading-5 text-muted">{identity.credit}</p>}
            <BrandSource href={identity.sourceUrl} label={identity.sourceTitle} />
          </figcaption>
        </figure>
      )}
      {eyebrow && <p className="eyebrow mb-3 text-accent">{eyebrow}</p>}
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
