import Link from "next/link";
import { directions, groups } from "@/lib/knowledge/directions";
import { publishedSignatures } from "@/lib/knowledge/signature-index";

export function Directory({ quick = false }: { quick?: boolean }) {
  const links = directions(publishedSignatures.length > 0);
  if (quick) return (
    <nav aria-label="Быстрые ссылки" className="hidden sm:flex flex-wrap items-center justify-between gap-x-1 text-xs sm:text-sm">
      {links.map(({ href, quick }) => href && quick && (
        <Link key={href} href={href} className="flex min-h-11 items-center hover:underline">{quick}</Link>
      ))}
      <a href="#directions" className="flex min-h-11 items-center font-semibold text-accent">Все ↓</a>
    </nav>
  );
  const planned = links.filter(d => !d.href);
  return (
    <nav aria-label="Разделы для коллекционера" id="directions" className="scroll-mt-24 sm:border-t border-line sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-2 max-sm:border-b max-sm:border-line max-sm:pb-1">
        <h2 className="font-display text-2xl sm:text-4xl">Направления <sup className="font-sans text-xs text-accent">{links.length}</sup></h2>
        <Link href="/journal" className="gallery-text-link max-sm:text-[15px]">Журнал →</Link>
      </div>
      {groups.map((label, index) => (
        <div key={label} className="sm:mt-10">
          <h3 className="eyebrow max-sm:hidden flex items-center gap-3 text-accent after:h-px after:flex-1 after:bg-line">
            <span aria-hidden="true" className="font-display text-base">0{index + 1}</span>{label}
          </h3>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {links.filter(d => d.group === index).map(d => (
              <Direction key={d.name} direction={d} desktopOnly={!d.href} />
            ))}
          </ul>
        </div>
      ))}
      {planned.length > 0 && (
        <details className="group border-b border-line bg-surface px-3 sm:hidden">
          <summary className="flex min-h-[54px] cursor-pointer items-center justify-between text-[15px] font-semibold text-accent">
            В разработке · {planned.length}
            <span aria-hidden="true" className="text-xl font-normal group-open:rotate-45">+</span>
          </summary>
          <ul>{planned.map(d => <Direction key={d.name} direction={d} />)}</ul>
        </details>
      )}
    </nav>
  );
}

function Direction({ direction, desktopOnly }: {
  direction: ReturnType<typeof directions>[number];
  desktopOnly?: boolean;
}) {
  const { name, description, href, path } = direction;
  const content = <>
    <svg aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"
      className={`size-10 max-[361px]:size-8 shrink-0 xl:size-12 ${href ? "text-[#304e76]" : "text-muted"}`}>
      <path d={path} />
    </svg>
    <span>
      <span className="block font-display text-xl leading-tight max-[361px]:text-lg xl:text-2xl">{name}</span>
      <span className="mt-1 block text-[13px] leading-5 text-muted sm:text-sm">{href ? description : "В разработке"}</span>
    </span>
  </>;
  const layout = "flex h-full min-h-[75px] items-center gap-3 py-3 sm:py-4 sm:min-h-28 xl:gap-5";
  return (
    <li className={desktopOnly ? "hidden border-b border-line sm:block" : "border-b border-line"}>
      {href ? (
        <Link href={href} className={layout + " hover:bg-surface hover:text-accent"}>
          {content}<span aria-hidden="true" className="ml-auto text-accent">→</span>
        </Link>
      ) : <div className={layout + " text-muted"}>{content}</div>}
    </li>
  );
}
