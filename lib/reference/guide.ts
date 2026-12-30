// В Storage редакционные схемы занимают отдельную серию имён среди own_upload.
// Путь доступен и в краткой выдаче, где нет ни автора, ни подписи.
export function markGuide(path: string | null) {
  const match = path?.match(/^marks\/[a-f0-9-]{36}\/reliqua-(diagram|reading)-[a-f0-9]{12}\.png$/);
  if (!match) return null;
  return match[1] === "diagram"
    ? { label: "Схема клейма", note: "Показано расположение основных деталей. Цвет и пропорции условны." }
    : { label: "По описанию", note: "Показаны только известные признаки. Точный вид оттиска не подтверждён." };
}

/** Хранилище и тип иллюстрации различаются. Музей или Commons может дать и прорисовку. */
export function isDrawing(source?: string, alt?: string | null) {
  return source === "book" || /^\s*(прорисовка|рисунок)(?:\s|[.,:·–—-]|$)/iu.test(alt ?? "");
}

export function illustrationLabel(mark: { image_path: string | null; image_source?: string; image_alt?: string }) {
  const guide = markGuide(mark.image_path);
  if (guide) return guide.label === "Схема клейма" ? "Схема" : guide.label;
  if (isDrawing(mark.image_source, mark.image_alt)) return "Рисунок";
  if (["commons", "museum", "item"].includes(mark.image_source ?? "")) return "Фото";
  return "";
}
