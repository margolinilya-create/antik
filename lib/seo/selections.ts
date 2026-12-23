export interface Selection {
  slug: string;
  title: string;
  intro: string;
  members: string[];
}

// Редактор задаёт состав и порядок. Цена и наличие всегда из каталога.
export const selections: Selection[] = [
  {
    slug: "vazy-lalique",
    title: "Вазы Lalique",
    intro: "Сравните силуэт горлышка и рисунок на плечиках вазы. Для ниши важна ширина в самой выпуклой точке. Перед покупкой можно запросить замер и крупный снимок края на просвет.",
    members: ["ispahan-lalique","lalique-martinets","domr-my-lalique","biches-lalique","bucolique-lalique"],
  },
  {
    slug: "vazy-daum",
    title: "Вазы Daum и Daum Nancy",
    intro: "Для одного стебля рассмотрите узкую вазу, для самостоятельной композиции — модели с объёмными цветами. На фотографии сбоку видно, как далеко лепестки выступают за край сосуда.",
    members: ["camelia-daum","tulipe-daum","p-kpm","nature-daum-nancy","figues-daum"],
  },
  {
    slug: "farforovye-vazy",
    title: "Коллекционные фарфоровые вазы",
    intro: "У вазы с крышкой уточните полную высоту и оставьте сверху место, чтобы снять крышку. У расписных ваз посмотрите оборотную сторону, особенно если предмет будет стоять в открытой витрине.",
    members: ["farforovaya-vaza-rosenthal","vaza-s-zhukami-olenyami-rosenthal","paradnaya-vaza-zavod-popova","polyot-fenkisa-franz-collection"],
  },
  {
    slug: "ptitsy-iz-farfora",
    title: "Фарфоровые статуэтки птиц",
    intro: "При выборе птицы для полки сравните размах крыльев и длину хвоста с глубиной витрины. Попросите показать кончики перьев и клюв крупным планом, а у парной композиции уточните размеры каждой фигуры.",
    members: ["tryasoguzki-meissen","tukan-meissen","ushastaya-sova-nymphenburg","tsaplya-rosenthal","orli-hutschenreuther","yastreb-perepelyatnik-bing-gr-ndahl","popugai-ara-hutschenreuther","imperatorskii-pingvin-s-pingvinyonkom-hutschenreuther","tukan-kpm-berlin"],
  },
  {
    slug: "bolshie-koshki",
    title: "Львы, тигры и леопарды из фарфора",
    intro: "У лежащего льва и крадущегося леопарда основную роль в композиции играет длинная горизонталь. Сравните длину основания с расстоянием между крайними точками фигуры, включая хвост.",
    members: ["shagayushchii-tigr-kpm","lev-bing-gr-ndahl","lev-i-lvitsa-rosenthal","lev-blue-style-hutschenreuther","kradushchiisya-leopard-hutschenreuther"],
  },
  {
    slug: "skulptura-daum-lalique",
    title: "Хрустальная скульптура Daum и Lalique",
    intro: "Посмотрите, как меняется контур фигуры на светлом и тёмном фоне. Если выбираете скульптуру для полки с подсветкой, попросите дополнительный кадр при боковом свете.",
    members: ["golova-loshadi-daum-france","darling-daum","double-fish-lalique","ara-lalique"],
  },
  {
    slug: "farfor-danii",
    title: "Датские фарфоровые статуэтки",
    intro: "Сравните анималистику Royal Copenhagen и Bing & Grøndahl. Если подбираете дополнение к коллекции, укажите номер модели и желаемую высоту. Для сверки запросите снимок марки и цифр на основании.",
    members: ["lev-bing-gr-ndahl","yastreb-perepelyatnik-bing-gr-ndahl","bik-royal-copenhagen"],
  },
  {
    slug: "animalistika-hutschenreuther",
    title: "Фарфоровые животные Hutschenreuther",
    intro: "Обратите внимание на то, как скульптор передал движение. Для орлов особенно важен вид спереди, для крадущегося леопарда — профиль. Перед выбором сравните также форму опоры и площадь основания.",
    members: ["kradushchiisya-leopard-hutschenreuther","orli-hutschenreuther","popugai-ara-hutschenreuther","lev-blue-style-hutschenreuther","imperatorskii-pingvin-s-pingvinyonkom-hutschenreuther"],
  },
  {
    slug: "chashi-i-blyuda-lalique",
    title: "Чаши и декоративные блюда Lalique",
    intro: "Вид сверху помогает сравнить ритм рельефа по краю, а боковой ракурс показывает глубину чаши. Для размещения на столе уточните два размера — полный диаметр и ширину опорной части.",
    members: ["marguerites-lalique","champs-lys-es-lalique","c-te-d-or-lalique"],
  },
  {
    slug: "animalistika-rosenthal",
    title: "Анималистическая скульптура Rosenthal",
    intro: "У цапли, оленя и пары львов разные пропорции. Сравните высоту фигур и длину подставок. Для проверки модели полезны два отдельных кадра — подпись на основании и фабричное клеймо снизу.",
    members: ["tsaplya-rosenthal","revushchii-olen-rosenthal","lev-i-lvitsa-rosenthal"],
  },
];

export const selectionPath = (s: Selection) => "/podborki/" + s.slug;
export const enoughItems = (count: number) => count >= 2;

export function selectItems<T extends { slug: string }>(s: Selection, available: T[]): T[] {
  const bySlug = new Map(available.map((item) => [item.slug, item]));
  return s.members.flatMap((slug) => bySlug.get(slug) ?? []);
}

export function visibleSelections(available: { slug: string }[]) {
  return selections.filter((s) => enoughItems(selectItems(s, available).length));
}
