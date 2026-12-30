import { markLabel } from "./mark-labels";
import { truncateMeta } from "@/lib/seo/item-meta";
import { stripBrand } from "@/lib/seo/title";
import { formatYears } from "@/lib/reference/years";
import { BRAND_CONTENT_KEYS } from "@/lib/knowledge/keys";
import { COLORS, MARK_TYPES } from "@/lib/reference/vocab";
import type { CountryInfo } from "@/lib/reference/countries";
import type { ClueDetail, FactoryReference, MarkDetail } from "@/lib/reference/types";

// Заголовки и правила индексации справочника марок. Бренд в title не пишем: его
// добавляет шаблон корневого layout (`%s — RELIQUA`).

/** Марка без собственного текста хотя бы такой длины — тонкая страница, noindex. */
export const MIN_DESCRIPTION_CHARS = 300;

export function isMarkIndexable(
  m: Pick<MarkDetail, "status" | "description_ru" | "sources">,
): boolean {
  return (
    m.status === "published" &&
    (m.description_ru?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS &&
    m.sources.length > 0
  );
}

/** Датирующая надпись индексируется по тому же порогу, что и марка: свой текст и источник. */
export function isClueIndexable(c: Pick<ClueDetail, "explanation_ru" | "sources">): boolean {
  return (c.explanation_ru?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS && c.sources.length > 0;
}

type MarkTitleData = Pick<MarkDetail, "name_ru" | "maker_name_ru" | "seo_title" | "year_from" | "year_to" | "is_approximate" | "period_text">;

// Словесные границы не переводим в точные годы. Дата примера относится только к нему.
function period(m: MarkTitleData) {
  if (m.year_from != null || m.year_to != null) {
    return formatYears(m.year_from, m.year_to, { approximate: m.is_approximate });
  }
  return (m.period_text ?? "").trim().replace(/(?:^|,\s*)(?:годы не установлены|не датирована)$/iu, "");
}

export function markTitle(m: MarkTitleData): string {
  const own = m.seo_title?.trim();
  if (own) return stripBrand(own);
  const title = [markLabel(m.maker_name_ru, m.name_ru), period(m)].filter(Boolean).join(" · ");
  return title.length <= 83 && !/клеймо/iu.test(title) ? "Клеймо " + title : title;
}

export function markDescription(m: MarkDetail): string {
  const own = m.seo_description?.trim();
  if (own) return truncateMeta(own);
  const date = period(m);
  const parts = [`${m.name_ru} — ${m.maker_name_ru}${date ? ", " + date : ""}.`];
  if (m.inscription_text && !m.name_ru.includes(m.inscription_text)) parts.push(`Надпись «${m.inscription_text}».`);
  const look = [
    m.mark_type ? MARK_TYPES[m.mark_type] : null,
    ...m.colors.filter((c) => Object.hasOwn(COLORS, c)).map((c) => COLORS[c].ru),
  ].filter(Boolean);
  if (look.length) parts.push(`${look.join(", ")}.`);
  parts.push("Как датировать, с чем путают, источники.");
  return truncateMeta(parts.join(" "));
}

// Редакционные названия закреплены за проверенными фабриками, даже если изменится адрес.
const DATED_GUIDES: Record<string, { title: string; hint: string }> = {
  lfz: {
    title: "Клейма ЛФЗ и ИФЗ по годам",
    hint: "Для советского фарфора найдите на шкале монограмму «ЛФЗ». Если на донце вензель, сравните начертание букв и цифр с императорскими марками.",
  },
  dulevo: {
    title: "Клейма Дулёво по годам",
    hint: "На дулёвском фарфоре встречаются надписи, монограмма «ДЗ» и силуэт сокола. Сравните рисунок знака и текст под ним с примерами на шкале.",
  },
  kuznetsov: {
    title: "Клейма фарфора Кузнецова по годам",
    hint: "Прочитайте надпись целиком. В клеймах Кузнецова рядом с фамилией встречаются названия разных фабрик. Сравните строки под орлом и место производства.",
  },
  gardner: {
    title: "Клейма Гарднера по годам — фарфор Вербилок",
    hint: "Обратите внимание на цвет и форму знака. В справочнике можно сравнить кобальтовую букву G, скрещённые мечи и печатное клеймо с двуглавым орлом.",
  },
  meissen: {
    title: "Клейма Мейсен (Meissen) по годам",
    hint: "Для датировки мейсенского фарфора сравните форму скрещённых мечей и дополнительные знаки. Проверьте, есть ли под мечами дуга или буквы над ними.",
  },
};

export function datedGuide(f: Pick<FactoryReference, "id" | "marks">) {
  if (!f.marks.some((m) => m.year_from != null || m.year_to != null)) return undefined;
  return DATED_GUIDES[BRAND_CONTENT_KEYS[f.id]];
}

export function factoryTitle(f: FactoryReference): string {
  const guide = datedGuide(f);
  if (guide) return guide.title;
  const title = `Клейма и марки ${f.name_ru}`;
  const original = f.name_original?.trim();
  if (!original || f.name_ru.includes(original)) return title;
  const withOriginal = `${title} (${original})`;
  return withOriginal.length <= 56 ? withOriginal : title;
}

export function countryTitle(c: CountryInfo): string {
  return `Клейма ${c.adjective_gen} фарфора: фабрики и марки`;
}

export function clueTitle(c: { phrase: string }): string {
  return `«${c.phrase}» на фарфоре: как датировать`;
}
