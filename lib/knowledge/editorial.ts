import { brandContentKey } from "./keys";
import type { MarkSummary } from "@/lib/reference/types";

export interface BrandEditorialImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  title: string;
  caption: string;
  credit?: string;
  sourceUrl: string;
  sourceTitle: string;
}

export interface BrandEditorial {
  intro?: string;
  historyTitle?: string;
  timeline: { year: string; title: string; text: string; sourceUrl: string; sourceTitle?: string }[];
  contextualImage?: BrandEditorialImage & { description: string; markHref?: string };
  symbolHistory?: BrandEditorialImage;
  sources: { title: string; url: string }[];
}

/** Curated, sourced editorial records. Do not infer historical dates from brand names. */
const EDITORIAL: Record<string, BrandEditorial> = {
  meissen: {
    intro: "Первая европейская мануфактура твёрдого фарфора. Фирменный знак — скрещённые мечи.",
    historyTitle: "Три века мейсенского фарфора",
    timeline: [
      { year: "1710", title: "Мануфактура в Альбрехтсбурге", text: "По указу Августа Сильного в Мейсене учреждают фарфоровую мануфактуру. Первое производство размещается в замке Альбрехтсбург.", sourceUrl: "https://www.meissen.com/net/geschichte", sourceTitle: "История MEISSEN" },
      { year: "1722", title: "Появление скрещённых мечей", text: "Мотив саксонского герба становится знаком мануфактуры. Мечи наносят кобальтом под глазурью.", sourceUrl: "https://www.meissen.com/net/momentodetail/300-years-swords", sourceTitle: "300 лет скрещённым мечам" },
      { year: "1733", title: "Скульптурный фарфор", text: "Иоганн Иоахим Кендлер становится главным модельмейстером. Его работа определяет развитие мейсенской фарфоровой пластики.", sourceUrl: "https://www.meissen.com/net/geschichte", sourceTitle: "История MEISSEN" },
      { year: "1774–1814", title: "Период Марколини", text: "Камилло Марколини руководит мануфактурой. Под скрещёнными мечами появляется звезда, а формы и декор обращаются к античности.", sourceUrl: "https://www.meissen.com/net/momentodetail/300-years-swords", sourceTitle: "300 лет скрещённым мечам" },
      { year: "1860-е", title: "Новое производство", text: "Мануфактура переезжает из замка в долину Трибиш. Производство получает собственный комплекс зданий.", sourceUrl: "https://www.meissen.com/net/geschichte", sourceTitle: "История MEISSEN" },
      { year: "1924–1934", title: "Точка Пфайффера", text: "Между клинками мечей ставят точку. Этот вариант знака связан со временем руководства Макса Адольфа Пфайффера.", sourceUrl: "https://www.meissen.com/net/momentodetail/300-years-swords", sourceTitle: "300 лет скрещённым мечам" },
    ],
    contextualImage: {
      src: "/brands/hero-meissen.jpg", alt: "Фарфоровый сосуд для вина в форме персика. Мейсен, около 1725 года.", width: 600, height: 600,
      title: "Ранний Мейсен в музейном собрании",
      description: "Сосуд для вина в форме персика помогает увидеть ранний фарфор мануфактуры: форму, роспись и золочение. На донце сохранились скрещённые мечи. Датировка относится к этому музейному предмету.",
      caption: "Около 1725 года. The Metropolitan Museum of Art, 1974.356.488.",
      credit: "The Lesley and Emma Sheafer Collection, Bequest of Emma A. Sheafer, 1973. Общественное достояние.",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/206015", sourceTitle: "The Metropolitan Museum of Art",
      markHref: "/marki/meissen/rannie-mechi-1722-1763",
    },
    symbolHistory: {
      src: "/brands/meissen-timeline.jpg", alt: "Изменения скрещённых мечей в юбилейной схеме мануфактуры MEISSEN", width: 1920, height: 807,
      title: "Как менялся знак скрещённых мечей",
      caption: "Исторические варианты знака на фарфоре — по юбилейной схеме MEISSEN. Это хронология клейм; она не устанавливает даты появления современных корпоративных логотипов.",
      credit: "MEISSEN · 300 years Crossed Swords", sourceUrl: "https://www.meissen.com/net/momentodetail/300-years-swords", sourceTitle: "Юбилейный материал MEISSEN",
    },
    sources: [
      { title: "MEISSEN — история мануфактуры", url: "https://www.meissen.com/net/geschichte" },
      { title: "MEISSEN — 300 лет скрещённым мечам", url: "https://www.meissen.com/net/momentodetail/300-years-swords" },
      { title: "The Met — сосуд для вина, около 1725 года", url: "https://www.metmuseum.org/art/collection/search/206015" },
    ],
  },
};

export function getBrandEditorial(slug: string, id?: string): BrandEditorial | null {
  const key = brandContentKey({ id, slug });
  return Object.hasOwn(EDITORIAL, key) ? EDITORIAL[key] : null;
}

/** Use the current parent slug, and hide the link when the example mark is no longer published. */
export function resolveEditorialMarkHref(markHref: string | undefined, marks: Pick<MarkSummary, "slug" | "maker_slug">[]): string | null {
  const markSlug = markHref?.split("/").filter(Boolean).at(-1);
  const mark = markSlug ? marks.find((candidate) => candidate.slug === markSlug) : undefined;
  return mark ? `/marki/${mark.maker_slug}/${mark.slug}` : null;
}
