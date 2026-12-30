import { Search } from "lucide-react";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { journalTheme, journalTopics } from "@/lib/journal-art";
import { hasCover } from "@/lib/journal-covers";
import { factoryName, normalizeKnowledgeText } from "@/lib/knowledge/search";
import { listJournalPosts } from "@/lib/queries/content";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JournalRow } from "@/components/journal/JournalRow";
import { JournalCard } from "@/components/journal/JournalCard";
import { Feature, featuredStory } from "@/components/journal/Feature";

type Props = { searchParams: Promise<{ topic?: string; q?: string }> };

export async function generateMetadata({ searchParams }: Props) {
  const { topic, q } = await searchParams;
  return pageMeta({
    path: topic || q ? null : "/journal",
    title: "Журнал — гиды коллекционеру",
    description: "История предметов, атрибуция, клейма и уход за антиквариатом. Статьи и практические руководства галереи RELIQUA.",
    ...(topic || q ? { robots: { index: false, follow: true } } : {}),
  });
}

export default async function JournalPage({ searchParams }: Props) {
  const [all, params] = await Promise.all([listJournalPosts(1000), searchParams]);
  const topics = journalTopics(all);
  const topic = params.topic && topics.has(params.topic) ? params.topic : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const needles = [q, factoryName(q)?.label ?? q].map(normalizeKnowledgeText);
  const posts = all.filter(post => {
    if (topic && topic !== journalTheme(post).key) return false;
    const text = normalizeKnowledgeText([post.title_ru, post.excerpt_ru].join(" "));
    return needles.some(needle => text.includes(needle));
  });
  const lead = featuredStory(posts);
  const other = posts.filter(p => p !== lead);
  const illustrated = other.filter(hasCover);
  const text = other.filter(p => !hasCover(p));
  const topicLinks = [["", "Все статьи"], ...topics].map(([key, label]) => (
    <Link key={key} href={key ? `/journal?topic=${key}${q ? "&q=" + encodeURIComponent(q) : ""}` : "/journal"}
      aria-current={key === topic && (key || !q) ? "page" : undefined}
      className="flex min-h-11 items-center hover:underline aria-current:font-semibold aria-current:text-accent">{label}</Link>
  ));
  return (
    <div className="max-sm:-mt-10 space-y-4 sm:space-y-10">
      <div className="sm:space-y-3">
        <Link href="/collectors" className="flex min-h-[50px] items-center text-[15px] font-semibold text-accent sm:hidden">← Коллекционеру</Link>
        <div className="max-sm:hidden">
          <Breadcrumbs crumbs={[
            { name: "Главная", url: "/" }, { name: "Коллекционеру", url: "/collectors" },
            { name: "Журнал", url: "/journal" },
          ]} />
        </div>
        <KnowledgeNav active="journal" />
      </div>
      <header>
        <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-5">
          <h1 className="font-display text-[34px] max-sm:leading-tight sm:text-6xl">Журнал</h1>
          <form action="/journal" role="search" aria-label="Поиск по журналу" className="flex w-full max-sm:items-center max-sm:border max-sm:border-line max-sm:pl-3 sm:border-b sm:border-ink sm:w-96">
            {topic && <input type="hidden" name="topic" value={topic} />}
            <Search aria-hidden="true" size={17} className="shrink-0 text-muted sm:hidden" />
            <input key={q} type="search" name="q" maxLength={100} defaultValue={q} aria-label="Заголовок или анонс" placeholder="Поиск по журналу" className="min-w-0 flex-1 px-2" />
            <button type="submit" className="min-h-11 px-3 text-accent max-sm:min-h-12 max-sm:bg-accent max-sm:text-[15px] max-sm:text-onaccent">Найти</button>
          </form>
        </div>
        <nav aria-label="Темы журнала" className="mt-5 hidden sm:flex flex-wrap gap-x-6 border-t border-line text-sm">
          {topicLinks}
        </nav>
        <div className="mt-2 flex items-start justify-between gap-3 sm:hidden">
          <details key={topic + ":" + q} className="group min-w-0 flex-1">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-accent">
              {topics.get(topic) ?? "Все рубрики"}
              <span aria-hidden="true" className="size-2 -translate-y-0.5 rotate-45 border-r-2 border-b-2 group-open:rotate-225" />
            </summary>
            <nav aria-label="Рубрики журнала" className="divide-y divide-line">{topicLinks}</nav>
          </details>
          <span className="flex min-h-11 items-center text-sm text-muted">Статей · {posts.length}</span>
        </div>
      </header>
      {lead ? <Feature post={lead} priority /> : <p>{all.length ? "Совпадений нет. Измените запрос или выберите другую тему." : "Статьи готовятся к публикации."}</p>}
      {illustrated.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-3xl sm:text-4xl">Иллюстрированные статьи</h2>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {illustrated.map(post => <JournalCard key={post.slug} post={post} />)}
          </div>
        </section>
      )}
      {text.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-3xl sm:text-4xl">Чтение</h2>
          {text.map(post => <JournalRow key={post.slug} post={post} />)}
        </section>
      )}
      <Link href="/marki" className="block bg-accent p-8 text-onaccent sm:p-14">
        <span className="text-xs uppercase tracking-widest">Справочник</span>
        <h2 className="mt-3 font-display text-3xl sm:text-4xl">Клейма фарфора</h2>
        <span className="mt-5 inline-block border-b">Открыть определитель →</span>
      </Link>
    </div>
  );
}
