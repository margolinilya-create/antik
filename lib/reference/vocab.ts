import type { Confidence, MakerKind, MarkType } from "./types";

// Подписи словарей справочника. Ключи совпадают со значениями в БД (0030).

export const MARK_TYPES: Record<MarkType, string> = {
  overglaze_print: "Надглазурная печать",
  underglaze: "Подглазурная",
  stamp: "Штамп",
  impressed: "Оттиск в массе",
  incised: "Процарапанная",
  handwritten: "Рукописная",
  decal: "Деколь",
};

export const CONFIDENCE: Record<Confidence, { label: string; hint: string }> = {
  high: { label: "Высокая", hint: "подтверждено двумя независимыми источниками" },
  medium: { label: "Средняя", hint: "один надёжный источник" },
  low: { label: "Низкая", hint: "источники расходятся или вторичны" },
};

export const COLORS: Record<string, { ru: string; swatch: string }> = {
  blue: { ru: "синий", swatch: "#2f4f9e" },
  cobalt: { ru: "кобальт", swatch: "#1f2f7a" },
  green: { ru: "зелёный", swatch: "#3f7a4a" },
  red: { ru: "красный", swatch: "#a23a2f" },
  black: { ru: "чёрный", swatch: "#1d1d1b" },
  gold: { ru: "золото", swatch: "#b38b3e" },
  brown: { ru: "коричневый", swatch: "#6b4a32" },
  purple: { ru: "пурпурный", swatch: "#6d3a78" },
  gray: { ru: "серый", swatch: "#7a7a76" },
  multicolor: { ru: "многоцветный", swatch: "#9a8c7a" },
};

export const MOTIFS: Record<string, string> = {
  crossed_swords: "Скрещённые мечи",
  crown: "Корона",
  eagle: "Орёл",
  double_eagle: "Двуглавый орёл",
  monogram: "Монограмма",
  scepter: "Скипетр",
  shield: "Щит",
  beehive: "Улей",
  anchor: "Якорь",
  star: "Звезда",
  sun: "Солнце",
  lion: "Лев",
  wreath: "Венок",
  cross: "Крест",
  hammer_sickle: "Серп и молот",
  text_only: "Только надпись",
  bird: "Птица",
  flower: "Цветок",
  castle: "Замок",
};

export const isColor = (s: string): boolean => Object.hasOwn(COLORS, s);
export const isMotif = (s: string): boolean => Object.hasOwn(MOTIFS, s);
export const isMarkType = (s: string): s is MarkType => Object.hasOwn(MARK_TYPES, s);

// Словари админки справочника (значения — как в enum / CHECK миграции 0030).

/** Что подтверждает источник (mark_sources.supports и др.). */
export const SUPPORTS: Record<string, string> = {
  years: "Годы",
  inscription: "Надпись",
  description: "Описание",
  dating: "Датировка",
  placement: "Где ставилась",
  fakes: "Подделки",
  history: "История фабрики",
  // Словарь (/slovar): определение термина и как узнать на предмете.
  definition: "Определение",
  identification: "Как узнать",
};

export const SOURCE_KINDS: Record<string, string> = {
  museum: "Музей",
  book: "Книга",
  article: "Статья",
  archive: "Архив",
  web: "Сайт",
};

export const SOURCE_RELIABILITY: Record<string, string> = {
  primary: "Первоисточник",
  authoritative: "Авторитетный",
  secondary: "Вторичный",
};

export const MAKER_KINDS: Record<MakerKind, string> = {
  tradition: "Традиция",
  factory: "Фабрика",
  decorator: "Мастерская росписи",
  retailer: "Торговый дом",
  reign: "Марка правления",
};

export const REFERENCE_STATUSES: Record<string, string> = {
  draft: "Черновик",
  review: "На проверке",
  published: "Опубликовано",
};

export const MAKER_RELATIONS: Record<string, string> = {
  acquired: "приобрела",
  renamed: "переименована в",
  successor: "преемник —",
  branch: "филиал —",
  decorated_for: "расписывала фарфор фабрики",
};

/** Лицензии Commons, с которыми фото марки можно взять к себе (спека: PD, CC0, CC BY, CC BY-SA). */
export const COMMONS_LICENSES = [
  "Public domain",
  "CC0 1.0",
  "CC BY 2.0",
  "CC BY 2.5",
  "CC BY 3.0",
  "CC BY 4.0",
  "CC BY-SA 2.0",
  "CC BY-SA 2.5",
  "CC BY-SA 3.0",
  "CC BY-SA 4.0",
] as const;
