import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pingIndexNow } from "@/lib/indexnow";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { createClient } from "@/lib/supabase/server";
import { LIVE_STATUSES } from "@/lib/item-status";
import { MIN_LANDING_ITEMS } from "@/lib/seo/landing";
import type { ItemStatus } from "@/types/database";

export type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

type Term = { slug: string; show_in_store?: boolean };
type Slug = Term | Term[] | null;
interface ItemRevalidateRow {
  slug: string;
  status: ItemStatus;
  category: Slug;
  era: Slug;
  maker: Slug;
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
 * пингом для карточек и подтверждённых публичных лендингов после сохранения.
 */
export async function revalidateItems(
  supabase: SupabaseServer,
  ids: string[],
  before: ItemBefore | null = null,
): Promise<void> {
  if (ids.length === 0) return;
  const { data, error } = await supabase
    .from("items")
    .select("slug, status, category:categories(slug), era:eras(slug), maker:makers(slug, show_in_store)")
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
  const landings = new Set<string>();
  const add = (r: ItemBefore, current: boolean) => {
    paths.add(`/item/${r.slug}`);
    for (const kind of ["category", "era", "maker"] as const) {
      const link = r[kind];
      const term = Array.isArray(link) ? link[0] : link;
      if (!term?.slug) continue;
      const path = `/${kind}/${term.slug}`;
      paths.add(path);
      // Текущий опубликованный предмет подтверждает порог sitemap. Прежняя связь
      // этого не гарантирует: после переноса лендинг может стать пустым (noindex).
      if (!current || !LIVE_STATUSES.includes(r.status) || MIN_LANDING_ITEMS > 1) continue;
      if (kind === "maker" && term.show_in_store !== true) continue;
      landings.add(path);
    }
  };
  for (const r of rows) add(r, true);
  // Старый адрес после смены slug отдавал бы закешированную страницу (200, HIT), пока proxy не
  // обновит карту редиректов (до 5 мин); лендинг, откуда предмет ушёл, — до плановой ISR (C-13).
  if (before) add(before, false);
  for (const p of paths) revalidatePath(p);
  const items = itemIndexNowPaths(rows, before);
  after(() => pingIndexNow(["/", "/catalog", ...items, ...landings]));
}

export async function revalidateItem(
  supabase: SupabaseServer,
  id: string,
  before: ItemBefore | null = null,
): Promise<void> {
  await revalidateItems(supabase, [id], before);
}
