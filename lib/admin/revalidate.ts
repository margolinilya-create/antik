import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pingIndexNow } from "@/lib/indexnow";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { createClient } from "@/lib/supabase/server";
import type { ItemStatus } from "@/types/database";

export type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

/** Статусы, в которых страница предмета открыта на витрине (RLS items_public_read). */
const LIVE_STATUSES: ItemStatus[] = ["in_stock", "reserved", "sold"];

type Slug = { slug: string } | { slug: string }[] | null;
interface ItemRevalidateRow {
  slug: string;
  status: ItemStatus;
  category: Slug;
  era: Slug;
  maker: Slug;
}

function slugOf(v: Slug | undefined): string | null {
  if (!v) return null;
  return (Array.isArray(v) ? v[0]?.slug : v.slug) ?? null;
}

/**
 * Шаблоны страниц, где виден предмет, — с route group: тег страницы включает группу
 * (`.next/server/app/category/*.meta`), без неё revalidatePath(p, "page") ничего не сбрасывает.
 */
const ITEM_TEMPLATES = [
  "/(storefront)/item/[slug]",
  "/(storefront)/category/[slug]",
  "/(storefront)/era/[slug]",
  "/(storefront)/maker/[slug]",
];

/**
 * Все публичные страницы, где видны эти предметы: главная, каталог, sitemap,
 * карточки, лендинги раздела / эпохи / мастера. IndexNow — одним пингом и только
 * с адресами опубликованных предметов (черновик отвечает 404, архив — 308).
 */
export async function revalidateItems(supabase: SupabaseServer, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { data, error } = await supabase
    .from("items")
    .select("slug, status, category:categories(slug), era:eras(slug), maker:makers(slug)")
    .in("id", ids);
  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/sitemap.xml");
  if (error) {
    // Адресов не знаем, а данные уже изменены: сбрасываем все карточки и лендинги по шаблону.
    logError("revalidateItems failed", { scope: "revalidateItems", code: errorCode(error) });
    for (const t of ITEM_TEMPLATES) revalidatePath(t, "page");
    after(() => pingIndexNow(["/", "/catalog"]));
    return;
  }
  const rows = (data as ItemRevalidateRow[] | null) ?? [];
  const live: string[] = [];
  for (const r of rows) {
    revalidatePath(`/item/${r.slug}`);
    if (LIVE_STATUSES.includes(r.status)) live.push(`/item/${r.slug}`);
    const category = slugOf(r.category);
    const era = slugOf(r.era);
    const maker = slugOf(r.maker);
    if (category) revalidatePath(`/category/${category}`);
    if (era) revalidatePath(`/era/${era}`);
    if (maker) revalidatePath(`/maker/${maker}`);
  }
  after(() => pingIndexNow(["/", "/catalog", ...live]));
}

export async function revalidateItem(supabase: SupabaseServer, id: string): Promise<void> {
  await revalidateItems(supabase, [id]);
}
