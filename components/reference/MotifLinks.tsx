import Link from "next/link";
import { filtersToQuery, type MarkFilters } from "@/lib/reference/filters";
import { MOTIFS } from "@/lib/reference/vocab";
import { Crown, Shield, Star, Swords } from "lucide-react";

function DoubleEagle() {
  return (
    <svg aria-hidden="true" className="size-10 text-[#304e76]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <path d="M22 4v6m-3-3h6M22 18l-3-6-4-1-3 3h4l2 7M22 18l3-6 4-1 3 3h-4l-2 7" />
      <path d="M18 22 4 12l1 14 6-5-5 11 10-7-3 8 7-6m6-5 14-10-1 14-6-5 5 11-10-7 3 8-7-6M18 21h8v4l-4 5-4-5zM22 30l-5 9 5-2 5 2z" />
    </svg>
  );
}

const symbols = [
  ["crossed_swords", Swords], ["crown", Crown], ["double_eagle", DoubleEagle],
  ["shield", Shield], ["star", Star], ["monogram", null],
] as const;

export function MotifLinks({ filters = { page: 1 }, counts }: { filters?: MarkFilters; counts?: Map<string, number> }) {
  const available = symbols.filter(([key]) => !counts || counts.has(key));
  if (!available.length) return null;
  return (
    <nav aria-label="Клейма по рисунку" className="grid grid-cols-3 gap-y-5 border-y border-line py-5 sm:grid-cols-6 sm:py-7">
      {available.map(([key, Icon]) => (
        <Link key={key} href={`/marki${filtersToQuery(filters, { motif: key, page: 1 })}#results`}
          aria-current={filters.motif === key ? "true" : undefined}
          className="flex flex-col items-center gap-3 border-line text-center text-sm max-[380px]:text-xs hover:text-accent hover:underline aria-current:underline sm:border-l sm:text-sm sm:first:border-0">
          {Icon ? <Icon aria-hidden="true" className="size-10 text-[#304e76]" strokeWidth={1} /> :
            <svg aria-hidden="true" className="size-10 text-[#304e76]" viewBox="0 0 44 44" stroke="currentColor" fill="none">
              <path d="M5 36h12m10 0h12M7 36 22 6l15 30M13 25h18M7 10h8l8 24 8-24h7M11 10v26M34 10v26" />
            </svg>}
          <span className="max-w-full text-balance">{key === "crossed_swords" ? "Мечи" : MOTIFS[key]}{counts && <span className="ml-1 text-xs text-muted max-[380px]:ml-0 max-[380px]:block">{counts.get(key)}</span>}</span>
        </Link>
      ))}
    </nav>
  );
}
