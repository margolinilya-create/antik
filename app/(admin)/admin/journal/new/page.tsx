import type { Metadata } from "next";
import { JournalForm } from "@/components/admin/JournalForm";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Новая статья" };

export const dynamic = "force-dynamic";

export default async function NewJournalPostPage() {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Новая статья</h1>
      <p className="text-sm text-stone-600">Обложку можно загрузить после первого сохранения.</p>
      <JournalForm />
    </div>
  );
}
