import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { must, mustMaybe } from "@/lib/queries/result";

export interface AdminJournalRow {
  id: string;
  slug: string;
  title_ru: string;
  published_at: string | null;
  is_featured: boolean;
  cover_path: string | null;
  updated_at: string;
}

export interface AdminJournalEdit extends AdminJournalRow {
  excerpt_ru: string | null;
  body_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
}

/** Все статьи, черновики сверху. Статей десятки — без пагинации. */
export async function listAdminJournal(): Promise<AdminJournalRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const result = await supabase
    .from("journal_posts")
    .select("id, slug, title_ru, published_at, is_featured, cover_path, updated_at")
    .order("published_at", { ascending: false, nullsFirst: true })
    .order("updated_at", { ascending: false });
  // Сбой — исключение (экран ошибки админки), а не «Статей пока нет».
  return must("listAdminJournal", result) as AdminJournalRow[];
}

/** Статья для правки: `null` — статьи нет (404); сбой БД — исключение. */
export async function getJournalForEdit(id: string): Promise<AdminJournalEdit | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const result = await supabase
    .from("journal_posts")
    .select(
      "id, slug, title_ru, excerpt_ru, body_ru, cover_path, seo_title, seo_description, is_featured, published_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();
  return mustMaybe("getJournalForEdit", result) as AdminJournalEdit | null;
}
