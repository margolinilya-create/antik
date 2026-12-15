import "server-only";
import { createClient } from "@/lib/supabase/server";
import { orderImages } from "@/lib/images/order";
import { must, mustMaybe, mustPage, type QueryResult } from "./result";
import {
  INTEREST_PAGE, moscowDay, type Interest, type InterestItem, type InterestPage,
  type InterestSeed, type InterestView,
} from "@/lib/admin/interests";

type ItemRow = Omit<InterestItem, "image"> & {
  images: { storage_path: string; is_primary: boolean; sort_order: number }[];
};
type Row = Omit<Interest, "item"> & { item: ItemRow };
const itemColumns = "id,title_ru,status,slug,images:item_images(storage_path,is_primary,sort_order)";

function itemView({ images, ...item }: ItemRow): InterestItem {
  return { ...item, image: orderImages(images)[0]?.storage_path ?? null };
}

export async function interestItem(id: string) {
  const db = await createClient();
  const result = await db.from("items").select(itemColumns).eq("id", id).maybeSingle();
  const row = mustMaybe("interestItem", result as QueryResult<ItemRow>);
  return row ? itemView(row) : null;
}

export async function interestSeed(id: string): Promise<InterestSeed | null> {
  const db = await createClient();
  type SeedRow = { id: string; customer_name: string; phone: string | null; email: string | null; telegram: string | null };
  const row = mustMaybe("interestSeed", await db.from("inquiries")
    .select("id,customer_name,phone,email,telegram").eq("id", id).maybeSingle() as QueryResult<SeedRow>);
  if (!row) return null;
  const tg = row.telegram?.replace(/^@/, "");
  return { inquiry_id: row.id, customer_name: row.customer_name,
    contact: row.phone || row.email || (tg ? "@" + tg : "") };
}

export async function interestsDue() {
  const db = await createClient();
  const response = await db.from("item_interests").select("id", { count: "exact", head: true })
    .neq("state", "closed").lte("follow_up_on", moscowDay());
  return must("interestsDue", { data: response.count, error: response.error });
}

export async function listInterests({ view, item, term, page }: {
  view: InterestView; item?: string; term: string; page: number;
}): Promise<InterestPage> {
  const db = await createClient();
  const columns = "id,customer_name,contact,inquiry_id,state,follow_up_on,note,updated_at,item:items!inner(" + itemColumns + ")";
  let q = term
    ? db.rpc("admin_interest_search", { p_term: term }, { count: "exact" }).select(columns)
    : db.from("item_interests").select(columns, { count: "exact" });
  if (item) q = q.eq("item_id", item);
  q = view === "closed" ? q.eq("state", "closed") : q.neq("state", "closed");
  if (view === "due") q = q.lte("follow_up_on", moscowDay());
  const start = (page - 1) * INTEREST_PAGE;
  const result = await q.order("follow_up_on", { nullsFirst: false }).order("updated_at", { ascending: false })
    .order("id").range(start, start + INTEREST_PAGE - 1);
  const { rows, total } = mustPage("listInterests", result as unknown as QueryResult<Row[]> & { count: number });
  return { rows: rows.map((r) => ({ ...r, item: itemView(r.item) })), total };
}
