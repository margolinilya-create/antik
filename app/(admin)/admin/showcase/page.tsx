import type { Metadata } from "next";
import Link from "next/link";
import { ListTree } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { adminPageGuard } from "@/lib/supabase/auth";
import { orderImages } from "@/lib/images/order";
import { fetchAllRows, must } from "@/lib/queries/result";
import { ShowcaseEditor, type Option, type Slot } from "@/components/admin/ShowcaseEditor";
import "./showcase.css";

export const metadata: Metadata = { title: "Витрина" };
export const dynamic = "force-dynamic";

export default async function ShowcasePage() {
  if (!(await adminPageGuard())) return null;
  const db = await createClient();
  const [rows, categories, slots] = await Promise.all([
    fetchAllRows<Option>("showcase.items", (from, to) => db.from("items")
      .select("id, slug, title_ru, is_featured, category_id, images:item_images!inner(id, storage_path, is_primary, sort_order)")
      .eq("status", "in_stock").is("archived_at", null)
      .order("published_at", { ascending: false, nullsFirst: false }).order("id").range(from, to)),
    db.from("categories").select("id, name_ru").eq("is_visible", true).order("sort_order").order("slug"),
    db.from("storefront_slots").select("slot, item_id, image_id, caption_ru, mobile_caption_ru, updated_at"),
  ]);
  const sections = must("showcase.categories", categories);
  const settings = must("showcase.slots", slots) as Slot[];
  const items = rows.map((row) => ({ ...row, images: orderImages(row.images) }));

  return (
    <div className="showcase">
      <div className="admin-heading">
        <h1>Витрина</h1>
        <Link href="/admin/taxonomy#categories"><ListTree size={17} aria-hidden />Порядок разделов</Link>
      </div>
      <ShowcaseEditor items={items} slots={settings} sections={sections} />
    </div>
  );
}
