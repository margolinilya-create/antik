import { conditionLabel, formatDating, formatDimensions } from "@/lib/format";
import { stripBrand } from "@/lib/seo/title";
import type { ItemDetail } from "@/types/database";

/**
 * `<title>` и мета-описание карточки предмета (CLAUDE.md §8).
 *
 * Описание — 120–160 символов, где текст позволяет: собственное `seo_description` владельца, иначе
 * начало `description_ru`, иначе предложения из фактов предмета. Никакой цены, «магазина», доставки
 * и слова «антикварный» в генерируемом тексте (среди предметов есть вещи 1990-х) — §2.4–§2.6.
 * Проданный предмет начинается с «Продано»; у предмета в резерве — «В резерве» в начале или строка о резерве.
 */

export type ItemMetaInput = Pick<
  ItemDetail,
  | "title_ru"
  | "subtitle_ru"
  | "description_ru"
  | "seo_title"
  | "seo_description"
  | "status"
  | "price"
  | "price_on_request"
  | "condition"
  | "year_made_text"
  | "length_mm"
  | "height_mm"
  | "width_mm"
  | "depth_mm"
  | "diameter_mm"
  | "category"
  | "era"
  | "maker"
  | "materials"
  | "techniques"
>;

export const META_DESCRIPTION_MAX = 160;
export const META_DESCRIPTION_MIN = 120;
/** Заголовок без бренда: шаблон layout допишет « — RELIQUA» (10 символов), итог ≤ 65. */
export const META_TITLE_MAX = 55;

/** Предлоги и союзы, на которых обрезанный текст не заканчивается. */
const DANGLING_WORDS = new Set([
  "в", "и", "с", "к", "о", "у", "на", "по", "из", "за", "от", "до", "для", "а", "но", "или",
]);
/** Висящие знаки в конце обрезанного текста: запятая, тире, двоеточие, открытая скобка/кавычка. */
const DANGLING_TAIL = /[\s,;:—–\-«„“"(]+$/;

const STATUS_LINE: Partial<Record<ItemMetaInput["status"], string>> = {
  in_stock: "В наличии в галерее RELIQUA, цена по запросу.",
  // «В резерве.» стоит в начале описания (как «Продано.»): обрезка по 160 её не съест.
  reserved: "Можно оставить заявку в лист ожидания.",
  sold: "Галерея RELIQUA подберёт похожий предмет по запросу.",
};
const FILLERS = [
  "Фото, видео и отчёт о состоянии — по запросу.",
  "Подбор антиквариата под запрос.",
];

/** Пробелы и переводы строк → один пробел. */
function clean(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

function lcFirst(s: string): string {
  return s ? s[0].toLowerCase() + s.slice(1) : s;
}

/** Предложение с точкой в конце (если в конце уже есть знак конца предложения — без второй). */
function sentence(s: string): string {
  return /[.!?…]["»”)]*$/.test(s) ? s : `${s}.`;
}

/** Есть ли раздел в названии: первые 4 буквы раздела встречаются в названии («Икона 1859» / «Иконы»). */
function mentions(title: string, name: string): boolean {
  const stem = name.toLowerCase().replace(/[^a-zа-яё]/g, "").slice(0, 4);
  return stem.length > 0 && title.toLowerCase().includes(stem);
}

/** Снять с конца висящие знаки, предлоги и союзы. */
function stripDangling(s: string): string {
  let out = s;
  for (;;) {
    const before = out;
    out = out.replace(DANGLING_TAIL, "");
    const lastSpace = out.lastIndexOf(" ");
    const lastWord = out.slice(lastSpace + 1).toLowerCase();
    if (lastSpace > 0 && DANGLING_WORDS.has(lastWord)) out = out.slice(0, lastSpace);
    if (out === before) return out;
  }
}

/**
 * Обрезка мета-описания: до `max` — как есть; иначе по последней границе предложения в диапазоне
 * [min, max], иначе по последнему пробелу (не длиннее max − 1) с «…». Посреди слова не режем.
 */
export function truncateMeta(
  s: string,
  max = META_DESCRIPTION_MAX,
  min = META_DESCRIPTION_MIN,
): string {
  const text = clean(s);
  if (text.length <= max) return text;

  // Конец предложения: «.», «!», «?», «…», можно с закрывающей кавычкой, затем пробел.
  let cut = -1;
  for (const m of text.matchAll(/[.!?…]["»”)]?(?= )/g)) {
    const end = m.index + m[0].length;
    if (end > max) break;
    if (end >= min) cut = end;
  }
  if (cut > 0) return text.slice(0, cut);

  let head = text.slice(0, max - 1);
  if (text[max - 1] !== " ") {
    const lastSpace = head.lastIndexOf(" ");
    if (lastSpace > 0) head = head.slice(0, lastSpace);
  }
  return `${stripDangling(head)}…`;
}

/** Голова описания из фактов: «Название — раздел, мастер, датировка.» */
function factsHead(item: ItemMetaInput): string {
  const title = clean(item.title_ru);
  let head = title;
  const category = clean(item.category?.name_ru);
  if (category && !mentions(title, category)) head += ` — ${category.toLowerCase()}`;
  const maker = clean(item.maker?.name_ru);
  const named = [maker, clean(item.maker?.name_en)].some(
    (name) => name && title.toLowerCase().includes(name.toLowerCase()),
  );
  if (maker && !named) head += `, ${maker}`;
  const dating = clean(formatDating(item));
  if (dating) head += `, ${dating}`;
  return sentence(head);
}

function factsDescription(item: ItemMetaInput, shortDescription: string): string {
  const parts: string[] = [];
  if (item.status === "sold") parts.push("Продано.");
  if (item.status === "reserved") parts.push("В резерве.");
  parts.push(factsHead(item));

  const title = clean(item.title_ru).toLowerCase();
  const category = clean(item.category?.name_ru).toLowerCase();
  const subtitle = clean(item.subtitle_ru);
  if (subtitle && subtitle.toLowerCase() !== category && !title.includes(subtitle.toLowerCase())) {
    parts.push(sentence(subtitle));
  }
  const materials = item.materials
    .map((m) => clean(m.name_ru))
    .filter((name) => name && name.toLowerCase() !== category)
    .map(lcFirst);
  if (materials.length > 0) parts.push(`Материал: ${materials.join(", ")}.`);
  const techniques = item.techniques.map((t) => lcFirst(clean(t.name_ru))).filter(Boolean);
  if (techniques.length > 0) parts.push(`Техника: ${techniques.join(", ")}.`);
  const dimensions = formatDimensions(item);
  if (dimensions) parts.push(`Размеры: ${dimensions}.`);
  if (item.condition) parts.push(`Состояние: ${conditionLabel[item.condition].toLowerCase()}.`);
  if (shortDescription) parts.push(sentence(shortDescription));

  // Как на кнопке карточки. Сумму в метаданные не переносим даже при открытой цене.
  const statusLine = item.status === "in_stock" && !item.price_on_request && item.price != null
    ? "В наличии в галерее RELIQUA."
    : STATUS_LINE[item.status];
  if (statusLine) parts.push(statusLine);

  // Добор до 120 — только правдой о галерее: запрос фото и подбор есть на сайте.
  // Проданному предмету «фото по запросу» уже не к месту, подбор назван в строке статуса.
  if (item.status !== "sold") {
    for (const filler of FILLERS) {
      if (parts.join(" ").length >= META_DESCRIPTION_MIN) break;
      parts.push(filler);
    }
  }
  return truncateMeta(parts.join(" "));
}

/** Приставка статуса к тексту владельца: проданное и резерв не выдаём за «в наличии». */
function withStatus(item: ItemMetaInput, text: string): string {
  if (item.status === "sold" && !/^продано/i.test(text)) return `Продано. ${text}`;
  if (item.status === "reserved" && !/^(сейчас )?в резерве/i.test(text)) return `В резерве. ${text}`;
  return text;
}

/** Мета-описание карточки предмета: `description`, `og:description`, `twitter:description`. */
export function itemMetaDescription(item: ItemMetaInput): string {
  const seo = clean(item.seo_description);
  if (seo) return truncateMeta(withStatus(item, seo));

  const description = clean(item.description_ru);
  if (description.length >= META_DESCRIPTION_MIN) return truncateMeta(withStatus(item, description));

  return factsDescription(item, description);
}

/** Название, укороченное до `max`: без скобок, затем по границе слова с «…». */
function fitTitle(title: string, max: number): string {
  if (title.length <= max) return title;
  const noParens = clean(title.replace(/\s*\([^)]*\)/g, ""));
  if (noParens && noParens.length <= max) return noParens;
  const head = noParens.slice(0, max - 1);
  const lastSpace = head.lastIndexOf(" ");
  return `${stripDangling(lastSpace > 0 ? head.slice(0, lastSpace) : head)}…`;
}

/**
 * `<title>` карточки без бренда (его добавляет шаблон layout `%s — RELIQUA`).
 * `seo_title` владельца — как есть, только без бренда в конце. Иначе название и раздел строчными,
 * если раздела нет в названии и итог не длиннее 55: «Гейша, фарфор», «Икона 1859».
 */
export function itemMetaTitle(item: Pick<ItemDetail, "title_ru" | "seo_title" | "category">): string {
  const seo = stripBrand(clean(item.seo_title));
  if (seo) return seo;

  const title = fitTitle(clean(item.title_ru), META_TITLE_MAX);
  if (title.endsWith("…")) return title;
  const category = clean(item.category?.name_ru);
  if (category && !mentions(title, category)) {
    const withCategory = `${title}, ${category.toLowerCase()}`;
    if (withCategory.length <= META_TITLE_MAX) return withCategory;
  }
  return title;
}
