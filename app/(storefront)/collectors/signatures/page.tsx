import { notFound } from "next/navigation";
import { SignatureSearch } from "@/components/knowledge/SignatureSearch";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { COLLECTORS_PATH } from "@/lib/knowledge/navigation";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import { roleFilter, SIGNATURES_PATH } from "@/lib/knowledge/signatures";
import { listSignatureCards } from "@/lib/queries/signatures";
import { pageMeta } from "@/lib/seo/meta";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const title = "Подписи художников";
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export async function generateMetadata({ searchParams }: Props) {
  const index = publishedSignatures.length > 0 && Object.keys(await searchParams).length === 0;
  return pageMeta({
    path: index ? SIGNATURES_PATH : null,
    title,
    description: "Поиск по фамилии, инициалам или части надписи. Сравните подпись на предмете с описанием в каталоге и уточните роль художника.",
    robots: index ? undefined : { index: false, follow: true },
  });
}

export default async function SignaturesPage({ searchParams }: Props) {
  if (!publishedSignatures.length) notFound();
  const [sp, entries] = await Promise.all([searchParams, listSignatureCards()]);
  const query = first(sp.q)?.slice(0, 100) ?? "";
  const role = roleFilter(first(sp.role));
  const selected = first(sp.entry);
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Breadcrumbs crumbs={[
        { name: "Главная", url: "/" },
        { name: "Коллекционеру", url: COLLECTORS_PATH },
        { name: title, url: SIGNATURES_PATH },
      ]} />
      <header>
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted">
          Введите фамилию кириллицей или латиницей. Сравните расположение и начертание букв.
          Одинаковые инициалы могут принадлежать разным людям.
        </p>
      </header>
      <SignatureSearch key={JSON.stringify([query, role, selected])} entries={entries}
        initialQuery={query} initialRole={role} initialEntry={selected} />
    </div>
  );
}
