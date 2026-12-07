import { ShieldCheck, BadgeCheck, Search } from "lucide-react";
import { guarantees } from "@/lib/site";

const icons = [ShieldCheck, BadgeCheck, Search];

export function GuaranteesStrip() {
  return (
    <section className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
      {guarantees.map((g, i) => {
        const Icon = icons[i] ?? ShieldCheck;
        return (
          <div key={g.title} className="bg-bg p-6">
            <Icon className="size-6 text-ink" strokeWidth={1} aria-hidden />
            {/* h2: полоса стоит сразу под h1 страницы (главная, «О галерее», «Гарантии»). */}
            <h2 className="mt-4 text-sm font-medium tracking-tight text-ink">
              {g.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{g.text}</p>
          </div>
        );
      })}
    </section>
  );
}
