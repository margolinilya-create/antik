import type { GlossaryTermSummary } from "@/lib/reference/glossary";
import { mentionedTerms } from "./related";

// Внутри темы собраны небольшие группы для сравнения близких понятий.
export const glossaryTopics = [
  { key: "materials", name: "Материалы", groups: [
    ["farfor", "tverdyy-farfor", "myagkiy-farfor", "kostyanoy-farfor"],
    ["kaolin", "polevoy-shpat", "fritta", "tverdyy-farfor"],
    ["fayans", "mayolika", "kamennaya-massa", "farfor"],
    ["biskvit", "parianskaya-massa", "bele"],
    ["glazur", "poliva", "angob"],
  ] },
  { key: "decor", name: "Роспись и декор", groups: [
    ["podglazurnaya-rospis", "nadglazurnaya-rospis", "emalevye-kraski", "ruchnaya-rospis"],
    ["kobalt", "kobaltovaya-setka", "belo-siniy-farfor", "lukovyy-uzor"],
    ["grizayl", "kamayo", "farforovaya-miniatyura"],
    ["zolochenie", "lyustr", "emalevye-kraski"],
    ["dekol", "perevodnaya-pechat", "ruchnaya-rospis"],
    ["azhurnaya-rabota", "relef-i-lepnoy-dekor", "farforovaya-plastika"],
    ["seladon", "glazur", "krakelyur"],
  ] },
  { key: "marks", name: "Маркировка", groups: [
    ["kleymo", "zavodskaya-marka", "ottisk", "podglazurnaya-i-nadglazurnaya-marka"],
    ["marka-rospisi", "venzel", "zavodskaya-marka"],
  ] },
  { key: "techniques", name: "Производство", groups: [
    ["formovka", "shlikernoe-lite", "relef-i-lepnoy-dekor"],
    ["utelnyy-obzhig", "politoy-obzhig", "mufelnyy-obzhig", "glazur"],
  ] },
  { key: "objects", name: "Виды фарфора и стили", groups: [
    ["serviz", "kabinetnyy-farfor", "farforovaya-miniatyura", "farforovaya-plastika"],
    ["eksportnyy-kitayskiy-farfor", "shinuazri", "imari", "yaichnaya-skorlupa", "belo-siniy-farfor"],
    ["agitatsionnyy-farfor", "bele", "ruchnaya-rospis"],
  ] },
  { key: "condition", name: "Состояние и подлинность", groups: [
    ["restavratsiya-farfora", "krakelyur", "sort"],
    ["novodel", "pastish", "kleymo"],
  ] },
];

export function inGlossaryTopic(topic: typeof glossaryTopics[number], slug: string) {
  return topic.groups.some(group => group.includes(slug));
}

export function relatedTerms(terms: GlossaryTermSummary[], slug: string, text: string) {
  const groups = glossaryTopics.flatMap(topic => topic.groups).filter(group => group.includes(slug));
  const candidates = new Set([...groups.flat(), ...mentionedTerms(terms, text).map(t => t.slug)]);
  candidates.delete(slug);
  const published = new Map(terms.map(term => [term.slug, term]));
  return [...candidates].map(key => published.get(key)).filter((term): term is GlossaryTermSummary => !!term).slice(0, 4);
}
