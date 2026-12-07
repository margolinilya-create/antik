import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const row = z.record(z.string(), z.unknown()).nullable();

export const webhookSchema = z.object({
  type: z.enum(["INSERT", "UPDATE", "DELETE"]),
  table: z.string(),
  schema: z.string().optional(),
  record: row,
  old_record: row,
});
export type DbWebhook = z.infer<typeof webhookSchema>;

const PREFIX: Record<string, string> = {
  items: "/item/",
  categories: "/category/",
  eras: "/era/",
  makers: "/maker/",
  journal_posts: "/journal/",
};
const EXTRA: Record<string, string[]> = {
  // Лендинги показывают предметы. Шаблон — путь к файлу страницы, с route group:
  // без неё revalidatePath(p, "page") сбрасывает тег, которого у страниц нет.
  // /brands: мастера с предметами идут первыми, у пустых — «Сейчас нет в наличии».
  items: [
    "/(storefront)/category/[slug]",
    "/(storefront)/era/[slug]",
    "/(storefront)/maker/[slug]",
    "/brands",
  ],
  makers: ["/brands"],
  journal_posts: ["/journal"],
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Какие страницы устарели после изменения строки. Шаблоны с [slug] — для revalidatePath(p, "page"). */
export function pathsForWebhook(p: DbWebhook): string[] {
  // Имя таблицы приходит снаружи: Object.hasOwn, иначе "constructor" и "__proto__" — из прототипа.
  if (!Object.hasOwn(PREFIX, p.table)) return [];
  const prefix = PREFIX[p.table];
  const extra = Object.hasOwn(EXTRA, p.table) ? EXTRA[p.table] : [];
  const slugs = new Set<string>();
  for (const r of [p.record, p.old_record]) {
    const s = r?.slug;
    if (typeof s === "string" && SLUG.test(s)) slugs.add(s);
  }
  return ["/", "/catalog", "/sitemap.xml", ...extra, ...[...slugs].map((s) => prefix + s)];
}

/**
 * Layout, которые надо сбросить целиком (`revalidatePath(p, "layout")`): колонка «Разделы» в
 * подвале витрины есть на каждой ISR-странице, поэтому правка раздела сбрасывает layout «/».
 */
export function layoutsForWebhook(p: DbWebhook): string[] {
  return p.table === "categories" ? ["/"] : [];
}

const sha256 = (v: string) => createHash("sha256").update(v).digest();

/**
 * Сравнение секрета за постоянное время: сравниваются SHA-256 обоих значений,
 * так что и длина секрета не утекает. Пустой секрет никогда не совпадает.
 */
export function secretsEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  return timingSafeEqual(sha256(a), sha256(b));
}
