import Link from "next/link";
import { readingMinutes, journalTheme } from "@/lib/journal-art";
import { coverFor, hasCover } from "@/lib/journal-covers";
import type { JournalPost } from "@/lib/queries/content";
import { JournalCover } from "./JournalCover";

export function featuredStory(posts: JournalPost[]) {
  return posts.find(p => p.is_featured && hasCover(p)) ?? posts.find(hasCover) ?? posts[0];
}

export function Feature({ post, priority = false }: { post: JournalPost; priority?: boolean }) {
  return (
    <article className="bg-[#171415] text-white">
      <Link href={`/journal/${post.slug}`} className={`group grid items-center gap-5 p-5 sm:gap-8 sm:p-10 lg:p-14 ${hasCover(post) ? "md:grid-cols-2" : ""}`}>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-[#ebcfb1]"><span className="max-sm:hidden">Журнал　/　</span>{journalTheme(post).label}</p>
          <h2 className="mt-2 sm:mt-5 font-display text-3xl leading-tight text-balance [overflow-wrap:anywhere] sm:text-4xl xl:text-5xl">{post.title_ru}</h2>
          {post.excerpt_ru && <p className="max-sm:hidden mt-5 max-w-lg leading-relaxed text-white/85">{post.excerpt_ru}</p>}
          <span className="mt-3 sm:mt-6 inline-block border-b border-current pb-1 text-sm text-[#ebcfb1] group-hover:text-white">Читать статью →</span>
        </div>
        <JournalCover post={post} priority={priority} sizes="(min-width: 1280px) 540px, (min-width: 768px) 42vw, 90vw" className="max-sm:order-first h-[197px] sm:h-80 lg:h-96" />
      </Link>
    </article>
  );
}

export function JournalLead({ post, priority = false }: { post: JournalPost; priority?: boolean }) {
  const credit = post.cover_path ? null : coverFor(post.slug);
  return (
    <article className="k-spread bg-[#171415] text-white">
      <Link href={`/journal/${post.slug}`} className={`group grid items-center gap-5 p-5 sm:gap-8 sm:p-10 lg:p-14 ${hasCover(post) ? "md:grid-cols-2" : ""}`}>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-[#ebcfb1]">{journalTheme(post).label}{post.body_ru && <> · {readingMinutes(post.body_ru)} мин чтения</>}</p>
          <h2 className="mt-2 sm:mt-5 font-display text-3xl leading-tight text-balance [overflow-wrap:anywhere] sm:text-4xl xl:text-5xl">{post.title_ru}</h2>
          {post.excerpt_ru && <p className="mt-5 max-w-lg leading-relaxed text-white/85">{post.excerpt_ru}</p>}
          <span className="mt-3 sm:mt-6 inline-block border-b border-current pb-1 text-sm text-[#ebcfb1] group-hover:text-white">Читать статью →</span>
        </div>
        {hasCover(post) && <div>
        <JournalCover post={post} priority={priority} sizes="(min-width: 1280px) 540px, (min-width: 768px) 42vw, 90vw" className="aspect-[1.47]" />
        {credit && <p className="mt-3 text-center text-xs text-[#e1d7d0]">{credit.author} · {credit.license} · Wikimedia Commons</p>}
        </div>}
      </Link>
    </article>
  );
}
