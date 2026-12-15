import { imageUrl } from "@/lib/supabase/storage";
import { formatYears } from "@/lib/reference/years";
import type { MarkSummary } from "@/lib/reference/types";
import { brandContentKey } from "./keys";
import { markGuide } from "@/lib/reference/guide";

/** An actual source image. A historical mark is never presented as a modern logo. */
export interface BrandIdentity {
  src: string;
  alt: string;
  kind: "logo" | "historical-mark";
  caption: string;
  sourceUrl: string;
  sourceTitle: string;
  width: number;
  height: number;
  credit?: string;
  licenseUrl?: string;
  needsDarkBackground?: boolean;
}

const IDENTITIES: Record<string, BrandIdentity> = {
  "baccarat": {
    "src": "/brands/baccarat-logo.svg",
    "alt": "Логотип Baccarat",
    "sourceUrl": "https://www.baccarat.com/en_nl/",
    "sourceTitle": "Baccarat — официальный сайт",
    "width": 168,
    "height": 64,
    "kind": "logo",
    "caption": "Современный логотип"
  },
  "lfz": {
    "src": "/brands/lfz-logo.svg",
    "alt": "Юбилейный логотип Императорского фарфорового завода",
    "sourceUrl": "https://www.ipm.ru/",
    "sourceTitle": "Императорский фарфоровый завод — официальный сайт",
    "width": 406,
    "height": 177,
    "kind": "logo",
    "caption": "Юбилейный фирменный знак"
  },
  "dulevo": {
    "src": "/brands/dulevo-logo.png",
    "alt": "Логотип Дулёвского фарфорового завода",
    "sourceUrl": "https://dfz.ru/",
    "sourceTitle": "Дулёвский фарфоровый завод — официальный сайт",
    "width": 511,
    "height": 214,
    "kind": "logo",
    "caption": "Современный логотип"
  },
  "gusev": {
    "src": "/brands/gusev-logo.svg",
    "alt": "Логотип Гусевского хрустального завода",
    "sourceUrl": "https://www.goose-crystal.ru/",
    "sourceTitle": "Гусевской хрустальный завод имени Мальцова — официальный сайт",
    "width": 200,
    "height": 46,
    "kind": "logo",
    "caption": "Современный логотип"
  },
  "moser": {
    "src": "/brands/moser-logo.svg",
    "alt": "Логотип часовой мануфактуры H. Moser & Cie.",
    "sourceUrl": "https://www.h-moser.com/en",
    "sourceTitle": "H. Moser & Cie. — официальный сайт часовой мануфактуры",
    "width": 208,
    "height": 98,
    "kind": "logo",
    "caption": "Современный логотип"
  },
  "bolin": {
    "src": "/brands/bolin-logo.png",
    "alt": "Логотип W.A. Bolin",
    "sourceUrl": "https://bolin.se/",
    "sourceTitle": "W.A. Bolin — официальный сайт",
    "width": 566,
    "height": 144,
    "kind": "logo",
    "caption": "Современный логотип"
  },
  "sevres": {
    "src": "/brands/sevres-logo.png",
    "alt": "Логотип Manufacture de Sèvres",
    "sourceUrl": "https://boutique.sevresciteceramique.fr/fr/",
    "sourceTitle": "Boutique de la Manufacture de Sèvres — официальный сайт",
    "width": 300,
    "height": 87,
    "kind": "logo",
    "caption": "Современный логотип",
    "needsDarkBackground": true
  },
  meissen: {
    src: "/brands/meissen-wordmark.png",
    alt: "Современный словесный логотип MEISSEN",
    kind: "logo",
    caption: "Современный логотип",
    sourceUrl: "https://www.meissen.com/net/",
    sourceTitle: "MEISSEN · официальный сайт",
    width: 441,
    height: 72,
    credit: "MEISSEN",
  },
};

/** Fallbacks use published marks supplied by the public query, never invented monograms. */
export function getBrandIdentity(slug: string, marks: MarkSummary[] = [], id?: string): BrandIdentity | null {
  const key = brandContentKey({ id, slug });
  if (Object.hasOwn(IDENTITIES, key)) return IDENTITIES[key];
  const mark = marks.find((m) => m.maker_slug === slug && m.image_path && !markGuide(m.image_path));
  if (!mark?.image_path) return null;
  return {
    src: imageUrl(mark.image_path, { width: 500 }),
    alt: `${mark.maker_name_ru}: ${mark.name_ru}`,
    kind: "historical-mark",
    caption: `Клеймо · ${formatYears(mark.year_from, mark.year_to, { periodText: mark.period_text })}`,
    sourceUrl: `/marki/${mark.maker_slug}/${mark.slug}`,
    sourceTitle: "Описание клейма и источник изображения",
    width: 500,
    height: 500,
  };
}
