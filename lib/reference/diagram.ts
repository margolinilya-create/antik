// Лимит Server Actions — 1 МБ вместе с multipart и полями формы.
export const MAX_DIAGRAM_BYTES = 900 * 1024;
export const DIAGRAM_ALT_MAX = 275; // Ещё до 25 символов занимает подпись редакции.

/** Ссылка для сверки на витрине. Сервер берёт её из источника, связанного с маркой. */
export function isDiagramSource(url: string | null): url is string {
  if (!url || url.length > 2000 || !/^https:\/\/[^/]/.test(url) || /[\s\\\p{Cc}]/u.test(url)) return false;
  try {
    const u = new URL(url);
    return !u.username && !u.password && /^[^.]+\..+/.test(u.hostname);
  } catch {
    return false;
  }
}

/** Название вида всегда соответствует имени файла, в том числе при вставке готового alt. */
export function diagramCaption(kind: "diagram" | "reading", text: string): string | null {
  const label = kind === "diagram" ? "Схема клейма" : "По описанию";
  const caption = /^(Схема клейма|По описанию)(?:\s*·\s*RELIQUA)?(?:\s*[-–—:]\s*|\s+|$)/i;
  const value = text.trim();
  const match = value.match(caption);
  if (match && match[1].toLowerCase() !== label.toLowerCase()) return null;
  const description = value.replace(caption, "").trim();
  if (!description || description.length > DIAGRAM_ALT_MAX || caption.test(description)) return null;
  return `${label} · RELIQUA — ${description}`;
}
