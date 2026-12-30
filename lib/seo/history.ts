import { BRAND_CONTENT_KEYS } from "@/lib/knowledge/keys";
import type { FactoryReference } from "@/lib/reference/types";
import { MIN_DESCRIPTION_CHARS } from "./reference";

// Только проверенные истории. При переименовании адреса привязка сохраняется по ID.
// Изменение статуса публикации, удаление текста или источников снимает исключение.
const histories = new Map([
  ["lfz", {
    title: "Императорский фарфоровый завод и ЛФЗ — история завода",
    description: "История фарфорового завода в Петербурге с 1744 года. Как менялись название предприятия и его знаки от императорских вензелей до монограммы ЛФЗ.",
  }],
  ["gardner", {
    title: "Завод Гарднера в Вербилках — история мануфактуры",
    description: "Завод Гарднера в Вербилках, орденские сервизы и ранние марки. История производства фарфора и фаянса до и после перехода к Кузнецову.",
  }],
  ["kuznetsov", {
    title: "Товарищество М. С. Кузнецова — история и фабрики",
    description: "Фабрики Кузнецовых до учреждения Товарищества и после него. Как связаны названия предприятий и какие надписи встречаются на фарфоре и фаянсе.",
  }],
  ["dulevo", {
    title: "Дулёвский фарфоровый завод — история производства",
    description: "От завода Кузнецова в Дулёве до советского фарфора. Как менялись марки предприятия после национализации и когда появился знак с соколом.",
  }],
  ["popov", {
    title: "Фарфоровый завод Попова в Горбунове — история и марки",
    description: "История фарфорового завода в селе Горбуново. Производство при А. Г. Попове, наследники, закрытие предприятия и знаки на изделиях.",
  }],
]);

export function hasReviewedHistory(id: string) {
  return histories.has(BRAND_CONTENT_KEYS[id]);
}

// Входные данные берём из getFactoryReference, который возвращает только опубликованные фабрики.
export function historyMetadata(f: Pick<FactoryReference, "id" | "has_brand_page" | "reference_body_ru" | "sources" | "marks"> | null) {
  if (!f?.has_brand_page || !f.sources.length || !f.marks.length ||
      (f.reference_body_ru?.trim().length ?? 0) < MIN_DESCRIPTION_CHARS) return undefined;
  return histories.get(BRAND_CONTENT_KEYS[f.id]);
}
