import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { likePattern } from "@/lib/admin/search";
import { pageRange, type PageResult } from "@/lib/pagination";
import { fetchAllRows, mustPage, type QueryResult } from "@/lib/queries/result";
import { parseStoredAttribution } from "@/lib/attribution-schema";
import type { Attribution } from "@/lib/attribution";

export const SUBSCRIBERS_PAGE_SIZE = 50;

export interface AdminSubscriber {
  id: string;
  email: string;
  source: string | null;
  attribution: Attribution | null;
  created_at: string;
}

const COLUMNS = "id, email, source, attribution, created_at";

function toSubscriber(r: Record<string, unknown>): AdminSubscriber {
  return {
    id: r.id as string,
    email: r.email as string,
    source: (r.source as string | null) ?? null,
    attribution: parseStoredAttribution(r.attribution),
    created_at: r.created_at as string,
  };
}

export async function listSubscribers(
  f: { q?: string; page?: number } = {},
): Promise<PageResult<AdminSubscriber>> {
  if (!isSupabaseConfigured) return { rows: [], total: 0 };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, SUBSCRIBERS_PAGE_SIZE);
  let q = supabase
    .from("subscribers")
    .select(COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    // Последний ключ — уникальный: подписчики с одинаковой датой не повторяются между страницами.
    .order("id");
  const like = likePattern(f.q);
  if (like) q = q.ilike("email", like);
  const page = mustPage("listSubscribers", (await q.range(from, to)) as QueryResult<Record<string, unknown>[]>);
  return { rows: page.rows.map(toSubscriber), total: page.total };
}

export async function listSubscribersForExport(): Promise<AdminSubscriber[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = await fetchAllRows<Record<string, unknown>>("listSubscribersForExport", (from, to) =>
    supabase.from("subscribers").select(COLUMNS).order("created_at", { ascending: false }).order("id").range(from, to),
  );
  return rows.map(toSubscriber);
}
