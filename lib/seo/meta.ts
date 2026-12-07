import type { Metadata } from "next";
// Размер, тип и подпись карточки сайта — из самого файла карточки (одна правда, без копии).
import { alt, contentType, size } from "@/app/opengraph-image";

/** Заголовок главной и заголовок по умолчанию (корневой layout). */
export const SITE_TITLE = "RELIQUA — антикварная галерея: подбор и продажа";

/**
 * Описание главной и описание по умолчанию. Только то, что верно сегодня (§2.4): без скрытых
 * разделов (самовары, монеты) и без обещаний сервиса.
 */
export const SITE_DESCRIPTION =
  "Антикварная галерея RELIQUA: фарфор, художественное стекло, серебро, мебель, живопись, иконы. Каждый предмет в единственном экземпляре, цена по запросу.";

/**
 * Карточка для соцсетей по умолчанию — `app/opengraph-image.tsx`. Страница со своим `openGraph`
 * целиком заменяет родительский (метаданные сливаются поверхностно), и картинка корневого сегмента
 * пропала бы — поэтому `pageMeta` передаёт её явно.
 */
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: size.width,
  height: size.height,
  type: contentType,
  alt,
} as const;

export interface PageMetaInput {
  /** Канонический путь страницы — он же og:url. `null` — страница без canonical (noindex-варианты). */
  path: string | null;
  /** Заголовок без бренда: « — RELIQUA» допишет шаблон корневого layout. */
  title?: string;
  /** Заголовок как есть, мимо шаблона (главная). */
  absoluteTitle?: boolean;
  description?: string;
  ogType?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  /**
   * `"segment"` — у сегмента свой `opengraph-image` (предмет, статья): ключа `images` нет, иначе
   * Next не подставит файл сегмента. По умолчанию — карточка сайта.
   */
  ogImage?: "default" | "segment";
  robots?: Metadata["robots"];
}

/**
 * Метаданные страницы витрины: title, description, canonical и Open Graph с `og:url`, равным
 * canonical (CLAUDE.md §8). Поля OG задаются явно: вложенный `openGraph` страницы заменяет
 * родительский целиком. В корневом layout `openGraph.url` нет — иначе все страницы без своего OG
 * унаследовали бы адрес главной. `og:title` — без бренда (бренд — в `og:site_name`).
 */
export function pageMeta(p: PageMetaInput): Metadata {
  const article = p.ogType === "article";
  const openGraph = {
    ...(p.path !== null ? { url: p.path } : {}),
    ...(p.title ? { title: p.title } : {}),
    ...(p.description ? { description: p.description } : {}),
    locale: "ru_RU",
    siteName: "RELIQUA",
    ...((p.ogImage ?? "default") === "default" ? { images: [{ ...DEFAULT_OG_IMAGE }] } : {}),
    ...(article
      ? {
          type: "article" as const,
          ...(p.publishedTime ? { publishedTime: p.publishedTime } : {}),
          ...(p.modifiedTime ? { modifiedTime: p.modifiedTime } : {}),
        }
      : { type: "website" as const }),
  };
  return {
    ...(p.title ? { title: p.absoluteTitle ? { absolute: p.title } : p.title } : {}),
    ...(p.description ? { description: p.description } : {}),
    ...(p.path !== null ? { alternates: { canonical: p.path } } : {}),
    openGraph,
    ...(p.robots ? { robots: p.robots } : {}),
  };
}
