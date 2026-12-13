export interface BrandSectionLink {
  id: string;
  label: string;
}

/** The page supplies only sections that are actually rendered. */
export function BrandSectionNav({ sections }: { sections: BrandSectionLink[] }) {
  if (sections.length < 2) return null;
  return (
    <nav aria-label="На этой странице" className="grid grid-cols-2 gap-px border border-line bg-line sm:flex sm:flex-wrap">
      {sections.map((section) => (
        <a
          key={section.id}
          href={"#" + section.id}
          className="flex min-h-12 min-w-0 items-center justify-center bg-bg px-4 py-3 text-center text-sm leading-6 hover:bg-surface sm:flex-1"
        >
          {section.label}
        </a>
      ))}
    </nav>
  );
}
