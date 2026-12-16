import type { ReferenceStatus } from "@/lib/reference/types";

/**
 * Domain types. Hand-written for the foundation; once a live Supabase project
 * is connected, regenerate with `supabase gen types typescript` and replace.
 */
export type ItemStatus = "draft" | "in_stock" | "reserved" | "sold" | "archived";
export type Currency = "RUB" | "USD" | "EUR";
export type InquiryType =
  | "reserve"
  | "buy"
  | "question"
  | "offer"
  | "sell"
  | "sourcing"
  | "waitlist";
export type InquiryStatus = "new" | "in_progress" | "won" | "lost";
/** RPC 0036. Версия передаётся строкой Postgres, без округления до миллисекунд. */
export interface ItemWriteArgs {
  p_id: string | null;
  p_expected_updated_at: string | null;
  p_confirm_return: boolean;
}
export interface SaveItemArgs extends ItemWriteArgs {
  p_item: Record<string, unknown>;
  p_material_ids: string[];
  p_technique_ids: string[];
}
export interface SetItemStatusArgs extends ItemWriteArgs {
  p_id: string;
  p_expected_updated_at: string;
  p_status: ItemStatus;
}
export interface SetItemMarksArgs {
  p_item_id: string;
  p_mark_ids: string[];
  p_expected_mark_ids: string[];
}
export interface ChangeInquiryReservationArgs {
  p_inquiry_id: string;
  p_action: "reserve" | "sold" | "released";
  p_expected_item_ids: string[];
  p_expected_updated_at: string;
}
export interface CancelInquirySaleArgs {
  p_inquiry_id: string;
  p_expected_item_ids: string[];
  p_expected_updated_at: string;
}

export type ConditionGrade =
  | "mint"
  | "excellent"
  | "good"
  | "fair"
  | "restored"
  | "as_is";

export interface ItemImage {
  id?: string;
  storage_path: string;
  alt_ru: string | null;
  width: number | null;
  height: number | null;
  blurhash: string | null;
  /** Размытое превью (0024); null — у фото до фазы 4 без бэкфилла. */
  blur_data_url?: string | null;
  /** Есть у фото карточки предмета (getItemBySlug); в списках не выбирается. */
  sort_order?: number;
  is_primary?: boolean;
}

/** Shape returned by the `search_items` RPC for each list row. */
export interface ItemListRow {
  year_made_text?: string | null;
  id: string;
  slug: string;
  title_ru: string;
  subtitle_ru: string | null;
  price: number | null;
  currency: Currency;
  price_on_request: boolean;
  status: ItemStatus;
  category: string | null;
  era: string | null;
  maker: string | null;
  image: ItemImage | null;
}

export interface FacetValue {
  slug: string;
  name: string;
  count: number;
}

export interface Facets {
  categories: FacetValue[];
  eras: FacetValue[];
  makers: FacetValue[];
  materials: FacetValue[];
  price: { min: number | null; max: number | null } | null;
}

export interface SearchResult {
  items: ItemListRow[];
  total: number;
  facets: Facets;
}

/** Full item detail (item page). */
export interface ItemDetail {
  id: string;
  slug: string;
  title_ru: string;
  subtitle_ru: string | null;
  description_ru: string | null;
  condition: ConditionGrade | null;
  condition_note_ru: string | null;
  provenance_ru: string | null;
  year_made_text: string | null;
  year_made_from: number | null;
  year_made_to: number | null;
  length_mm: number | null;
  height_mm: number | null;
  width_mm: number | null;
  depth_mm: number | null;
  diameter_mm: number | null;
  weight_g: number | null;
  price: number | null;
  currency: Currency;
  price_on_request: boolean;
  status: ItemStatus;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
  category: { slug: string; name_ru: string } | null;
  era: { slug: string; name_ru: string } | null;
  maker: {
    slug: string;
    name_ru: string;
    name_en: string | null;
    show_in_store: boolean;
    reference_status: ReferenceStatus;
  } | null;
  materials: { slug: string; name_ru: string }[];
  techniques: { slug: string; name_ru: string }[];
  images: ItemImage[];
}

export type EditInquiryArgs = { p_id: string; p_expected_updated_at: string } & (
  { p_status: InquiryStatus } | { p_note: string | null }
);
