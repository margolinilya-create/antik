/** Названия для товарной галереи. Цену и наличие берём из текущей карточки. */
export const directSelection: Readonly<Record<string, {
  name: string;
  vendor: string;
  material?: string;
}>> = {
  "ispahan-lalique": {
    name: "Хрустальная ваза Lalique «Ispahan»",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "lalique-martinets": {
    name: "Хрустальная ваза Lalique «Martinets»",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "domr-my-lalique": {
    name: "Ваза Lalique «Domrémy» из стекла",
    vendor: "Lalique",
    material: "Стекло",
  },
  "spyashchii-belii-medved-meissen": {
    name: "Статуэтка Meissen «Спящий белый медведь»",
    vendor: "Meissen",
    material: "Фарфор",
  },
  "tryasoguzki-meissen": {
    name: "Пара фарфоровых статуэток Meissen «Трясогузки»",
    vendor: "Meissen",
    material: "Фарфор",
  },
  "tukan-meissen": {
    name: "Фарфоровая статуэтка Meissen «Тукан»",
    vendor: "Meissen",
    material: "Фарфор",
  },
  "camelia-daum": {
    name: "Хрустальная ваза Daum «Camelia»",
    vendor: "Daum",
    material: "Хрусталь",
  },
  "tulipe-daum": {
    name: "Белая хрустальная ваза Daum «Tulipe»",
    vendor: "Daum",
    material: "Хрусталь",
  },
  "p-kpm": {
    name: "Ваза Daum «Flower» из художественного стекла",
    vendor: "Daum",
    material: "Стекло",
  },
  "farforovaya-vaza-rosenthal": {
    name: "Фарфоровая ваза Rosenthal с крышкой, кобальт",
    vendor: "Rosenthal",
    material: "Фарфор",
  },
  "vaza-s-zhukami-olenyami-rosenthal": {
    name: "Фарфоровая ваза Rosenthal с жуками-оленями",
    vendor: "Rosenthal",
    material: "Фарфор",
  },
  "biches-lalique": {
    name: "Бирюзовая ваза Lalique «Biches» из хрусталя",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "bucolique-lalique": {
    name: "Ваза Lalique «Bucolique» из зелёного хрусталя",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "nature-daum-nancy": {
    name: "Ваза-солифлор Daum Nancy «Nature»",
    vendor: "Daum",
    material: "Хрусталь, стекло",
  },
  "figues-daum-nancy": {
    name: "Хрустальная ваза Daum Nancy «Figues»",
    vendor: "Daum",
    material: "Хрусталь",
  },
  "paradnaya-vaza-zavod-popova": {
    name: "Парадная фарфоровая ваза завода Попова, XIX век",
    vendor: "Завод Попова",
    material: "Фарфор",
  },
  "para-dekorativnikh-vaz-jollet-cie": {
    name: "Пара мраморных ваз Jollet & Cie с золочёной бронзой",
    vendor: "Jollet & Cie",
    material: "Мрамор, золочёная бронза",
  },
  "champs-lys-es-lalique": {
    name: "Хрустальная чаша Lalique «Champs-Élysées»",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "c-te-d-or-lalique": {
    name: "Декоративное блюдо Lalique «Côte d'Or»",
    vendor: "Lalique",
    material: "Стекло",
  },
  "double-fish-lalique": {
    name: "Хрустальная скульптура Lalique «Double Fish»",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "ara-lalique": {
    name: "Хрустальная скульптура Lalique «Ara»",
    vendor: "Lalique",
    material: "Хрусталь",
  },
  "golova-loshadi-daum-france": {
    name: "Хрустальная скульптура Daum France «Голова лошади»",
    vendor: "Daum",
    material: "Хрусталь",
  },
  "ushastaya-sova-nymphenburg": {
    name: "Фарфоровая статуэтка Nymphenburg «Ушастая сова»",
    vendor: "Nymphenburg",
    material: "Фарфор",
  },
  "shagayushchii-tigr-kpm": {
    name: "Фарфоровая скульптура KPM Berlin «Шагающий тигр»",
    vendor: "KPM Berlin",
    material: "Фарфор",
  },
  "tsaplya-rosenthal": {
    name: "Фарфоровая статуэтка Rosenthal «Цапля»",
    vendor: "Rosenthal",
    material: "Фарфор",
  },
  "orli-hutschenreuther": {
    name: "Фарфоровая композиция Hutschenreuther «Орлы»",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "lev-bing-gr-ndahl": {
    name: "Статуэтка Bing & Grøndahl «Лев», модель 2052",
    vendor: "Bing & Grøndahl",
    material: "Фарфор",
  },
  "yastreb-perepelyatnik-bing-gr-ndahl": {
    name: "Статуэтка Bing & Grøndahl «Ястреб-перепелятник»",
    vendor: "Bing & Grøndahl",
    material: "Фарфор",
  },
  "revushchii-olen-rosenthal": {
    name: "Статуэтка Rosenthal «Ревущий олень», модель 1555",
    vendor: "Rosenthal",
    material: "Фарфор",
  },
  "bik-royal-copenhagen": {
    name: "Статуэтка Royal Copenhagen «Бык», модель 1195",
    vendor: "Royal Copenhagen",
    material: "Фарфор",
  },
  "popugai-ara-hutschenreuther": {
    name: "Фарфоровая статуэтка Hutschenreuther «Попугай ара»",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "lev-i-lvitsa-rosenthal": {
    name: "Скульптура Rosenthal «Лев и львица», модель 1293",
    vendor: "Rosenthal",
    material: "Фарфор",
  },
  "a-polterer-hutschenreuther": {
    name: "Фарфоровая статуэтка Hutschenreuther «A. Polterer»",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "lev-blue-style-hutschenreuther": {
    name: "Скульптура Hutschenreuther «Лев. Blue Style»",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "imperatorskii-pingvin-s-pingvinyonkom-hutschenreuther": {
    name: "Статуэтка Hutschenreuther с пингвином и пингвинёнком",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "tukan-kpm-berlin": {
    name: "Фарфоровая статуэтка KPM Berlin «Тукан»",
    vendor: "KPM Berlin",
    material: "Фарфор",
  },
  "shakhmati-volkstedt": {
    name: "Фарфоровые шахматы Volkstedt",
    vendor: "Volkstedt",
    material: "Фарфор",
  },
  "parnie-bronzovie-skulpturi-gertsog-de-giz-i-gertsog-de-buion": {
    name: "Скульптуры Блавье «Герцог де Гиз и герцог де Буйон»",
    vendor: "Émile-Victor Blavier",
    material: "Золочёная бронза",
  },
  "polyot-fenkisa-franz-collection": {
    name: "Фарфоровая ваза Franz Collection с фениксом",
    vendor: "Franz Collection",
    material: "Фарфор",
  },
  "serebryanii-podstakannik": {
    name: "Подстаканник Карла Фендта из серебра 84-й пробы",
    vendor: "Карл Фендт",
    material: "Серебро",
  },
  "serebryanii-chainii-nabor-aleksandr-kordes": {
    name: "Серебряный чайный набор Александра Кордеса, 1856 год",
    vendor: "Александр Кордес",
    material: "Серебро",
  },
  "para-nastolnikh-lamp-pi-de-ma-s-maison-charles": {
    name: "Пара настольных ламп Maison Charles «Épi de Maïs»",
    vendor: "Maison Charles",
    material: "Золочёная бронза, латунь, стекло",
  },
  "kradushchiisya-leopard-hutschenreuther": {
    name: "Скульптура Hutschenreuther «Крадущийся леопард»",
    vendor: "Hutschenreuther",
    material: "Фарфор",
  },
  "darling-daum": {
    name: "Хрустальная скульптура Daum «Darling»",
    vendor: "Daum",
    material: "Хрусталь",
  },
  "stolovii-serviz-la-maison-de-louis-cartier": {
    name: "Столовый и кофейный сервиз «La Maison de Louis Cartier»",
    vendor: "Cartier",
    material: "Лиможский фарфор",
  },
};
