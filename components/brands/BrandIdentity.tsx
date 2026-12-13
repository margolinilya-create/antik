import type { BrandIdentity as IdentityData } from "@/lib/knowledge/identity";
import type { BrandEditorialImage } from "@/lib/knowledge/editorial";
import { BrandImage } from "./BrandImage";

export function BrandIdentity({
  identity,
  symbolHistory,
}: {
  identity?: IdentityData | null;
  symbolHistory?: BrandEditorialImage | null;
}) {
  if (!identity && !symbolHistory) return null;
  return (
    <section id="brand-signs" aria-labelledby="brand-signs-title" className="scroll-mt-32 space-y-8">
      <div>
        <p className="eyebrow text-accent">Логотипы и клейма</p>
        <h2 id="brand-signs-title" className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          {identity?.kind === "logo" ? "Фирменный знак" : "Исторические знаки"}
        </h2>
      </div>
      <div className={"grid gap-px border border-line bg-line " + (identity && symbolHistory ? "md:grid-cols-2" : "max-w-3xl")}>
        {identity && (
          <div className="min-w-0 bg-bg p-5 sm:p-7">
            <p className="text-sm leading-6 text-accent">{identity.kind === "logo" ? "Фирменный знак" : "Историческое клеймо"}</p>
            <h3 className="mb-5 mt-2 font-display text-xl font-medium leading-snug">{identity.caption}</h3>
            <BrandImage image={identity} title={identity.caption} kindLabel={identity.kind === "logo" ? "Современный фирменный знак" : "Историческое клеймо"} />
          </div>
        )}
        {symbolHistory && (
          <div className="min-w-0 bg-bg p-5 sm:p-7">
            <p className="text-sm leading-6 text-accent">История клейм</p>
            <h3 className="mb-5 mt-2 font-display text-xl font-medium leading-snug">{symbolHistory.title}</h3>
            <BrandImage image={symbolHistory} title={symbolHistory.title} kindLabel="Исторические клейма" />
          </div>
        )}
      </div>
    </section>
  );
}
