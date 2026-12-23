import Link from "next/link";
import { journalTheme } from "@/lib/journal-art";
import type { JournalPost } from "@/lib/queries/content";

export function JournalRow({ post }: { post: JournalPost }) {
  return (
    <article className="border-t border-line">
      <Link href={`/journal/${post.slug}`} className="group flex items-center justify-between gap-5 py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span className="eyebrow text-accent">{journalTheme(post).label}</span>
            {post.published_at && <time className="text-xs text-muted" dateTime={post.published_at}>
              {new Date(post.published_at).toLocaleDateString("ru-RU", { month: "long", year: "numeric", timeZone: "Europe/Moscow" })}
            </time>}
          </div>
          <h3 className="mt-2 font-display text-xl text-balance [overflow-wrap:anywhere] group-hover:text-accent sm:text-2xl">{post.title_ru}</h3>
          {post.excerpt_ru && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{post.excerpt_ru}</p>}
        </div>
        <span aria-hidden="true" className="text-xl text-accent">→</span>
      </Link>
    </article>
  );
}
