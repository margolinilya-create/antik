import "server-only";
import type { Signature } from "./signatures";

export interface SignatureRecord {
  status: "draft" | "review" | "published";
  reviewed: boolean;
  itemId: string | null;
  articleId: string | null;
  signature: Signature;
}

// В Git добавляем только согласованные материалы. Черновики и тестовые
// примеры сюда не импортируем.
const records: SignatureRecord[] = [];

export function publicSignatures(rows: readonly SignatureRecord[]) {
  return rows.filter(({ status, reviewed, signature: s }) =>
    status === "published" && reviewed && s.reading.trim() && s.limit.trim()
    && s.source.title.trim() && s.source.note.trim()
    && URL.canParse(s.source.url) && new URL(s.source.url).protocol === "https:"
    && [s.overview, s.detail].every((photo) => photo?.rights === "cleared"
      && photo.src && photo.alt.trim() && photo.credit.trim()),
  ).map(({ itemId, articleId, signature }) => ({ ...signature, itemId, articleId }));
}

export const publishedSignatures = publicSignatures(records);
