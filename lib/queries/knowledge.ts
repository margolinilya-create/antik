import "server-only";
import { articleMarks, articleTerms } from "@/lib/knowledge/connections";
import { mentionedTerms } from "@/lib/knowledge/related";
import { cache } from "react";
import { listBrands } from "./makers";
import { listReferenceFactories, searchMarks, listDatingClues } from "./marks";
import { listGlossaryTerms } from "./glossary";
import { listJournalPosts, type JournalPost } from "./content";
import { mergeKnowledgeBrands, findKnowledgeBrands, normalizeKnowledgeText, type KnowledgeBrand } from "@/lib/knowledge/brands";
import { ARTICLE_BRANDS, brandTopicSlugs } from "@/lib/knowledge/topics";
import { articleContentKey, brandContentKey } from "@/lib/knowledge/keys";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import { findSignatures } from "@/lib/knowledge/signatures";
import type { GlossaryTermSummary } from "@/lib/reference/glossary";

export type { KnowledgeBrand } from "@/lib/knowledge/brands";

/** One public catalogue of names, backed by the existing publication rules. */
export const listKnowledgeBrands = cache(async (): Promise<KnowledgeBrand[]> => {
  const [brands, factories] = await Promise.all([listBrands(), listReferenceFactories()]);
  return mergeKnowledgeBrands(brands, factories);
});

const knowledgeTerms = cache(() => listGlossaryTerms());
const knowledgePosts = cache(() => listJournalPosts(1000));

export async function publishedReading(keys: string[], limit = 2): Promise<JournalPost[]> {
  if (!keys.length) return [];
  const posts = new Map((await knowledgePosts()).map(post => [articleContentKey(post), post]));
  return [...new Set(keys)].map(key => posts.get(key)).filter((p): p is JournalPost => !!p).slice(0, limit);
}

export function articlesForMark(path: string) {
  return publishedReading([...articleMarks].filter(([, mark]) => mark === path).map(([key]) => key));
}

export function articlesForTerm(slug: string) {
  return publishedReading([...articleTerms].filter(([, terms]) => terms.includes(slug)).map(([key]) => key));
}

/** Existing SQL/RLS queries decide which terms and articles may be linked. */
export async function getRelatedKnowledge({ makerSlug, makerId, text = "" }: { makerSlug?: string; makerId?: string; text?: string }): Promise<{ terms: GlossaryTermSummary[]; posts: JournalPost[] }> {
  const curated = brandTopicSlugs(brandContentKey({ id: makerId, slug: makerSlug ?? "" }));
  const [terms, posts] = await Promise.all([knowledgeTerms(), publishedReading(curated.posts, 3)]);
  const matched = mentionedTerms(terms, text).map(t => t.slug);
  const termSlugs = [...new Set([...curated.terms, ...matched])];
  return {
    terms: termSlugs.map((slug) => terms.find((t) => t.slug === slug)).filter((t): t is GlossaryTermSummary => Boolean(t)).slice(0, 4),
    posts,
  };
}

export async function getBrandsForArticle(slug: string, id?: string): Promise<KnowledgeBrand[]> {
  const key = articleContentKey({ id, slug });
  const names = Object.hasOwn(ARTICLE_BRANDS, key) ? ARTICLE_BRANDS[key] : [];
  if (!names.length) return [];
  const brands = await listKnowledgeBrands();
  return names.map((name) => brands.find((b) => b.editorial_key === name)).filter((b): b is KnowledgeBrand => Boolean(b));
}

export async function searchKnowledge(q: string) {
  const term = q.trim().slice(0, 100);
  if (!term) return { brands: [], clues: [], terms: [], marks: [], markTotal: 0, signatures: [] };
  const [brands, terms, marks, clues] = await Promise.all([
    listKnowledgeBrands(), listGlossaryTerms(term), searchMarks({ q: term, page: 1 }), listDatingClues(),
  ]);
  const needle = normalizeKnowledgeText(term);
  return {
    clues: clues.filter(c => needle && normalizeKnowledgeText(c.phrase).includes(needle)),
    brands: findKnowledgeBrands(brands, term), terms,
    marks: marks.marks, markTotal: marks.total, markExplanation: marks.explanation,
    signatures: findSignatures(publishedSignatures, term),
  };
}
