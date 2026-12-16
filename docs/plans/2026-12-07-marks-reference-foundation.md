# Справочник марок фарфора — План 1: данные + витрина (ред. 2)

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Редакция 2 (2026-12-07).** Ред. 1 писалась по ветке, отстававшей от `origin/main` на 165 коммитов. После слияния с `main` (RELIQUA 0.16.6) план приведён к текущим конвенциям (CLAUDE.md §2, §5, §6, §8, §10, §12): миграция `0030`, pgTAP на локальном стеке, `lib/queries/result.ts`, `pageMeta()`, `publicImageUrl`, готовые ссылки в `RichText` (задача про ссылки снята), «галерея» вместо «магазина», цены не выводим, шапку не трогаем.

**Goal:** Схема БД справочника марок и публичные SEO-страницы `/marki/*` (хаб-определитель, страны, фабрики, марки, датирующие надписи), встроенные в sitemap, ревалидацию и перелинковку витрины.

**Architecture:** Фабрики — существующая таблица `makers` (новые справочные колонки); марки, источники, изображения, датирующие надписи — новые таблицы с RLS «публично только `published`». Чтение — `lib/queries/marks.ts` по конвенции `lib/queries/result.ts` (без env — пусто; нет строки — `null`; сбой — `QueryError`) и RPC `search_marks(jsonb)` по образцу `search_items`. SEO-логика — чистые функции `lib/reference/*`, `lib/seo/reference.ts` под vitest. Страницы — Server Components с ISR, метаданные через `pageMeta()`.

**Tech Stack:** Next.js 16.4 App Router (доки — `node_modules/next/dist/docs/`), React 19, Supabase Postgres + pgTAP (локальный стек в Docker), Tailwind 4, zod 4, vitest, Playwright.

**Spec:** `docs/specs/2026-12-07-porcelain-marks-reference-design.md`

**Порядок выполнения:** 0 → 11 по номерам.

**Следующие планы (не здесь):** 2 — админка (с политикой Storage для путей `reference/…`); 3 — конвейер контента, пилот (Кузнецов, Гарднер, ИФЗ/ЛФЗ, Meissen, KPM) и датирующие надписи; 4 — словарь `/slovar`.

## Global Constraints

- Фото предметов и марок **никогда не обрезаем**: `object-contain` на `bg-surface` (CLAUDE.md §2.3).
- Слово «магазин» не используем — «галерея» (§2.6). Цены не выводим, Offer-разметки нет (§8).
- Никаких выдуманных фактов (§2.4): страницы показывают только данные из БД; без данных — пустые состояния.
- Публично видны только `status = 'published'` (марки, надписи) у фабрик с `reference_status = 'published'`.
- URL с фильтрами определителя (`/marki?…`) — `noindex, follow` и без canonical (как фасеты каталога, §8).
- Заголовки страниц — без бренда: « — RELIQUA» дописывает шаблон layout (`pageMeta`).
- `/maker/[slug]` при `show_in_store = false` → 308 на `/marki/[slug]`; `/brands` показывает прежние бренды.
- Шапку не трогаем (решение владельца, §8); ссылка на справочник — в подвале.
- slug — правило проекта `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 100 (CHECK в БД, `lib/validation/slug.ts`).
- Боевая БД: миграция — через MCP `apply_migration`, только после явного «да» владельца и **до** мержа кода в `main` (§14). Никогда `supabase db push`.
- В конце — запись в «Историю версий» CLAUDE.md, правка §4–§6 и §8, версия в `package.json`.
- В коммитах — без идентификаторов модели; трейлеры из системных инструкций.

## Review Focus

1. Открытые годы: `year_to = null` / `year_from = null` → «с 1949» / «до 1891» / «годы не установлены»; никогда `null`/`NaN` и сломанная полоса таймлайна. Тесты — Task 3.
2. Утечка неопубликованного: марка в `review` не попадает в sitemap, соседей, «с чем путают», блок «Клеймо» предмета и даёт 404 анониму. Тесты — Task 1 (pgTAP RLS), Task 6 (фильтры запросов), Task 11 (e2e).
3. Чужой slug: `/marki/kuznetsov/<slug марки Meissen>` → 404. Гарантия — фильтр по `makers.slug` в `getMark` (Task 6).
4. Ввод определителя: кириллица/латиница, пустая строка, 500 символов, мусор в `color`/`country`/`year` — не падать, мусор игнорировать. Тесты — Task 5, Task 1 (длинный `q`).
5. Без env (`pnpm build` без Supabase) все `/marki/*` рендерят пустые состояния и sitemap собирается; сбой БД — `QueryError`, а не пустая страница. Проверка — Task 11.

---

## File Structure

```
supabase/migrations/0030_reference_marks.sql      схема, RLS, CHECK slug, индексы, RPC search_marks
supabase/tests/database/reference_marks.test.sql  pgTAP: RLS, приватные заметки, search_marks, CHECK
lib/reference/vocab.ts        цвета, мотивы, типы марок, уровни достоверности
lib/reference/countries.ts    страны: code ↔ slug, name_ru, adjective_gen
lib/reference/types.ts        TS-типы справочника
lib/reference/years.ts        formatYears, timelineSpan, barPosition, isActiveInYear
lib/reference/filters.ts      parseMarkFilters, hasActiveFilters, filtersToRpc, filtersToQuery
lib/reference/map.ts          mapSources, mapMarkImages, neighbors
lib/seo/reference.ts          isMarkIndexable, markTitle, markDescription, factoryTitle, countryTitle, clueTitle
lib/queries/marks.ts          чтения справочника (server-only)
components/reference/*.tsx    MarkCard, MarkTimeline, MarkFacts, ConfidenceBadge, SourcesList, MarkFigure, MarkFinder
app/(storefront)/marki/page.tsx, strana/[country]/page.tsx, [maker]/page.tsx,
  [maker]/[mark]/page.tsx, priznaki/page.tsx, priznaki/[slug]/page.tsx
tests/unit/reference-*.test.ts, tests/e2e/marki.spec.ts
```
Изменяются: `lib/queries/makers.ts`, `lib/seo/jsonld.ts`, `lib/revalidate/webhook.ts`, `app/sitemap.ts`, `app/(storefront)/maker/[slug]/page.tsx`, `app/(storefront)/item/[slug]/page.tsx`, `components/layout/SiteFooter.tsx`, `CLAUDE.md`, `package.json`.

Сегменты `/marki/strana` и `/marki/priznaki` соседствуют с `[maker]`: slug фабрики не может быть `strana` или `priznaki` (CHECK в миграции).

---

### Task 0: Подготовка

- [x] Ред. 1: `pnpm install`; доки Next 16 (sitemap `images`, `permanentRedirect` = 308, `searchParams` — Promise); baseline зелёный.
- [ ] **Step 1:** После слияния с `main`: `pnpm install`, `pnpm test`, `pnpm lint` → PASS (новый baseline).
- [ ] **Step 2:** Локальный стек: `dockerd > /tmp/dockerd.log 2>&1 &`; `npx supabase start -x studio,mailpit,edge-runtime,logflare,vector,supavisor,realtime,postgres-meta`; `npx supabase test db` → PASS. Если Docker недоступен — ruling в журнал; SQL проверяется на сборке и в Task 11 перед применением.
- [ ] **Step 3: Commit** перенос документов и ред. 2: `docs: план справочника марок — ред. 2 под RELIQUA 0.16.6`.

---

### Task 1: Миграция `0030_reference_marks.sql` + pgTAP

**Files:** Create `supabase/migrations/0030_reference_marks.sql`, `supabase/tests/database/reference_marks.test.sql`

**Interfaces — Produces:**
- enums: `reference_status (draft, review, published)`, `confidence_level (high, medium, low)`, `maker_kind (factory, decorator, retailer, reign)`, `mark_type (overglaze_print, underglaze, stamp, impressed, incised, handwritten, decal)`, `source_kind (museum, book, article, archive, web)`, `source_reliability (primary, authoritative, secondary)`, `mark_image_source (commons, own_upload)`.
- `makers` + `kind maker_kind not null default 'factory'`, `name_original text`, `country_code text` (CHECK `^[A-Z]{2}$`), `city text`, `active_from int`, `active_to int`, `reference_body_ru text`, `show_in_store boolean not null default true`, `reference_status reference_status not null default 'draft'`, `reference_updated_at timestamptz`; CHECK `makers_reference_slug_reserved`: `slug not in ('strana','priznaki')`.
- `maker_relations(id uuid pk, from_maker_id, to_maker_id` — FK `makers` cascade, `relation text` CHECK in `('acquired','renamed','successor','branch','decorated_for')`, `year int, note_ru text)`.
- `marks(id uuid pk, maker_id uuid not null` FK cascade, `slug text not null, domain text not null default 'farfor', name_ru text not null, inscription_text, inscription_translation_ru, inscription_translit, mark_type, colors text[] not null default '{}', motifs text[] not null default '{}', year_from int, year_to int, period_text, is_approximate boolean not null default false, confidence confidence_level not null default 'low', placement_ru, description_ru, dating_ru, fakes_ru, confusions_ru, notes_ru, seo_title, seo_description, status reference_status not null default 'draft', verified_at timestamptz, verified_by uuid, sort_order int not null default 0, created_at, updated_at)`; `unique (maker_id, slug)`; CHECK `marks_slug_check` (правило slug, ≤ 100); CHECK `marks_years_order`.
- `mark_private_notes(id, mark_id` FK cascade, `note text not null, created_by uuid, created_at, updated_at)` — только `is_admin()`.
- `mark_images(id, mark_id` FK cascade, `source mark_image_source not null, storage_path text not null, alt_ru, author, license, license_url, source_page_url, width, height, sort_order)`; файлы — bucket `item-images`, путь `marks/<mark_id>/<файл>` — формат `/media`, как у `items/` и `journal/` (загрузка — план 2).
- `item_marks(item_id, mark_id, pk)`; `item_images.shows_mark boolean not null default false`.
- `reference_sources(id, title not null, author, year, publisher, url` CHECK `^https?://`, `kind source_kind, reliability source_reliability, created_at)`; `mark_sources`, `maker_sources` (`…, source_id, locator text, supports text[] not null default '{}', pk`).
- `dating_clues(id, slug unique` + CHECK slug, `phrase not null, year_from, year_to` + CHECK порядка, `explanation_ru, confidence, status, seo_title, seo_description, sort_order, created_at, updated_at)`; `mark_dating_clues(mark_id, clue_id, pk)`; `clue_sources(clue_id, source_id, locator, supports, pk)`.
- Индексы: `marks(maker_id)`, `marks(status)`, GIN `colors`, GIN `motifs`, GIN trgm `name_ru`, `inscription_text`, `inscription_translit`; `makers(country_code)`; FK связующих таблиц (второй столбец PK), `maker_relations` оба FK, `mark_images(mark_id)`, `mark_private_notes(mark_id)`.
- RLS (образец — `journal_posts`, роли — `is_admin()`): `marks` — public select `status = 'published'` и фабрика `reference_status = 'published'`; `dating_clues` — `status = 'published'`; `mark_images`, `mark_sources`, `mark_dating_clues` — при опубликованной марке (последняя — и надписи); `clue_sources` — при опубликованной надписи; `reference_sources`, `maker_relations`, `maker_sources`, `item_marks` — public select; везде admin all; `mark_private_notes` — только admin. Триггеры `set_updated_at()` на `marks`, `dating_clues`, `mark_private_notes`.
- RPC `search_marks(filters jsonb default '{}') returns jsonb` → `{ "marks": [...], "total": int }`; `stable security definer set search_path = public`; всегда `marks.status = 'published' and makers.reference_status = 'published'`. Ключи: `q` (≤ 100 символов, пусто → нет), `country` (code), `maker` (slug), `color`, `motif`, `type`, `year` (активна в году; обе границы null — не совпадает), `limit` (1…60, по умолчанию 24), `offset` (≥ 0). Строка: `slug, maker_slug, maker_name_ru, country_code, name_ru, inscription_text, year_from, year_to, period_text, colors, mark_type, confidence, image_path` (первое `mark_images`, иначе первое фото с `shows_mark` у предмета `in_stock|reserved|sold` через `item_marks`). `q`: `ilike` (экранированный `%`, `_`, `\`) OR `similarity > 0.3` по `marks.name_ru`, `inscription_text`, `inscription_translit`, `makers.name_ru`, `makers.name_original`; сортировка — по similarity при `q`, иначе `country_code, makers.name_ru, year_from nulls last, sort_order`. `grant execute` anon, authenticated.

- [ ] **Step 1: pgTAP** `reference_marks.test.sql` (стиль соседних тестов): фабрика `zz-test` (`published`), марки `pub-mark` (`published`, `inscription_text 'Meissen'`) и `draft-mark` (`review`); фабрика `zz-draft` (`draft`) с `published`-маркой `hidden-mark`; заметка в `mark_private_notes`. Под `anon`: видна только `pub-mark`; заметок 0; `search_marks('{"maker":"zz-test"}')->>'total' = '1'`; `q` из 500 «я» — без ошибки, total 0; `{"q":"meisen"}` находит `pub-mark`; марка со slug `Bad Slug` — `23514`; фабрика со slug `strana` — `23514`; `year_from 1900, year_to 1800` — `23514`; вставка марки под `anon` — `42501`.
- [ ] **Step 2:** `npx supabase test db` → новый тест FAIL.
- [ ] **Step 3:** Миграция по Interfaces; `npx supabase db reset` (локально).
- [ ] **Step 4:** `npx supabase test db` → PASS (все файлы).
- [ ] **Step 5: Commit** `feat(db): 0030 — справочник марок: схема, RLS, search_marks + pgTAP`. (Применение к боевой БД — Task 11.)

---

### Task 2: Типы и словари

**Files:** Create `lib/reference/vocab.ts`, `countries.ts`, `types.ts`; Test `tests/unit/reference-vocab.test.ts`

**Interfaces — Produces:**
- `vocab.ts`: `MARK_TYPES: Record<MarkType, string>`; `CONFIDENCE: Record<Confidence, { label; hint }>` (`high` «Высокая» — «подтверждено двумя независимыми источниками»; `medium` «Средняя» — «один надёжный источник»; `low` «Низкая» — «источники расходятся или вторичны»); `COLORS` (`blue, cobalt, green, red, black, gold, brown, purple, gray, multicolor` → `{ ru, swatch }`); `MOTIFS` (`crossed_swords, crown, eagle, double_eagle, monogram, scepter, shield, beehive, anchor, star, lion, wreath, cross, hammer_sickle, text_only, bird, flower, castle` → ru); `isColor`, `isMotif`, `isMarkType` через `Object.hasOwn`.
- `countries.ts`: `CountryInfo { code; slug; name_ru; adjective_gen }`; `COUNTRIES`: RU rossiya Россия русского; SU sssr СССР советского; DE germaniya Германия немецкого; AT avstriya Австрия австрийского; CZ chekhiya Чехия чешского; FR frantsiya Франция французского; GB velikobritaniya Великобритания английского; DK daniya Дания датского; HU vengriya Венгрия венгерского; IT italiya Италия итальянского; PL polsha Польша польского; ES ispaniya Испания испанского; NL niderlandy Нидерланды голландского; SE shvetsiya Швеция шведского; JP yaponiya Япония японского; CN kitay Китай китайского; LV latviya Латвия латвийского; UA ukraina Украина украинского; BY belarus Беларусь белорусского. `countryByCode`, `countryBySlug` → `CountryInfo | null`.
- `types.ts`: `MarkType`, `Confidence`, `ReferenceStatus`, `MakerKind`, `Source`, `MarkImage` (`source: 'commons'|'own_upload'|'item'`), `MarkSummary` (`slug, maker_slug, maker_name_ru, country_code, name_ru, inscription_text, year_from, year_to, period_text, colors, mark_type, confidence, image_path`), `ClueSummary` (`slug, phrase, year_from, year_to, confidence`), `MarkDetail` (= MarkSummary + `id, is_approximate, inscription_translation_ru, inscription_translit, motifs, placement_ru, description_ru, dating_ru, fakes_ru, confusions_ru, notes_ru, seo_title, seo_description, status, verified_at, updated_at, images, sources, clues`), `FactorySummary` (`slug, name_ru, name_original, country_code, city, active_from, active_to, mark_count`), `FactoryReference` (без `mark_count` + `id, kind, reference_body_ru, show_in_store, reference_updated_at, marks, relations[{ relation, year, note_ru, direction: 'from'|'to', other: { slug, name_ru } }], sources`), `ClueDetail` (= ClueSummary + `explanation_ru, seo_title, seo_description, updated_at, sources, marks`).

- [ ] **Step 1: Failing test:** `countryBySlug('germaniya')?.code === 'DE'`; `countryByCode('DE')?.adjective_gen === 'немецкого'`; `countryByCode('XX') === null`; slug'и уникальны и проходят `SLUG_PATTERN`; коды уникальны и `^[A-Z]{2}$`; `isColor('blue')` true, `'<script>'` и `'constructor'` false; `isMarkType('stamp')` true, `'foo'` false; `isMotif('crossed_swords')` true.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-vocab.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** `feat(reference): словари, страны и типы справочника`.

---

### Task 3: Годы и таймлайн

**Files:** Create `lib/reference/years.ts`; Test `tests/unit/reference-years.test.ts`

**Interfaces — Produces:** `formatYears(from, to, opts?: { approximate?; periodText? }): string`; `timelineSpan(marks, now?): { min; max } | null`; `barPosition(span, from, to, now?): { leftPct; widthPct; openStart; openEnd }`; `isActiveInYear(from, to, year): boolean`.

- [ ] **Step 1: Failing tests:** `formatYears(1889, 1917)` → `'1889–1917'`; `(1949, null)` → `'с 1949'`; `(null, 1891)` → `'до 1891'`; `(null, null)` → `'годы не установлены'`; `(1890, 1900, {approximate:true})` → `'ок. 1890–1900'`; `(1890, 1900, {periodText:'конец XIX века'})` → `'конец XIX века (1890–1900)'`; `(1900, 1900)` → `'1900'`. `timelineSpan([])` → `null`; `([{year_from:1890,year_to:null}], 2026)` → `{min:1890,max:2026}`; все null → `null`. `barPosition({min:1800,max:2000},1900,1950)` → `{leftPct:50,widthPct:25,openStart:false,openEnd:false}`; `(…, null, 1850)` → `openStart:true, leftPct:0`; `({min:1900,max:1900},1900,1900)` → конечное `widthPct ≥ 1`. `isActiveInYear(1889,1917,1900)` true; `(1949,null,2000)` true; `(null,null,1900)` false; `(1889,1917,1920)` false.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-years.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать (тире U+2013).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** `feat(reference): годы и таймлайн марок`.

---

### Task 4: SEO-функции и JSON-LD

**Files:** Create `lib/seo/reference.ts`; Modify `lib/seo/jsonld.ts`; Test `tests/unit/reference-seo.test.ts`

**Interfaces:**
- Consumes: `formatYears`, `CountryInfo`, типы; `truncateMeta` (`lib/seo/item-meta.ts`), `stripBrand` (`lib/seo/title.ts`), `site.url`, `publicImageUrl`, `JOURNAL_AUTHOR` (как в `buildArticleJsonLd`).
- Produces (`lib/seo/reference.ts`): `MIN_DESCRIPTION_CHARS = 300`; `isMarkIndexable(m)` (published + описание ≥ 300 + ≥ 1 источник); `markTitle(m)` — `stripBrand(seo_title)` или `` `Марка ${maker_name_ru} ${formatYears(...)}: ${name_ru}` ``; `markDescription(m)` — `seo_description` или из фактов, ≤ 160 через `truncateMeta`; `factoryTitle(f)` — `` `Клейма и марки ${name_ru}${name_original ? ` (${name_original})` : ''}` ``; `countryTitle(c)` — `` `Клейма ${c.adjective_gen} фарфора: фабрики и марки` ``; `clueTitle(c)` — `` `«${phrase}» на фарфоре: как датировать` ``.
- Produces (`jsonld.ts`): `buildMarkJsonLd(m)` → `Article` (`headline`, `description`, `inLanguage: 'ru'`, `dateModified`, `url` = `mainEntityOfPage` = `${site.url}/marki/${maker_slug}/${slug}`, `about: Organization { name, url /marki/${maker_slug} }`, `citation`, `image` через `publicImageUrl`, `author` как у статьи, `publisher: { '@id': site.url + '/#gallery' }`), без `offers`; `buildImageObjectJsonLd(img)` → `ImageObject` для `commons` (`contentUrl`, `creator`, `license`, `acquireLicensePage`, `creditText`), иначе `null`; `buildFactoryJsonLd(f)` → `Organization` (`alternateName`, `foundingDate` при `active_from`, `dissolutionDate` только при `active_to`, `address.addressLocality` при `city`, `url` `/marki/${slug}`); `buildLinkListJsonLd(entries: { url; name }[])` → `ItemList` с абсолютными `url`.

- [ ] **Step 1: Failing tests:** `isMarkIndexable` false для `review`, для описания 299 символов, без источников; true для published + 300 + 1 источник. `markTitle({...m, seo_title:'X — RELIQUA'})` → `'X'`; без `seo_title` (Meissen, 1924–1934, «Мечи с точкой») → `'Марка Meissen 1924–1934: Мечи с точкой'`. `markDescription(m).length ≤ 160`. `countryTitle(DE)` → `'Клейма немецкого фарфора: фабрики и марки'`. `buildMarkJsonLd(m)['@type'] === 'Article'`, без `offers`, `about.name` = фабрика; `buildImageObjectJsonLd(own_upload)` → `null`, `commons` — есть `license`, `acquireLicensePage`; `buildFactoryJsonLd({...f, active_to:null})` без `dissolutionDate`; `buildLinkListJsonLd([{url:'/marki/meissen', name:'Meissen'}]).itemListElement[0].url` абсолютный и оканчивается на `/marki/meissen`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-seo.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** → PASS; прежние тесты JSON-LD зелёные.
- [ ] **Step 5: Commit** `feat(seo): заголовки, индексируемость и JSON-LD справочника`.

---

### Task 5: Фильтры определителя

**Files:** Create `lib/reference/filters.ts`; Test `tests/unit/reference-filters.test.ts`

**Interfaces — Produces:** `MarkFilters { q?; country? /*slug*/; maker?; color?; motif?; type?: MarkType; year?: number; page: number }`; `PAGE_SIZE = 24`; `parseMarkFilters(sp: Record<string, string | string[] | undefined>)`; `hasActiveFilters(f)`; `filtersToRpc(f)`; `filtersToQuery(f, patch?)`.

- [ ] **Step 1: Failing tests:** `q: '  мейсен  '` → `'мейсен'`; 500 символов → 100; пустая → `undefined`; `color: ['blue','red']` → `'blue'`; `color:'pink'`, `motif:'x'`, `type:'foo'`, `country:'atlantida'`, `maker:'Bad Slug'` → `undefined`; `year:'18x9'` → `undefined`, `'1890'` → 1890, `'1200'` → `undefined` (вне 1500–2100); `page` по умолчанию 1, `'-3'` и `'abc'` → 1; `hasActiveFilters({page:2})` true, `({page:1})` false; `filtersToRpc({page:3, country:'germaniya'})` → `{country:'DE', limit:24, offset:48}`; `filtersToQuery({page:1},{color:'blue'})` → `'?color=blue'`, `filtersToQuery({page:1})` → `''`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-filters.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать (`maker` — `SLUG_PATTERN`).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** `feat(reference): разбор фильтров определителя`.

---

### Task 6: Маппинг и запросы

**Files:** Create `lib/reference/map.ts`, `lib/queries/marks.ts`; Modify `lib/queries/makers.ts`; Test `tests/unit/reference-map.test.ts`

**Interfaces:**
- Consumes: типы, `isMarkIndexable`, `filtersToRpc`, `createStaticClient`, `isSupabaseConfigured`, `must` / `mustMaybe` / `fetchAllRows` (`lib/queries/result.ts`), строки карточки предмета из `lib/queries/items.ts` (переиспользовать существующий select/маппинг `ItemCard`).
- Produces (`map.ts`): `mapSources(rows)` (primary → authoritative → secondary, затем по `year`); `mapMarkImages(markImages, itemPhotos)` (сначала `item`/`own_upload`, потом `commons`, без дублей `storage_path`); `neighbors(marks, slug)` → `{ prev; next }` (`year_from nulls last`, затем `name_ru`).
- Produces (`lib/queries/marks.ts`, `import "server-only"`; без env — пусто; сбой — `QueryError`, scope `marks.<функция>`; slug — `.maybeSingle()` в `cache()`): `listReferenceFactories(countryCode?)`, `getFactoryReference(makerSlug)`, `getMark(makerSlug, markSlug)` (фильтр по `makers.slug`; изображения — `mark_images` + фото предметов с `shows_mark`), `searchMarks(filters)`, `getFactorySlugs()`, `getMarkParams()`, `getClueSlugs()`, `getReferenceSitemapEntries(): { path; lastModified; images }[]` (страны с фабриками, фабрики с ≥ 1 опубликованной маркой, индексируемые марки, опубликованные надписи), `listConfusableMarks(m, limit = 4)`, `listItemsWithMark(markId, limit = 8)` (`in_stock|reserved|sold`, в наличии первыми), `listMarksForItem(itemId)`, `listDatingClues()`, `getDatingClue(slug)`.
- `makers.ts`: `Maker.show_in_store`; `listBrands` и `getBrandSlugs` — `.eq('show_in_store', true)`.

- [ ] **Step 1: Failing tests:** `mapSources` — primary раньше secondary; `mapMarkImages` — `item` раньше `commons`, дубль убран; `neighbors(list,'b')` — соседи по годам, без `year_from` — последняя, края → `null`, неизвестный slug → оба `null`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-map.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать `map.ts`, `marks.ts`, правку `makers.ts`.
- [ ] **Step 4:** → PASS; `pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** `feat(reference): запросы справочника и маппинг строк`.

---

### Task 7: Компоненты справочника

**Files:** Create `components/reference/{MarkCard,MarkTimeline,MarkFacts,ConfidenceBadge,SourcesList,MarkFigure,MarkFinder}.tsx`

Серверные компоненты; изображения — `next/image` + `imageUrl()` как в `ItemCard`, `object-contain` на `bg-surface`.
- `MarkCard({ mark, compact? })` — ссылка `/marki/{maker_slug}/{slug}`; фото или плашка с `inscription_text`; `formatYears`; фабрика; заголовок `h3`.
- `MarkTimeline({ marks })` — полосы по `barPosition`, открытые края — градиент, ссылки с `aria-label`; без лет — ничего.
- `MarkFacts({ mark })` — `<dl>`: годы, тип, цвета, надпись (оригинал / перевод / транслит), где ставилась, достоверность; пустые строки не выводятся.
- `ConfidenceBadge({ level })`; `SourcesList({ sources })` (внешние ссылки только `https?`, `rel="nofollow noopener noreferrer"`, `target="_blank"`); `MarkFigure({ image, eager? })` (подпись: автор и лицензия для `commons`, «Фото из собрания RELIQUA» для `item`/`own_upload`); `MarkFinder({ filters })` — GET-форма `action="/marki"` с видимыми `label`, без клиентского JS.
- [ ] **Step 1:** Реализовать (типографика и токены — как `maker/[slug]/page.tsx`).
- [ ] **Step 2:** `pnpm lint` и `pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 3: Commit** `feat(reference): компоненты справочника марок`.

---

### Task 8: Хаб `/marki` и страны

**Files:** Create `app/(storefront)/marki/page.tsx`, `app/(storefront)/marki/strana/[country]/page.tsx`

- [ ] **Step 1: `/marki`** — `generateMetadata({ searchParams })`: при фильтрах `robots: noindex, follow` без canonical, иначе `pageMeta({ path: '/marki', title: 'Справочник марок фарфора: определитель клейм по надписи, цвету и годам', description })`. Тело: крошки Главная / Справочник марок; H1 «Справочник марок фарфора»; интро (что можно найти, что значит достоверность, что каждый факт со ссылкой на источник); `MarkFinder`; при фильтрах — результаты `MarkCard`, пагинация через `filtersToQuery`, пустое состояние «Ничего не найдено. Попробуйте написать надпись латиницей или убрать фильтр цвета.»; без фильтров — страны (заголовок → `/marki/strana/{slug}`, фабрики списком) и ссылка «Датирующие надписи» → `/marki/priznaki`; без данных — «Справочник наполняется: первые фабрики появятся в ближайшее время.» Страница динамическая из-за `searchParams` — ожидаемо.
- [ ] **Step 2: `/marki/strana/[country]`** — `revalidate = 3600`, `dynamicParams = true`, `generateStaticParams` — страны с фабриками; неизвестный slug или 0 фабрик → `notFound()`. `pageMeta({ path, title: countryTitle(c), description })`. H1 `Клейма ${adjective_gen} фарфора`; фабрики (название, оригинал, город, годы, число марок → `/marki/{slug}`); крошки; `buildLinkListJsonLd`.
- [ ] **Step 3:** `pnpm build` → PASS.
- [ ] **Step 4: Commit** `feat(marki): хаб с определителем и страницы стран`.

---

### Task 9: Страница фабрики `/marki/[maker]`

**Files:** Create `app/(storefront)/marki/[maker]/page.tsx`

- [ ] **Step 1:** `revalidate`, `dynamicParams`, `generateStaticParams` из `getFactorySlugs`; `null` → `notFound()`. `pageMeta({ path: '/marki/{slug}', title: factoryTitle(f), description })`. Тело: крошки Главная / Справочник марок / страна / фабрика; H1 `Марки ${name_ru}`; строка фактов (оригинальное имя, город, страна, годы); `MarkTimeline`; сетка `MarkCard`; `RichText(reference_body_ru)`; «Владельцы и преемники»; «Предметы {name_ru} в галерее» (`getLandingItems('maker', slug)`, до 4 `ItemCard`) + ссылка на `/maker/{slug}` — только при `show_in_store` и предметах > 0; FAQ из данных («Как датировать фарфор {name_ru} по клейму?», «Сколько марок использовала фабрика {name_ru}?» — ответ из числа марок и диапазона лет); `SourcesList`; «Обновлено: {дата}». JSON-LD: `buildFactoryJsonLd`, `buildLinkListJsonLd`, `buildFaqJsonLd` (FAQ — только если есть марки).
- [ ] **Step 2:** `pnpm build` → PASS.
- [ ] **Step 3: Commit** `feat(marki): страница фабрики`.

---

### Task 10: Страница марки и датирующие надписи

**Files:** Create `app/(storefront)/marki/[maker]/[mark]/page.tsx`, `app/(storefront)/marki/priznaki/page.tsx`, `app/(storefront)/marki/priznaki/[slug]/page.tsx`

- [ ] **Step 1: Марка** — `generateStaticParams` из `getMarkParams`; `null` → `notFound()`. `pageMeta({ path, title: markTitle(m), description: markDescription(m), ogType: 'article', modifiedTime, robots: isMarkIndexable(m) ? undefined : { index: false, follow: true } })`. Тело: крошки; H1 `name_ru`; подзаголовок «Марка {maker_name_ru}, {formatYears}»; `MarkFigure` (первое — `eager`); `MarkFacts`; разделы `RichText` (пустые не выводятся): «Как выглядит», «Как датировать», «С чем путают» (+ `listConfusableMarks`), «Подделки», «Примечания»; «Датирующие надписи»; пред./след. (`neighbors`); «Предметы с этой маркой» (`listItemsWithMark`, `ItemCard`); `SourcesList`; «Проверено: {verified_at}». JSON-LD: `buildMarkJsonLd` + `buildImageObjectJsonLd` (null пропустить).
- [ ] **Step 2: `/marki/priznaki`** — `pageMeta({ path, title: 'Датирующие надписи на фарфоре: Made in, Bavaria, West Germany и другие' })`; список (фраза, годы, `ConfidenceBadge`). **`/marki/priznaki/[slug]`** — `getClueSlugs`; `null` → `notFound()`; `clueTitle`; H1 `«{phrase}»`; годы; `RichText(explanation_ru)`; марки с надписью; источники; крошки.
- [ ] **Step 3:** `pnpm build` → PASS.
- [ ] **Step 4: Commit** `feat(marki): страница марки и датирующие надписи`.

---

### Task 11: Встраивание, e2e, документация, боевая БД

**Files:** Modify `app/sitemap.ts`, `lib/revalidate/webhook.ts` (+ тест), `app/(storefront)/maker/[slug]/page.tsx`, `app/(storefront)/item/[slug]/page.tsx`, `components/layout/SiteFooter.tsx`, `CLAUDE.md`, `package.json`; Create `tests/e2e/marki.spec.ts`

- [ ] **Step 1: Webhook (TDD):** `marks` → `/marki`, `/sitemap.xml`, шаблоны `/(storefront)/marki/[maker]`, `/(storefront)/marki/[maker]/[mark]`; `dating_clues` со `slug` → `/marki/priznaki`, `/marki/priznaki/<slug>`; `makers` дополнительно — `/marki` и `/(storefront)/marki/[maker]`. RED → реализовать → GREEN.
- [ ] **Step 2: Sitemap** — `/marki`, `/marki/priznaki` + `getReferenceSitemapEntries()` (`lastModified`, `images` через `publicImageUrl`).
- [ ] **Step 3: `/maker/[slug]`** — `show_in_store === false` → `permanentRedirect('/marki/' + slug)` (и в `generateMetadata`); при наличии справочника — блок «Марки и клейма {name_ru}» со ссылкой на `/marki/{slug}`.
- [ ] **Step 4: Карточка предмета** — блок «Клеймо» (`listMarksForItem` → `MarkCard compact`); пусто — не выводить.
- [ ] **Step 5: Подвал** — ссылка «Справочник марок» → `/marki` рядом с «Бренды»/«Журнал». Шапку не трогаем.
- [ ] **Step 6: e2e** `tests/e2e/marki.spec.ts` (локальный стек): `/marki` → 200, H1, canonical `/marki`, без `noindex`; `/marki?color=blue` → `noindex`, без canonical; несуществующие `/marki/strana/x`, `/marki/x`, `/marki/x/y`, `/marki/priznaki/x` → 404 с одним robots-мета; sitemap содержит `/marki</loc>`; axe на `/marki`, `/marki/priznaki`. e2e с реальными марками — план 3.
- [ ] **Step 7: Проверка:** `pnpm lint`, `pnpm test`, `npx supabase test db` → PASS; сборка без env → PASS; `pnpm build && pnpm test:e2e` (локальный стек) → PASS, снимки с подвалом — перегенерировать осознанно; скриншоты `/marki` 1280 и 390 px.
- [ ] **Step 8: Документация:** CLAUDE.md §4, §5, §6 (`0030`), §8, «История версий» `[0.17.0]`, «Текущая версия»; `package.json` → `0.17.0`.
- [ ] **Step 9: Боевая БД:** спросить владельца; после «да» — MCP `apply_migration` `0030_reference_marks`, `get_advisors` (security, performance) без новых предупреждений; статус в §6.
- [ ] **Step 10: Commit + push** `feat(marki): sitemap, ревалидация, перелинковка, e2e; docs 0.17.0`; `git push -u origin claude/zen-hawking-e7l5en`.
