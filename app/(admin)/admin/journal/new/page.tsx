import type { Metadata } from "next";
import { requireAdmin } from "@/lib/supabase/auth";
import { JournalForm } from "@/components/admin/JournalForm";

export const metadata: Metadata = { title: "Новая статья" };

export const dynamic = "force-dynamic";

export default async function NewJournalPostPage() {
  await requireAdmin();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Новая статья</h1>
      <p className="text-sm text-stone-600">Обложку можно загрузить после первого сохранения.</p>
      <JournalForm />
    </div>
  );
}
