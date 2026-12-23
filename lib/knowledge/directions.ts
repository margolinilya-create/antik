import { SIGNATURES_PATH } from "./signatures";

export const groups = ["Определить предмет", "Изучить историю", "Разобраться в деталях"];

export function directions(signaturesAvailable: boolean) {
  return [
    {
      group: 0, name: "Клейма фарфора", description: "Фабрики, знаки и годы выпуска",
      href: "/marki", quick: "Клейма",
      path: "M8 5L35 34 32 34 8 10ZM27 36l10-9m-4 6 6 6M36 5 9 34h3L36 10ZM7 27l10 9m-6-3-6 6M20 33h4m-2-2v4",
    },
    {
      group: 0, name: "Клейма серебра", description: "Пробы, города и именники",
      href: null, quick: null,
      path: "M5 11Q21 2 39 11V33Q22 42 5 33ZM8 13Q22 6 36 13M8 31q14 7 28 0 M16 21c-8-4 1-10 4-6s-1 5-4 6c-11 5 3 12 5 5q1-3-5-5M31 30V14L23 25H35",
    },
    {
      group: 0, name: "Подписи художников", description: "Росписи и автографы",
      href: signaturesAvailable ? SIGNATURES_PATH : null, quick: null,
      path: "M3 32C24 7 24 6 20 24S5 37 10 24 33 4 34 7 7 37 24 28L31 23 29 28 36 22Q29 36 42 25M9 38Q24 31 39 35",
    },
    {
      group: 0, name: "Марки стекла", description: "Гравировки и подписи на стекле",
      href: null, quick: null,
      path: "M10 5h24M13 5c0 11-11 14-3 27l6 7h12l6-7c8-13-3-16-3-27M13 9h18M10 16l12 23 12-23M22 10v29M8 23h28M11 31h22M15 12l18 19M29 12 11 31",
    },
    {
      group: 0, name: "Монограммы", description: "Переплетённые инициалы",
      href: null, quick: null,
      path: "M5 36h12m10 0h12M7 36 22 6l15 30M13 25h18M7 10h8l8 24 8-24h7M11 10v26M34 10v26M18 5h8",
    },
    {
      group: 0, name: "Датирующие надписи", description: "Названия стран и пометы фабрик",
      href: "/marki/priznaki", quick: "Надписи",
      path: "M10 5h24M10 39h24M13 8c0 11 9 11 9 14s-9 4-9 14M31 8c0 11-9 11-9 14s9 4 9 14M11 8h22M11 36h22M17 15h10l-5 5ZM16 35l6-5 6 5M22 25v2",
    },
    {
      group: 1, name: "Мануфактуры и мастера", description: "Бренды, мастерские и фабрики",
      href: "/brands", quick: "Бренды",
      path: "M4 16 22 5l18 11ZM5 19h34M4 39h36M7 36h30M9 19v17m4-17v17m7-17v17m4-17v17m7-17v17m4-17v17M20 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
    },
    {
      group: 1, name: "Художники и скульпторы", description: "Биографии и произведения",
      href: null, quick: null,
      path: "M6 38q3-5 10-7l1-6Q6 16 14 8t17 2l-1 5 4 6-4 1q2 8-5 6v4l10 6ZM12 17Q21 15 23 9q2 5 7 5M17 25q-2-6 3-8M26 17h2M16 31l9 5 2-3M5 40h31",
    },
    {
      group: 1, name: "Стили и эпохи", description: "От барокко до ар-деко",
      href: null, quick: null,
      path: "M5 38h34M8 34 4 18l7 3-2-11 8 6 5-12 5 12 8-6-2 11 7-3-4 16ZM11 21l11 13 11-13M17 16l5 18 5-18M22 5v29M9 29l13 5 13-5",
    },
    {
      group: 2, name: "Словарь", description: "Термины с примерами",
      href: "/slovar", quick: "Словарь",
      path: "M4 9q10-2 18 4 8-6 18-4v26q-10-2-18 4-8-6-18-4ZM22 13v26M8 14l9 2M8 19l9 2M8 24l9 2M36 14l-9 2M36 19l-9 2M36 24l-9 2",
    },
    {
      group: 2, name: "Материалы и техники", description: "Фарфор, стекло, металл и декор",
      href: null, quick: null,
      path: "M17 27Q10 24 6 33l-3 6q18 1 14-12L36 5q5-2 3 3L20 30ZM20 23l4 4M8 36l6-5M4 20Q5 7 21 5M24 39q14-4 15-17M8 20Q9 11 19 10M24 35q10-3 11-12",
    },
    {
      group: 2, name: "Сохранность", description: "Дефекты, реставрация и уход",
      href: null, quick: null,
      path: "M6 16a13 13 0 1 0 26 0 13 13 0 1 0-26 0M28 26l4 4 2-2 7 9-4 4-9-9 2-2M19 4l-3 8 6 3-5 5 4 8M16 12l-6 1M22 15l4-3",
    },
  ];
}
