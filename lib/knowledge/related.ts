import { normalizeKnowledgeText } from "./brands";
import type { GlossaryTermSummary } from "@/lib/reference/glossary";

export function headword(term: string) {
  return term.replace(/\s*\([^()]*\)\s*$/, "").trim();
}

export function mentionedTerms(terms: GlossaryTermSummary[], text: string) {
  const haystack = " " + normalizeKnowledgeText(text) + " ";
  return terms.filter(t => {
    const name = normalizeKnowledgeText(headword(t.term_ru));
    return name.length >= 4 && haystack.includes(" " + name + " ");
  });
}
