export const COLLECTORS_PATH = "/collectors";

export const KNOWLEDGE_SECTIONS = [
  {
    id: "brands",
    href: "/brands",
    label: "Бренды",
    description: "Мануфактуры и мастера: история, фирменные знаки и связанные материалы.",
  },
  {
    id: "marks",
    href: "/marki",
    label: "Клейма",
    description: "Марки на предметах: изображения, периоды использования и признаки датировки.",
  },
  {
    id: "glossary",
    href: "/slovar",
    label: "Словарь",
    description: "Материалы, техники и термины, которые встречаются в описаниях предметов.",
  },
  {
    id: "journal",
    href: "/journal",
    label: "Журнал",
    description: "Статьи об атрибуции, истории вещей и собирательстве.",
  },
] as const;

export type KnowledgeSection = (typeof KNOWLEDGE_SECTIONS)[number]["id"];
