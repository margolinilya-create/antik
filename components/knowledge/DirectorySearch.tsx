import Link from "next/link";
import { Search } from "lucide-react";

type Props = {
  path: string;
  query: string;
  label: string;
  hint: string;
  children?: React.ReactNode;
};

export function DirectorySearch({ path, query, label, hint, children }: Props) {
  const brands = path === "/brands";
  return (
    <form action={path} method="get" role="search" aria-label={label} key={query}>
      <div className="k-search">
        <Search size={18} aria-hidden />
        <input type="search" aria-label={label} id={brands ? "brand-query" : undefined}
          name="q" maxLength={100} defaultValue={query} placeholder={hint} />
        {brands && <span aria-hidden>Например, Мейсен</span>}
        <button type="submit">Найти</button>
      </div>
      {children}
      {query && <Link href={path} className="gallery-text-link">Сбросить</Link>}
    </form>
  );
}
