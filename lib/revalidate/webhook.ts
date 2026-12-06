import { timingSafeEqual } from "node:crypto";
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
  items: ["/category/[slug]", "/era/[slug]", "/maker/[slug]"],
  makers: ["/brands"],
  journal_posts: ["/journal"],
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Какие страницы устарели после изменения строки. Шаблоны с [slug] — для revalidatePath(p, "page"). */
export function pathsForWebhook(p: DbWebhook): string[] {
  const prefix = PREFIX[p.table];
  if (!prefix) return [];
  const slugs = new Set<string>();
  for (const r of [p.record, p.old_record]) {
    const s = r?.slug;
    if (typeof s === "string" && SLUG.test(s)) slugs.add(s);
  }
  return ["/", "/catalog", "/sitemap.xml", ...(EXTRA[p.table] ?? []), ...[...slugs].map((s) => prefix + s)];
}

/** Сравнение секрета за постоянное время. Пустой секрет никогда не совпадает. */
export function secretsEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
