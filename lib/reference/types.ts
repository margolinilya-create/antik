// Типы справочника марок (/marki). Строки приходят из lib/queries/marks.ts.

export type MarkType =
  | "overglaze_print"
  | "underglaze"
  | "stamp"
  | "impressed"
  | "incised"
  | "handwritten"
  | "decal";
export type Confidence = "high" | "medium" | "low";
export type ReferenceStatus = "draft" | "review" | "published";
export type MakerKind = "tradition" | "factory" | "decorator" | "retailer" | "reign";

export interface Source {
  id: string;
  title: string;
  author: string | null;
  year: number | null;
  publisher: string | null;
  url: string | null;
  kind: "museum" | "book" | "article" | "archive" | "web";
  reliability: "primary" | "authoritative" | "secondary";
  locator: string | null;
  supports: string[];
}

export interface MarkImage {
  source: "commons" | "book" | "museum" | "own_upload" | "item";
  storage_path: string;
  alt_ru: string | null;
  author: string | null;
  license: string | null;
  license_url: string | null;
  source_page_url: string | null;
  width: number | null;
  height: number | null;
}

export interface MarkSummary {
  slug: string;
  maker_slug: string;
  maker_name_ru: string;
  country_code: string | null;
  name_ru: string;
  inscription_text: string | null;
  year_from: number | null;
  year_to: number | null;
  period_text: string | null;
  is_approximate: boolean;
  colors: string[];
  mark_type: MarkType | null;
  confidence: Confidence;
  image_path: string | null;
  image_source?: string;
  image_alt?: string;
}

export interface ClueSummary {
  slug: string;
  phrase: string;
  year_from: number | null;
  year_to: number | null;
  confidence: Confidence;
}

export interface MarkDetail extends MarkSummary {
  id: string;
  inscription_translation_ru: string | null;
  inscription_translit: string | null;
  motifs: string[];
  placement_ru: string | null;
  description_ru: string | null;
  dating_ru: string | null;
  fakes_ru: string | null;
  confusions_ru: string | null;
  notes_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
  status: ReferenceStatus;
  verified_at: string | null;
  updated_at: string;
  images: MarkImage[];
  sources: Source[];
  clues: ClueSummary[];
}

export interface FactorySummary {
  id?: string;
  slug: string;
  name_ru: string;
  name_original: string | null;
  country_code: string | null;
  city: string | null;
  active_from: number | null;
  active_to: number | null;
  mark_count: number;
  /** First actual illustration from the published mark set; never a fabricated logo. */
  identity_mark?: MarkSummary | null;
  sample_mark?: MarkSummary | null;
}

export interface FactoryRelation {
  relation: "acquired" | "renamed" | "successor" | "branch" | "decorated_for";
  year: number | null;
  note_ru: string | null;
  direction: "from" | "to";
  other: { slug: string; name_ru: string };
}

export interface FactoryReference extends Omit<FactorySummary, "mark_count"> {
  id: string;
  kind: MakerKind;
  reference_body_ru: string | null;
  show_in_store: boolean;
  has_brand_page: boolean;
  reference_updated_at: string | null;
  marks: MarkSummary[];
  relations: FactoryRelation[];
  sources: Source[];
}

export interface ClueDetail extends ClueSummary {
  explanation_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
  sources: Source[];
  marks: MarkSummary[];
}
