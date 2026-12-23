import Link from "next/link";
import { directions, groups } from "@/lib/knowledge/directions";
import { publishedSignatures } from "@/lib/knowledge/signature-index";

export function Directory({ quick = false }: { quick?: boolean }) {
  const links = directions(publishedSignatures.length > 0);
  if (quick) return (
    <nav aria-label="Быстрые ссылки" className="flex flex-wrap items-center justify-between gap-x-1 text-xs sm:text-sm">
      {links.map(({ href, quick }) => href && quick && (
        <Link key={href} href={href} className="flex min-h-11 items-center hover:underline">{quick}</Link>
      ))}
      <a href="#directions" className="flex min-h-11 items-center font-semibold text-accent">Все ↓</a>
    </nav>
  );
  return (
    <nav aria-label="Разделы для коллекционера" id="directions" className="scroll-mt-24 border-t border-line pt-7 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl sm:text-4xl">Направления <sup className="font-sans text-xs text-accent">{links.length}</sup></h2>
        <Link href="/journal" className="gallery-text-link">Журнал →</Link>
      </div>
      {groups.map((label, index) => (
        <div key={label} className="mt-7 sm:mt-10">
          <h3 className="eyebrow flex items-center gap-3 text-accent after:h-px after:flex-1 after:bg-line">
            <span aria-hidden="true" className="font-display text-base">0{index + 1}</span>{label}
          </h3>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {links.filter(d => d.group === index).map(({ name, description, href, path }) => {
              const content = <>
                <svg aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"
                  className={`size-10 shrink-0 xl:size-12 ${href ? "text-[#304e76]" : "text-muted"}`}>
                  <path d={path} />
                </svg>
                <span>
                  <span className="block font-display text-xl leading-tight xl:text-2xl">{name}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted sm:text-sm">{href ? description : "В разработке"}</span>
                </span>
              </>;
              const layout = "flex h-full min-h-20 items-center gap-3 py-4 sm:min-h-28 xl:gap-5";
              return (
                <li key={name} className="border-b border-line">
                  {href ? (
                    <Link href={href} className={layout + " hover:bg-surface hover:text-accent"}>
                      {content}<span aria-hidden="true" className="ml-auto text-accent">→</span>
                    </Link>
                  ) : <div className={layout + " text-muted"}>{content}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
