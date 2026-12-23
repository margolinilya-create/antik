import Link from "next/link";
import { filtersToQuery, type MarkFilters } from "@/lib/reference/filters";
import { MOTIFS } from "@/lib/reference/vocab";
import { Anchor, Crown, Shield, Star, Swords } from "lucide-react";

const symbols = [
  ["crossed_swords", Swords], ["crown", Crown], ["anchor", Anchor],
  ["shield", Shield], ["star", Star], ["monogram", null],
] as const;

export function MotifLinks({ filters = { page: 1 } }: { filters?: MarkFilters }) {
  return (
    <nav aria-label="Клейма по рисунку" className="grid grid-cols-3 gap-y-5 border-y border-line py-5 sm:grid-cols-6 sm:py-7">
      {symbols.map(([key, Icon]) => (
        <Link key={key} href={`/marki${filtersToQuery(filters, { motif: key, page: 1 })}#results`}
          aria-current={filters.motif === key ? "true" : undefined}
          className="flex flex-col items-center gap-3 border-line text-center text-sm hover:text-accent hover:underline aria-current:underline sm:border-l sm:text-sm sm:first:border-0">
          {Icon ? <Icon aria-hidden="true" className="size-10 text-[#304e76]" strokeWidth={1} /> :
            <svg aria-hidden="true" className="size-10 text-[#304e76]" viewBox="0 0 44 44" stroke="currentColor" fill="none">
              <path d="M5 36h12m10 0h12M7 36 22 6l15 30M13 25h18M7 10h8l8 24 8-24h7M11 10v26M34 10v26" />
            </svg>}
          {key === "crossed_swords" ? "Мечи" : MOTIFS[key]}
        </Link>
      ))}
    </nav>
  );
}
