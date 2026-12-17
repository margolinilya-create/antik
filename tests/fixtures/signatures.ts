import type { SignatureRecord } from "@/lib/knowledge/signature-index";
import type { Signature } from "@/lib/knowledge/signatures";

const photo = { src: "/placeholder.svg", alt: "Общий вид", rights: "cleared", credit: "Тест" } as const;

const example: Signature = {
  id: "vase",
  role: "paint",
  reading: "[?]. Daré / pinx.",
  basis: "tentative",
  artist: null,
  aliases: ["Даре", "Daré", "pinxit"],
  object: "Учебная ваза",
  technique: "Роспись",
  location: "Под ободком",
  observation: "Виден конец строки. Первый знак утрачен.",
  source: { title: "Тестовый каталог", url: "https://example.org/catalog", note: "В каталоге приведено сокращение." },
  limit: "Уточнить инициал по этому снимку нельзя.",
  overview: photo,
  detail: { ...photo, src: "/test-detail.svg", alt: "Фрагмент надписи" },
};

export const samples: Signature[] = [
  example,
  {
    ...example, id: "model", role: "model", basis: "comparison", reading: "L. D. Stein",
    artist: "Лео Даниэль Штайн", aliases: ["Leo Daniel Stein", "L D Stein"],
    object: "Учебная фигура", technique: "Рельеф", location: "На основании",
    observation: "Слева видна строка, буквы сливаются.",
    source: { ...example.source, note: "Написание приведено по второй фигуре." },
    limit: "Фамилия скульптора указывает на автора модели. Время выпуска фигуры неизвестно.",
  },
  {
    ...example, id: "oil", role: "painting", basis: "museum", reading: "AB 1801",
    artist: "Антон Берг", aliases: ["Anton Berg"], object: "Учебный пейзаж",
    observation: null, technique: "Масло", location: "Слева внизу",
    source: { ...example.source, note: "Музей приводит монограмму с годом." },
    limit: "Дата относится к картине.",
  },
  {
    ...example, id: "plate", reading: "A. B.", artist: "Алиса Браун", aliases: ["Alice Brown"],
    basis: "photo", object: "Учебная тарелка", observation: "Видны две буквы.",
    limit: "По инициалам нельзя установить авторство.",
  },
];

export const testRecords: SignatureRecord[] = samples.map((signature) => ({
  signature, reviewed: true, status: "published", itemId: null, articleId: null,
}));
