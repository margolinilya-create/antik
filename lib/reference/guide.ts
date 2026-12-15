// В Storage редакционные схемы занимают отдельную серию имён среди own_upload.
// Путь доступен и в краткой выдаче, где нет ни автора, ни подписи.
export function markGuide(path: string | null) {
  const match = path?.match(/^marks\/[a-f0-9-]{36}\/reliqua-(diagram|reading)-[a-f0-9]{12}\.png$/);
  if (!match) return null;
  return match[1] === "diagram"
    ? { label: "Схема клейма", note: "Показано расположение основных деталей. Цвет и пропорции условны." }
    : { label: "По описанию", note: "Показаны только известные признаки. Точный вид оттиска не подтверждён." };
}
