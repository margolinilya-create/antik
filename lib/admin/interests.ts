import type { ItemStatus } from "@/types/database";

export const interestStates = {
  interested: "Интересуется",
  contacted: "Связались",
  closed: "Закрыт",
} as const;
export type InterestState = keyof typeof interestStates;
export type InterestView = "active" | "due" | "closed";
export type InterestItem = { id: string; title_ru: string; slug: string; status: ItemStatus; image: string | null };
export type Interest = {
  id: string;
  item: InterestItem;
  inquiry_id: string | null;
  customer_name: string;
  contact: string;
  note: string;
  state: InterestState;
  follow_up_on: string | null;
  updated_at: string;
};
export type InterestPage = { rows: Interest[]; total: number };
export type InterestSeed = { customer_name: string; contact: string; inquiry_id: string | null };
export const INTEREST_PAGE = 20;

export function moscowDay(date = new Date()) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" });
}

export function contactKind(text: string) {
  if (/^@[A-Za-z0-9_]{3,32}$/.test(text)) return "telegram";
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text)) return "email";
  if (/^\+?[\d ()-]+$/.test(text) && /^\d{7,20}$/.test(text.replace(/\D/g, ""))) return "phone";
  return null;
}

export function contactLink(text: string) {
  switch (contactKind(text)) {
    case "phone": return "tel:" + text.replace(/[^\d+]/g, "");
    case "email": return "mailto:" + text.replace(/[?#%]/g, encodeURIComponent);
    case "telegram": return "https://t.me/" + text.slice(1);
    default: return undefined;
  }
}
