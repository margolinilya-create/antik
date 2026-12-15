import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { orderImages } from "@/lib/images/order";
import { must, type QueryResult } from "./result";
import { countAdminItems } from "./admin";
import type { InquiryStatus, InquiryType } from "@/types/database";

export async function getAdminTasks() {
  if (!isSupabaseConfigured) return [0, 0, 0, 0];
  const db = await createClient();
  const options = { count: "exact", head: true } as const;
  const [photo, size, marks, reviews] = await Promise.all([
    countAdminItems({ task: "photo" }), countAdminItems({ task: "size" }),
    db.from("marks").select("id, photos:mark_images()", options).is("photos", null),
    db.from("testimonials").select("id", options).eq("is_verified", false),
  ]);
  return [
    photo, size,
    must("marksWithoutPhotos", { data: marks.count, error: marks.error }),
    must("unverifiedReviews", { data: reviews.count, error: reviews.error }),
  ];
}

type Recent = { id: string; customer_name: string; type: InquiryType; status: InquiryStatus; created_at: string };
type Cover = { id: string; images: { storage_path: string; is_primary: boolean; sort_order: number }[] };

// Для обзора не нужны контакты, заметки и тексты обращений.
export async function getRecentInquiries(): Promise<(Recent & { image?: string })[]> {
  if (!isSupabaseConfigured) return [];
  const db = await createClient();
  const rows = must("recentInquiries", await db.from("inquiries")
    .select("id, customer_name, type, status, created_at")
    .order("created_at", { ascending: false }).order("id").limit(4) as QueryResult<Recent[]>);
  if (!rows.length) return [];
  // Та же связь, что в карточке заявки, включая ранние корзины без item_id.
  const links = await db.rpc("inquiry_linked_items", { p_inquiry_ids: rows.map((r) => r.id) });
  if (links.error || !links.data?.length) return rows;
  const first = new Map<string, string>();
  for (const link of links.data) {
    if (!first.has(link.inquiry_id)) first.set(link.inquiry_id, link.item_id);
  }
  const covers = await db.from("items").select("id, images:item_images(storage_path, is_primary, sort_order)")
    .in("id", [...first.values()]) as QueryResult<Cover[]>;
  const photos = new Map(covers.data?.map((row) => [row.id, orderImages(row.images)[0]?.storage_path]));
  return rows.map((r) => ({ ...r, image: photos.get(first.get(r.id) ?? "") }));
}
