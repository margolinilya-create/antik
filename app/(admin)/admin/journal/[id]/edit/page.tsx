import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { getJournalForEdit } from "@/lib/queries/admin-journal";
import { JournalForm } from "@/components/admin/JournalForm";
import { JournalCoverUploader } from "@/components/admin/JournalCoverUploader";
import { journalIsPublished } from "@/lib/admin/public-page";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Редактирование статьи" };

export const dynamic = "force-dynamic";

export default async function EditJournalPostPage({ params }: { params: Promise<{ id: string }> }) {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const post = isUuid(id) ? await getJournalForEdit(id) : null;
  if (!post) notFound();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{post.title_ru}</h1>
        {journalIsPublished(post.published_at) && (
          <Link href={`/journal/${post.slug}`} target="_blank" prefetch={false} className="text-sm text-stone-600 hover:text-stone-900">
            Открыть на сайте ↗
          </Link>
        )}
      </div>
      <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-700">Обложка</h2>
        <JournalCoverUploader postId={post.id} coverPath={post.cover_path} />
      </section>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <JournalForm post={post} />
      </section>
    </div>
  );
}
