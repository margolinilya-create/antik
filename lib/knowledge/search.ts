import type { MarkFilters } from "@/lib/reference/filters";

export function normalizeKnowledgeText(text: string): string {
  return text.normalize("NFC").toLocaleLowerCase("ru").replace(/ё/g, "е")
    .replace(/\p{Script=Latin}/gu, letter => letter.normalize("NFD").replace(/\p{M}/gu, ""))
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Только полные проверенные варианты названий. Инициалы и части слов не заменяем.
const names = [
  ["meissen", "Мейсен", "Мейссен", "Мейсенская мануфактура"],
  ["rosenthal", "Rosenthal", "Розенталь"],
  ["lfz", "ЛФЗ", "ИФЗ", "IFZ", "Императорский фарфоровый завод", "Ленинградский фарфоровый завод"],
  ["dulevo", "Дулёво", "Дулёвский", "Дулёвский фарфоровый завод"],
  ["wedgwood", "Wedgwood", "Веджвуд", "Веджвудский фарфор"],
  ["derby-porcelain-factory", "Derby", "Дерби"],
  ["royal-copenhagen", "Royal Copenhagen", "Роял Копенгаген", "Ройял Копенгаген"],
  ["mintons", "Mintons", "Минтонс", "Минтон"],
  ["spode", "Spode", "Спод", "Споуд"],
  ["hutschenreuther-selb", "Hutschenreuther Selb", "Хутченройтер Зельб"],
  ["doulton", "Doulton", "Доултон", "Долтон"],
  ["kpm", "KPM", "КПМ"],
] as const;

const aliases = new Map<string, { key: string; label: string }>();
for (const [key, label, ...variants] of names) {
  for (const name of [key, label, ...variants]) aliases.set(normalizeKnowledgeText(name), { key, label });
}

export function withoutMarkWord(text: string) {
  return text.trim().replace(/^(?:клейм[ао]|марк[аи])\s+|\s+(?:клейм[ао]|марк[аи])$/iu, "").trim();
}

export function factoryName(text: string) {
  return aliases.get(normalizeKnowledgeText(withoutMarkWord(text)));
}

// Инициалы K.P.M. встречаются у нескольких мануфактур. Сохраняем поиск по самой надписи.
const spellings = new Map([
  ["кпм", "KPM"], ["скрещенные мечи", "скрещённые мечи"], ["двуглавый орел", "двуглавый орёл"],
  ["орел", "орёл"], ["черный", "чёрный"], ["зеленый", "зелёный"],
]);

/** Сохраняем исходную строку в форме и URL. Страна, цвет, год и пагинация остаются в RPC. */
export function resolveMarkQuery(filters: MarkFilters) {
  if (!filters.q) return { filters };
  const clean = withoutMarkWord(filters.q);
  const spelling = spellings.get(normalizeKnowledgeText(clean));
  if (spelling && spelling !== filters.q) return { filters: { ...filters, q: spelling }, explanation: spelling };
  const yearMatch = clean.match(/^(.+?)\s+([12]\d{3})$/u);
  const name = factoryName(yearMatch?.[1] ?? clean);
  if (!name || name.key === "kpm" || (filters.maker && filters.maker !== name.key)) return { filters };
  if (!yearMatch && name.key === "spode") return { filters: { ...filters, q: name.label }, explanation: name.label };
  const year = yearMatch ? Number(yearMatch[2]) : filters.year;
  if (year && (year < 1500 || year > 2100 || (filters.year && filters.year !== year))) return { filters };
  return {
    filters: { ...filters, q: undefined, maker: name.key, year },
    explanation: [name.label, yearMatch?.[2]].filter(Boolean).join(" · "),
  };
}
