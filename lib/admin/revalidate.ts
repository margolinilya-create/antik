import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pingIndexNow } from "@/lib/indexnow";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { createClient } from "@/lib/supabase/server";
import { LIVE_STATUSES } from "@/lib/item-status";
import type { ItemStatus } from "@/types/database";

export type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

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
 * Предмет до сохранения: старый адрес (IndexNow и сброс кеша — C-13) и прежние раздел, эпоха и мастер
 * (их лендинги, откуда предмет ушёл, тоже сбрасываются).
 */
export interface ItemBefore {
  slug: string;
  status: ItemStatus;
  category?: Slug;
  era?: Slug;
  maker?: Slug;
}

/**
 * Адреса предметов для IndexNow. Опубликованные (в наличии, в резерве, проданные) — их страницы;
 * архивный — тоже: адрес отвечает 308 на раздел, а IndexNow принимает и перенаправленные адреса.
 * `before` — предмет до сохранения: если он был на витрине (или в архиве) и slug сменился, старый
 * адрес (теперь 308 на новый) тоже уходит в пинг. Черновик (404) — никогда.
 */
export function itemIndexNowPaths(
  rows: { slug: string; status: ItemStatus }[],
  before: ItemBefore | null = null,
): string[] {
  const announced = (status: ItemStatus) => LIVE_STATUSES.includes(status) || status === "archived";
  const paths = rows.filter((r) => announced(r.status)).map((r) => `/item/${r.slug}`);
  if (before && announced(before.status) && !rows.some((r) => r.slug === before.slug)) {
    paths.push(`/item/${before.slug}`);
  }
  return [...new Set(paths)];
}

/**
 * Все публичные страницы, где видны эти предметы: главная, каталог, sitemap, /brands (мастера
 * с предметами идут первыми), карточки, лендинги раздела / эпохи / мастера. IndexNow — одним
 * пингом, адреса — `itemIndexNowPaths` (черновик отвечает 404 и в пинг не попадает).
 */
export async function revalidateItems(
  supabase: SupabaseServer,
  ids: string[],
  before: ItemBefore | null = null,
): Promise<void> {
  if (ids.length === 0) return;
  const { data, error } = await supabase
    .from("items")
    .select("slug, status, category:categories(slug), era:eras(slug), maker:makers(slug)")
    .in("id", ids);
  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/sections");
  revalidatePath("/sitemap.xml");
  revalidatePath("/brands");
  revalidatePath("/collectors");
  if (error) {
    // Адресов не знаем, а данные уже изменены: сбрасываем все карточки и лендинги по шаблону.
    logError("revalidateItems failed", { scope: "revalidateItems", code: errorCode(error) });
    for (const t of ITEM_TEMPLATES) revalidatePath(t, "page");
    after(() => pingIndexNow(["/", "/catalog"]));
    return;
  }
  const rows = (data as ItemRevalidateRow[] | null) ?? [];
  const paths = new Set<string>();
  const add = (r: { slug: string; category?: Slug; era?: Slug; maker?: Slug }) => {
    paths.add(`/item/${r.slug}`);
    const category = slugOf(r.category);
    const era = slugOf(r.era);
    const maker = slugOf(r.maker);
    if (category) paths.add(`/category/${category}`);
    if (era) paths.add(`/era/${era}`);
    if (maker) paths.add(`/maker/${maker}`);
  };
  for (const r of rows) add(r);
  // Старый адрес после смены slug отдавал бы закешированную страницу (200, HIT), пока proxy не
  // обновит карту редиректов (до 5 мин); лендинг, откуда предмет ушёл, — до плановой ISR (C-13).
  if (before) add(before);
  for (const p of paths) revalidatePath(p);
  const items = itemIndexNowPaths(rows, before);
  after(() => pingIndexNow(["/", "/catalog", ...items]));
}

export async function revalidateItem(
  supabase: SupabaseServer,
  id: string,
  before: ItemBefore | null = null,
): Promise<void> {
  await revalidateItems(supabase, [id], before);
}
