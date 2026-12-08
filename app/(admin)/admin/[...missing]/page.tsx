import { notFound } from "next/navigation";
import { adminPageGuard } from "@/lib/supabase/auth";

/** Неизвестный адрес внутри /admin — 404 админки (с меню), а не витрины (C-16). */
export default async function AdminMissingPage() {
  // Без роли админа — ничего: экран «нет доступа» рисует layout, ответ как у остальных страниц.
  if (!(await adminPageGuard())) return null;
  notFound();
}
