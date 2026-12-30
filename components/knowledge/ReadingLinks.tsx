import Link from "next/link";
import type { JournalPost } from "@/lib/queries/content";

export function ReadingLinks({ posts, heading = "Читать в журнале" }: { posts: JournalPost[]; heading?: string }) {
  if (!posts.length) return null;
  return (
    <section className="max-w-3xl border-t border-line pt-6">
      <h2 className="font-display text-2xl">{heading}</h2>
      <ul className="mt-2 divide-y divide-line">
        {posts.map(post => (
          <li key={post.slug}>
            <Link href={`/journal/${post.slug}`} className="flex min-h-11 items-center gap-3 py-3 text-accent hover:underline">
              {post.title_ru} <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
