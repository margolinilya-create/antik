import { Search } from "lucide-react";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { journalTheme, journalTopics } from "@/lib/journal-art";
import { hasCover } from "@/lib/journal-covers";
import { factoryName, normalizeKnowledgeText } from "@/lib/knowledge/search";
import { getJournalPost, listJournalPosts } from "@/lib/queries/content";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JournalRow } from "@/components/journal/JournalRow";
import { JournalCard } from "@/components/journal/JournalCard";
import { JournalLead, featuredStory } from "@/components/journal/Feature";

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
  const coverStory = lead && await getJournalPost(lead.slug);
  const other = posts.filter(p => p !== lead);
  const illustrated = other.filter(hasCover);
  const text = other.filter(p => !hasCover(p));
  const topicLinks = [["", "Все статьи"], ...topics].map(([key, label]) => (
    <Link key={key} href={key ? `/journal?topic=${key}${q ? "&q=" + encodeURIComponent(q) : ""}` : "/journal"}
      aria-current={key === topic && (key || !q) ? "page" : undefined}
      className="flex min-h-11 items-center hover:underline aria-current:font-semibold aria-current:text-accent">{label}</Link>
  ));
  return (
    <div className="k-page k-journal-page">
      <Breadcrumbs structuredOnly crumbs={[
            { name: "Главная", url: "/" }, { name: "Коллекционеру", url: "/collectors" },
            { name: "Журнал", url: "/journal" },
          ]} />
      <KnowledgeNav active="journal" />
      <header>
        <div className="k-journal-head">
          <h1>Журнал<sup className="k-count">{posts.length}</sup></h1>
          <form action="/journal" role="search" aria-label="Поиск по журналу" className="k-search">
            {topic && <input type="hidden" name="topic" value={topic} />}
            <Search aria-hidden size={17} />
            <input key={q} type="search" name="q" maxLength={100} defaultValue={q} aria-label="Заголовок или анонс" placeholder="Поиск" />
            <button type="submit">Найти</button>
          </form>
        </div>
        <nav aria-label="Темы журнала" className="k-tabs hidden sm:flex">{topicLinks}</nav>
        <div className="k-rubrics sm:hidden">
          <div>{topic ? topicLinks.filter(link => link.key === topic || link.key === "") : topicLinks.slice(0, 3)}</div>
          <details key={topic + ":" + q}>
            <summary>Ещё ↓</summary>
            <nav aria-label="Рубрики журнала">{topicLinks}</nav>
          </details>
        </div>
      </header>
      {lead ? <JournalLead post={coverStory || lead} priority /> : <p>{all.length ? "Совпадений нет. Измените запрос или выберите другую тему." : "Статьи готовятся к публикации."}</p>}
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
      <Link href="/marki" className="k-banner mt-12 block bg-accent p-8 text-onaccent sm:p-14">
        <span className="text-xs uppercase tracking-widest">Справочник</span>
        <h2 className="mt-3 font-display text-3xl sm:text-4xl">Клейма фарфора</h2>
        <span className="mt-5 inline-block border-b">Открыть определитель →</span>
      </Link>
    </div>
  );
}
