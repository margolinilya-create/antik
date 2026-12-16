# Справочник марок фарфора мира — глобальный план

> Исходное проектное решение. Реализацию сверяй с [правилами контента](../../supabase/content/README.md), миграциями и [текущей сводкой](../WORKSTATE.md).

## Context

Анализ art-picture.ru показал: органический трафик таких сайтов дают справочники (клейма,
фабрики, словарь), а не товары. Их слабость — машинные переводы чужого текста и чужие фото.

Задача пользователя: **все марки фарфора, все мировые бренды**; информация должна быть
**точной и правильной — такой, чтобы владелец сам мог ею пользоваться** как рабочим
инструментом атрибуции; и **уникализированной для SEO**.

Главная SEO-возможность: качественные справочники марок мира (Röntgen, Godden, Kovel's,
porcelainmarksandmore и т. п.) существуют почти только на английском/немецком. **Полного,
структурированного русскоязычного справочника с хронологией, датирующими признаками и
переводом надписей нет** — это и есть уникальность, а не переписывание чужого.

Решения пользователя: отдельная сущность «марки»; картинки — свои фото с предметов + Wikimedia
Commons с атрибуцией; черновики готовит Claude по открытым источникам с перепроверкой, владелец
проверяет и публикует, дальше дополняет через админку.

### Цели
- Справочник фабрик и марок фарфора мира на русском: хаб-определитель, хабы стран, страницы
  фабрик, страницы марок, датирующие признаки, словарь.
- Точность как требование №1: каждый факт с источником, перекрёстная проверка, явный уровень
  достоверности, расхождения источников показываются, а не прячутся.
- Рабочий инструмент для владельца: определитель по надписи (кириллица/латиница), цвету,
  мотиву, стране, периоду; приватные заметки к марке.

### Не цели (сейчас)
- Клейма серебра и самоваров (поле `domain` оставляет дверь открытой).
- Английская/другие языковые версии, аукционный архив, IndexNow.

### Анти-цели (провал даже если «работает»)
- Тексты/фото, скопированные с других сайтов; переводы чужих статей.
- Выдуманные или неподтверждённые даты/факты/источники в публикации.
- Тысячи «тонких» страниц-заглушек; индексируемые URL фильтров; Offer-разметка без продажи.
- Справочные фабрики без товаров, всплывающие как пустые коммерческие страницы `/maker/*`.

### Честное ограничение
«Вся информация» мира — это тысячи марок (только Лимож и Германия — сотни производителей).
Идём волнами по спросу; полнота растёт, точность не жертвуется. Платные книги я прочитать не
могу — их цитируем только если факт подтверждён доступным фрагментом или музеем.

## Информационная архитектура

```
/marki                              хаб + определитель (надпись, цвет, мотив, страна, период, тип)
/marki/strana/[country]             «Клейма немецкого фарфора» и т. п. — хабы стран
/marki/[maker]                      фабрика: история, владельцы, таймлайн марок, карточки, предметы
/marki/[maker]/[mark]               страница марки
/marki/priznaki, /marki/priznaki/[slug]
                                    датирующие признаки: «Made in», «Bavaria», «West Germany»,
                                    «US-Zone», «Occupied Japan», «Nippon», «Handgemalt», «Echt Kobalt»…
/slovar, /slovar/[term]             словарь терминов
/maker/[slug]                       (есть) коммерческая страница бренда — только если есть товары
```
- Две страницы на фабрику — разный интент: `/marki/meissen` (как определить/датировать) и
  `/maker/meissen` (купить). Взаимные ссылки, разные title/H1.
- `/maker/[slug]` для фабрик, у которых нет товаров (`show_in_store = false`) → 308 на
  `/marki/[slug]`; `/brands` и `getBrandSlugs` фильтруют по `show_in_store`
  (e2e ожидает 20 брендов — не ломаем).
- URL фильтров `/marki?…` → `noindex,follow` + canonical на `/marki`.

## Модель данных — миграция `supabase/migrations/0014_reference_marks.sql`

Фабрики = существующие `makers`. Добавить в `makers`:
`kind` enum (`factory | decorator | retailer | reign`) — для декораторов (Hausmaler),
торговых домов и китайских марок правления; `name_original` (оригинальное написание),
`country_code` (ISO), `city`, `active_from int`, `active_to int`, `reference_body_ru`
(история, `## ` разделы), `show_in_store boolean default true`, `reference_status`.
Связи владельцев/преемников — `maker_relations(from_id, to_id, relation, year, note)`
(Гарднер → Кузнецов 1891, Kister → Scheibe-Alsbach и т. п.).

Новые таблицы (RLS по образцу `journal_posts` в `0006_cro_content.sql`: публичное чтение только
`published`, админ — всё через `is_admin()` из `0001_init.sql`; триггер `set_updated_at()`):

- `reference_status` enum: `draft | review | published`.
- `confidence` enum: `high` (≥2 независимых источника согласны) | `medium` (1 надёжный
  источник: музей/признанный справочник) | `low` (источники расходятся или вторичны).
- **`marks`**: `id`, `maker_id` (FK), `slug` (unique с `maker_id`), `domain default 'farfor'`,
  `name_ru`, `inscription_text` (дословно, оригинал), `inscription_translation_ru`,
  `inscription_translit`, `mark_type` enum (`overglaze_print | underglaze | stamp | impressed
  | incised | handwritten | decal`), `colors text[]`, `motifs text[]`, `year_from`, `year_to`,
  `period_text`, `confidence`, `placement_ru`, `description_ru`, `dating_ru`, `fakes_ru`,
  `confusions_ru`, `notes_ru`, `seo_title`,
  `seo_description`, `status`, `verified_at`, `verified_by`, `sort_order`, timestamps.
  Индексы: `maker_id`, `status`, GIN `colors`/`motifs`, trgm по `inscription_text` и
  `inscription_translit`.
- **`mark_private_notes`** (`mark_id`, `note`, автор, даты) — отдельная таблица только для
  админа (RLS `is_admin()`), т. к. публичная политика на `marks` открыла бы любую колонку.
- **`dating_clues`**: `slug`, `phrase` («Made in Germany»), `year_from`, `year_to`,
  `explanation_ru`, `confidence`, `status`; связь `mark_dating_clues`.
- **`mark_images`**: `mark_id`, `source` (`commons | own_upload`), `storage_path`, `alt_ru`,
  `author`, `license`, `license_url`, `source_page_url`, `width`, `height`, `sort_order`.
  Commons-файлы — к себе в Storage (бакет `reference-images`), только PD / CC0 / CC BY / CC BY-SA.
- **`item_marks`** (`item_id`, `mark_id`) + `item_images.shows_mark boolean` — свои фото клейм
  с предметов автоматически появляются на странице марки.
- **`reference_sources`**: `title`, `author`, `year`, `publisher`, `url`, `kind`
  (`museum | book | article | archive | web`), `reliability` (`primary | authoritative |
  secondary`). Связки `mark_sources(mark_id, source_id, locator, supports)` —
  `supports` = какие поля подтверждает (годы, описание…); `maker_sources`, `clue_sources`,
  `glossary_sources`.
- **`glossary_terms`**: `slug`, `term_ru`, `term_original`, `short_def_ru`, `body_ru`,
  `material_id`/`technique_id` (nullable FK), `status`, SEO.

Контент — версионируемыми файлами `supabase/content/marks/<country>/<maker>.sql`
(`insert … on conflict do nothing`, статус `review`), чтобы не перетирать правки владельца.

## Конвейер точности (как добываем «точную и правильную» информацию)

На каждую фабрику — два независимых прохода (субагенты):
1. **Сбор**: факты в структурированный JSON (поля таблиц) — каждое поле с URL источника и
   цитатой-основанием. Приоритет источников: музейные коллекции с описанием марок (Met, V&A,
   British Museum, Rijksmuseum, Эрмитаж, ГИМ, Кусково, Музей Meissen/KPM/Herend и др.
   официальные сайты фабрик) → энциклопедии/научные статьи → специализированные справочники в
   открытом доступе → Wikipedia только как навигация, не как единственный источник.
2. **Проверка**: второй агент без доступа к выводам первого перепроверяет годы и атрибуцию
   по другим источникам; совпало ≥2 → `high`, иначе `medium/low` с текстом расхождения.
3. **Сборка**: валидатор (zod-схема в `lib/reference/schema.ts`, unit-тесты) — годы в пределах
   жизни фабрики, у каждого поля есть источник, `year_from ≤ year_to`, slug уникален.
4. **Текст** пишется своими словами по проверенным фактам: описание → как датировать →
   с чем путают → подделки.
5. **Изображения**: поиск на Commons → лицензия → загрузка → атрибуция.
6. SQL со статусом `review` → владелец проверяет в админке (видит источники и confidence) →
   публикует.

## Волны по фабрикам (приоритет — спрос в РФ и антикварный рынок)

- **Волна 1 — пилот**: Кузнецов, Гарднер, ИФЗ/ЛФЗ, Meissen, KPM — 5 фабрик, отладка конвейера.
- **Волна 2 — Россия/СССР**: Попов, Корнилов, Батенин, Сафронов, Юсуповская, Миклашевский,
  Дулёво, Вербилки, Конаково, Полонное, Барановка, Городница, Коростень, Рижский ФФЗ, Песочное.
- **Волна 3 — Германия/Австрия/Чехия**: Rosenthal, Hutschenreuther, Nymphenburg, Fürstenberg,
  Frankenthal, Ludwigsburg, Höchst, Volkstedt, Sitzendorf, Schierholz, Scheibe-Alsbach,
  Unterweissbach, Villeroy & Boch, Allach; Royal Vienna, Augarten; Thun, Haas & Czjzek, Epiag.
- **Волна 4 — Франция/Британия/Скандинавия/прочая Европа**: Sèvres, Limoges (Haviland,
  Bernardaud, ключевые дома), Royal Worcester, Royal Crown Derby, Minton, Coalport, Spode,
  Royal Doulton, Wedgwood (фарфор), Royal Copenhagen, Bing & Grøndahl, Herend, Zsolnay,
  Capodimonte, Ginori, Ćmielów, Lladró.
- **Волна 5 — Азия**: Noritake/Nippon, Arita/Imari, Kutani; китайские марки правления
  (`makers.kind = 'reign'`).
- Датирующие признаки (`dating_clues`) — параллельно с волной 1, ~30 признаков: высокий
  поисковый спрос и прямая польза для атрибуции.

## Код

**Запросы** — `lib/queries/marks.ts` по образцу `lib/queries/makers.ts` (`createStaticClient()`,
деградация через `isSupabaseConfigured`): `listReferenceFactories(country?)`,
`getFactoryReference(slug)`, `getMark(makerSlug, markSlug)`, `searchMarks(filters)` (RPC по
образцу `search_items` в `0002_search.sql`: trgm по надписи/транслиту + фильтры),
`getMarkSlugs`, `listItemsWithMark`, `listConfusableMarks`, `listDatingClues`.

**SEO-утилиты** — `lib/seo/reference.ts` (чистые функции, unit-тесты):
`isMarkIndexable` (published + описание ≥ порога + ≥1 источник), `markTitle`
(«Клеймо Meissen 1924–1934: мечи с точкой — как датировать»), `markDescription`,
`factoryTitle`, `countryTitle`. В `lib/seo/jsonld.ts`: `buildMarkJsonLd` (Article с `about`
→ Organization фабрики, `citation`, `dateModified`), `buildImageObjectJsonLd` (creator,
license, acquireLicensePage), `buildDefinedTermJsonLd`. Переиспользовать
`buildBreadcrumbJsonLd` (через `components/seo/Breadcrumbs.tsx`), `buildItemListJsonLd`,
`buildFaqJsonLd`, `buildBrandJsonLd`, `JsonLd`.

**Страницы** (`app/(storefront)/marki/…`; `revalidate = 3600`, `dynamicParams = true`,
`generateStaticParams` — как в `maker/[slug]/page.tsx`):
- `marki/page.tsx` — интро «как определить фарфор по марке», определитель (server component
  на `searchParams`), страны.
- `marki/strana/[country]/page.tsx` — фабрики страны по регионам/эпохам, общие признаки.
- `marki/[maker]/page.tsx` — оригинальное имя, город, годы, история (`RichText`), владельцы и
  преемники, **таймлайн марок** (CSS-полосы), карточки марок, предметы фабрики (если есть),
  FAQ из данных, источники.
- `marki/[maker]/[mark]/page.tsx` — таблица фактов (годы, тип, цвет, надпись + перевод +
  транслит, где ставилась, **достоверность**), изображения с атрибуцией (`object-contain`,
  `bg-surface` — правило AGENTS.md), как выглядит / как датировать / с чем путают / подделки,
  предыдущая/следующая марка, связанные датирующие признаки, предметы с маркой (в наличии и
  проданные, цены как на `/prodano`), источники, дата проверки; `noindex`, если
  `!isMarkIndexable`.
- `marki/priznaki/…`, `slovar/…` — списки и страницы.
- `components/reference/*`: `MarkCard`, `MarkTimeline`, `MarkFacts`, `ConfidenceBadge`,
  `SourcesList`, `ImageAttribution`, `MarkFinder`. Сетку предметов вынести в
  `components/catalog/ItemGrid.tsx`.
- `components/content/RichText.tsx` — внутренние ссылки `[текст](/путь)` (только
  относительные пути).

**Перелинковка**: карточка предмета (`item/[slug]/page.tsx`) — блок «Клеймо» → страница марки,
эра → `/era/[slug]` (сейчас `/catalog?era=`), материалы/техники → `/slovar/*`; расширить
`getItemBySlug` марками. `maker/[slug]/page.tsx` — блок «Марки фабрики». Навигация — пункт
«Справочник марок».

**Sitemap / ревалидация**: `app/sitemap.ts` — новые разделы, только индексируемые записи,
`lastModified = updated_at`, изображения; при >5–10 тыс. URL перейти на `generateSitemaps`
(сверить с докой Next 16). `app/api/revalidate/route.ts` и админ-экшены — пути `/marki/*`.

**Админка** (`app/(admin)/admin/…`, по образцу items/collections + `actions.ts`):
`admin/marks` (список, фильтры по стране/фабрике/статусу/достоверности, очередь «на
проверке», форма с источниками и изображениями, приватные заметки, «Проверено и
опубликовать»), `admin/sources`, `admin/clues`, `admin/glossary`; поля фабрики (справочные +
недостающие бренд-поля `bio_ru`, `founded`, `country`, `show_in_store`); у предмета —
выбор марок и флажок «фото клейма».

## Этапы

0. **Подготовка**: `pnpm install`; доки Next 16 в `node_modules/next/dist/docs/` (sitemap,
   generateSitemaps, metadata, dynamic routes, redirects); Supabase MCP (чтение) — живые
   `makers`, чтобы согласовать slug'и.
1. **Данные**: миграция `0014`, типы, zod-схема контента, `lib/queries/marks.ts`,
   `lib/seo/reference.ts` + unit-тесты.
2. **Витрина**: маршруты `/marki/*`, компоненты, JSON-LD, sitemap, ревалидация,
   перелинковка, редирект `/maker/*` для справочных фабрик.
3. **Админка**: марки, источники, признаки, словарь, фото, связь предмет↔марка.
4. **Контент**: волна 1 (пилот, 5 фабрик) + датирующие признаки → проверка владельцем →
   публикация → контроль индексации (Яндекс.Вебмастер, Search Console) → волны 2–5.
5. **Словарь** (~50–80 терминов) и ссылки из материалов/техник.
6. **Измерение**: запросы/показы по `/marki/*`, приоритизация волн по спросу.

## Verification

- `pnpm lint`, `pnpm build`, `pnpm test` — unit: `isMarkIndexable`, title/description,
  JSON-LD билдеры, zod-валидатор контента (годы, источники, slug).
- e2e (`tests/e2e/`): `/marki`, страна, фабрика, марка → 200, H1, canonical, BreadcrumbList;
  `/marki?color=blue` → `noindex`; марка в статусе `review` отсутствует в `sitemap.xml` и
  отдаёт 404 анониму; `/maker/<справочная>` → редирект; `/brands` по-прежнему 20 брендов;
  axe по новым страницам.
- Supabase `get_advisors` после миграции; RLS: аноним не видит `draft/review` и
  `private_notes`.
- Rich Results Test / validator.schema.org / Яндекс «Проверка микроразметки».
- Контент: выборочная ручная сверка 10% марок пилота с первоисточниками до публикации.
- Playwright-скриншоты: фото марок целиком, таймлайн, мобильная вёрстка.

## Уточнения при планировании реализации (2026-12-07)

- Работа разбита на 4 плана: (1) данные + витрина, (2) админка, (3) конвейер контента +
  пилот + датирующие признаки, (4) словарь. Каждый даёт рабочий проверяемый результат.
- Изображения справочника храним в существующем бакете `item-images` с префиксом
  `marks/<mark_id>/…` (формат `/media`, как у `items/` и `journal/`) — вместо отдельного бакета.
- Таблица `glossary_terms` и `glossary_sources` создаются миграцией плана 4, не `0014`.
- Словари цветов/мотивов/типов — фиксированные слаги в `lib/reference/vocab.ts`; в БД —
  `text[]`, проверка значений — zod при сборке контента.
