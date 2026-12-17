import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import { LIVE_STATUSES } from "@/lib/item-status";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import type { SignatureCard } from "@/lib/knowledge/signatures";
import { createStaticClient } from "@/lib/supabase/static";
import { must } from "./result";

/** Только на странице подписей. Адреса связанных материалов зависят от их
 * текущей публикации и slug, сами записи справочника проверены отдельно. */
export async function listSignatureCards(): Promise<SignatureCard[]> {
  const itemIds = publishedSignatures.flatMap((s) => s.itemId ? [s.itemId] : []);
  const articleIds = publishedSignatures.flatMap((s) => s.articleId ? [s.articleId] : []);
  const client = isSupabaseConfigured ? createStaticClient() : null;
  const [items, posts] = await Promise.all([
    client && itemIds.length
      ? client.from("items").select("id, slug").in("id", itemIds).in("status", LIVE_STATUSES)
      : null,
    client && articleIds.length
      ? client.from("journal_posts").select("id, slug").in("id", articleIds)
        .not("published_at", "is", null).lte("published_at", new Date().toISOString())
      : null,
  ]);
  const itemLinks = new Map(items ? must("signatures.items", items).map((r) => [r.id, `/item/${r.slug}`]) : []);
  const articleLinks = new Map(posts ? must("signatures.posts", posts).map((r) => [r.id, `/journal/${r.slug}`]) : []);
  return publishedSignatures.map(({ itemId, articleId, ...entry }) => ({
    ...entry,
    itemHref: itemId ? itemLinks.get(itemId) ?? null : null,
    articleHref: articleId ? articleLinks.get(articleId) ?? null : null,
  }));
}
