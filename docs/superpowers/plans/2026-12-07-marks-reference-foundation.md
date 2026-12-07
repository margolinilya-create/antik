# Справочник марок фарфора — План 1: данные + витрина

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Схема БД справочника марок и публичные SEO-страницы `/marki/*` (хаб-определитель, страны, фабрики, марки, датирующие признаки), встроенные в sitemap, ревалидацию и перелинковку магазина.

**Architecture:** Фабрики — существующая таблица `makers` (новые справочные колонки); марки, источники, изображения, датирующие признаки — новые таблицы с RLS «публично только `published`». Чтение — через `lib/queries/marks.ts` (статический клиент, деградация без Supabase) и RPC `search_marks(jsonb)` по образцу `search_items`. Вся SEO-логика (title, индексируемость, годы, JSON-LD) — чистые функции в `lib/reference/*` и `lib/seo/*`, покрытые vitest. Страницы — Server Components с ISR, как `app/(storefront)/maker/[slug]/page.tsx`.

**Tech Stack:** Next.js 16 App Router (перед кодом читать `node_modules/next/dist/docs/` — AGENTS.md), React 19, Supabase Postgres (pg_trgm), Tailwind 4, zod 4, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-porcelain-marks-reference-design.md`

**Порядок выполнения:** 0 → 1 → 2 → 3 → 4 → 7 → 5 → 6 → 8 → 9 → 10 → 11 → 12 (Task 7 — чистая функция, нужна запросам Task 5).

**Следующие планы (не здесь):** 2 — админка; 3 — конвейер контента, пилот (Кузнецов, Гарднер, ИФЗ/ЛФЗ, Meissen, KPM) и датирующие признаки; 4 — словарь `/slovar`.

## Global Constraints

- Фото предметов и марок **никогда не обрезаем**: `object-contain` на `bg-surface`, `object-cover` запрещён (AGENTS.md).
- Публично видны только записи `status = 'published'` (марки, признаки) и фабрики с `reference_status = 'published'`.
- URL с фильтрами определителя (`/marki?…`) — `robots: { index: false, follow: true }`, canonical `/marki`.
- Никакой Offer-разметки на справочных страницах.
- `/maker/[slug]` для `show_in_store = false` → постоянный редирект на `/marki/[slug]`; `/brands` по-прежнему показывает 20 брендов.
- Все запросы деградируют в пустой результат при `!isSupabaseConfigured` (сборка без env).
- Миграции — аддитивные; применять к живому проекту только после явного «да» пользователя.
- В коммитах — без идентификаторов модели; трейлеры из системных инструкций.

## Review Focus

1. Открытые годы: `year_to = null` (марка используется до сих пор) или `year_from = null` — в заголовке, таймлайне и фактах должно быть «с 1949» / «до 1891» / «годы не установлены», никогда `null`/`NaN` и не сломанная полоса. Тесты — Task 3 (`formatYears`, `barPosition`).
2. Утечка неопубликованного: марка в статусе `review` не должна попадать в sitemap, соседей «пред./след.», «не путать с», блок «Клеймо» на карточке предмета и отдавать 404 анониму. Тесты — Task 1 (RLS-проверка SQL), Task 5 (запросы фильтруют `published`), Task 12 (e2e sitemap).
3. Чужой slug: `/marki/kuznetsov/<slug марки Meissen>` → 404, а не чужая марка. Гарантия — Task 5 (`getMark` фильтрует по `makers.slug`); e2e с реальными данными — план 3.
4. Ввод определителя: кириллица/латиница («мейсен» ↔ «Meissen»), пустая строка, 500 символов, неизвестный цвет/страна в query — не падать, мусорные значения игнорировать. Тесты — Task 7 (`parseMarkFilters`), Task 1 (обрезка `q` в RPC).
5. Без Supabase (`pnpm build` без env) все `/marki/*` рендерят пустые состояния, sitemap собирается. Проверка — Task 12, шаг 7.

---

## File Structure

```
supabase/migrations/0014_reference_marks.sql   схема, RLS, индексы, RPC search_marks
lib/reference/vocab.ts        словари: цвета, мотивы, типы марок, уровни достоверности (slug→ru)
lib/reference/countries.ts    страны: code → slug, name_ru, adjective_gen («немецкого»)
lib/reference/types.ts        TS-типы справочника
lib/reference/years.ts        formatYears, timelineSpan, barPosition, isActiveInYear
lib/reference/map.ts          маппинг строк Supabase → типы, neighbors()
lib/reference/filters.ts      parseMarkFilters, hasActiveFilters, filtersToRpc, filtersToQuery
lib/seo/reference.ts          isMarkIndexable, markTitle, markDescription, factoryTitle, countryTitle, clueTitle
lib/seo/jsonld.ts             + buildMarkJsonLd, buildImageObjectJsonLd, buildFactoryJsonLd
lib/content/inline.ts         parseInline — ссылки [текст](/путь) для RichText
lib/queries/marks.ts          все чтения справочника (server-only)
components/catalog/ItemGrid.tsx        общая сетка предметов (вынести из страниц)
components/reference/*.tsx            MarkCard, MarkTimeline, MarkFacts, ConfidenceBadge,
                                       SourcesList, MarkFigure, MarkFinder
app/(storefront)/marki/page.tsx                            хаб + определитель
app/(storefront)/marki/strana/[country]/page.tsx           хаб страны
app/(storefront)/marki/[maker]/page.tsx                    фабрика
app/(storefront)/marki/[maker]/[mark]/page.tsx             марка
app/(storefront)/marki/priznaki/page.tsx, [slug]/page.tsx  датирующие признаки
tests/unit/reference-*.test.ts, tests/unit/inline.test.ts, tests/e2e/marki.spec.ts
```
Изменяются: `lib/queries/makers.ts`, `components/content/RichText.tsx`, `app/sitemap.ts`, `app/api/revalidate/route.ts`, `app/(storefront)/maker/[slug]/page.tsx`, `app/(storefront)/item/[slug]/page.tsx`, навигация шапки/подвала, страницы с инлайновой сеткой.

Маршрут `/marki/strana/...` и `/marki/priznaki` — статические сегменты рядом с динамическим `[maker]`; slug фабрики не может быть `strana` или `priznaki` (проверка — zod-схема контента в плане 3).

---

### Task 0: Подготовка

**Files:** нет изменений кода.

- [ ] **Step 1:** `pnpm install`. Expected: без ошибок.
- [ ] **Step 2:** Прочитать в `node_modules/next/dist/docs/`: метаданные (`generateMetadata`, `robots`, `alternates`), `sitemap` (поле `images`, `generateSitemaps`), dynamic routes (`params`/`searchParams` как Promise), `permanentRedirect`. Расхождения с этим планом — записать в сообщение коммита задачи, которую они касаются.
- [ ] **Step 3:** Baseline: `pnpm test` и `pnpm lint`. Expected: PASS — фиксируем исходное состояние.
- [ ] **Step 4:** Через Supabase MCP (только чтение, `execute_sql`): `select slug, name_ru, country, bio_ru is not null as brand from makers order by slug;` — сохранить список в `docs/superpowers/plans/2026-12-07-makers-snapshot.md` (нужен плану 3 для согласования slug'ов фабрик).

---

### Task 1: Миграция `0014_reference_marks.sql`

**Files:**
- Create: `supabase/migrations/0014_reference_marks.sql`

**Interfaces — Produces (схема, на неё опираются все задачи):**
- enums: `reference_status (draft, review, published)`, `confidence_level (high, medium, low)`, `maker_kind (factory, decorator, retailer, reign)`, `mark_type (overglaze_print, underglaze, stamp, impressed, incised, handwritten, decal)`, `source_kind (museum, book, article, archive, web)`, `source_reliability (primary, authoritative, secondary)`, `mark_image_source (commons, own_upload)`.
- `makers` + колонки: `kind maker_kind not null default 'factory'`, `name_original text`, `country_code text` (check `~ '^[A-Z]{2}$'`), `city text`, `active_from int`, `active_to int`, `reference_body_ru text`, `show_in_store boolean not null default true`, `reference_status reference_status not null default 'draft'`, `reference_updated_at timestamptz`.
- `maker_relations(id uuid pk, from_maker_id, to_maker_id, relation text check in ('acquired','renamed','successor','branch','decorated_for'), year int, note_ru text)`.
- `marks(id uuid pk, maker_id not null fk on delete cascade, slug not null, domain text not null default 'farfor', name_ru not null, inscription_text, inscription_translation_ru, inscription_translit, mark_type mark_type, colors text[] not null default '{}', motifs text[] not null default '{}', year_from int, year_to int, period_text, is_approximate boolean not null default false, confidence confidence_level not null default 'low', placement_ru, description_ru, dating_ru, fakes_ru, confusions_ru, notes_ru, seo_title, seo_description, status reference_status not null default 'draft', verified_at timestamptz, verified_by uuid, sort_order int default 0, created_at, updated_at)`; `unique (maker_id, slug)`; check `year_from is null or year_to is null or year_from <= year_to`.
- `mark_private_notes(id, mark_id fk cascade, note text not null, created_by uuid, created_at, updated_at)` — RLS только `is_admin()`.
- `mark_images(id, mark_id fk cascade, source mark_image_source not null, storage_path text not null, alt_ru, author, license, license_url, source_page_url, width int, height int, sort_order int default 0)`. Файлы — бакет `item-images`, префикс `reference/marks/`.
- `item_marks(item_id fk cascade, mark_id fk cascade, primary key)`; `alter table item_images add column shows_mark boolean not null default false`.
- `reference_sources(id, title not null, author, year int, publisher, url, kind source_kind not null default 'web', reliability source_reliability not null default 'secondary', created_at)`.
- `mark_sources(mark_id, source_id, locator text, supports text[] not null default '{}', pk(mark_id, source_id))`; `maker_sources(maker_id, source_id, locator, supports, pk)`.
- `dating_clues(id, slug unique not null, phrase not null, year_from int, year_to int, explanation_ru, confidence confidence_level not null default 'low', status reference_status not null default 'draft', seo_title, seo_description, sort_order, created_at, updated_at)`; `mark_dating_clues(mark_id, clue_id, pk)`; `clue_sources(clue_id, source_id, locator, supports, pk)`.
- Индексы: `marks(maker_id)`, `marks(status)`, GIN `marks(colors)`, GIN `marks(motifs)`, GIN trgm (`gin_trgm_ops`) на `marks(inscription_text)`, `marks(inscription_translit)`, `marks(name_ru)`; `makers(country_code)`; индексы на все FK связующих таблиц, где FK не первый столбец PK.
- RLS (образец — `journal_posts` в `0006_cro_content.sql`): `marks`, `dating_clues` — public select `using (status = 'published')`; `mark_images`, `mark_sources`, `mark_dating_clues` — public select при `exists` опубликованной родительской марки (и признака для `mark_dating_clues`); `clue_sources` — при опубликованном признаке; `reference_sources`, `maker_relations`, `maker_sources`, `item_marks` — public select `true`; на всех — admin all `using (is_admin()) with check (is_admin())`. Триггеры `set_updated_at()` на `marks`, `dating_clues`, `mark_private_notes`.
- RPC `search_marks(filters jsonb default '{}') returns jsonb` → `{ "marks": [...], "total": int }`; `stable security definer set search_path = public`; всегда `marks.status = 'published' and makers.reference_status = 'published'`. Ключи: `q text` (обрезать до 100 символов, `nullif(trim(...),'')`), `country text` (code), `maker text` (slug), `color text`, `motif text` (`= any(colors/motifs)`), `type text`, `year int` (`(year_from is null or year_from <= year) and (year_to is null or year_to >= year) and not (year_from is null and year_to is null)`), `limit int` (`least(coalesce(limit,24),60)`), `offset int`. Строка результата: `slug, maker_slug, maker_name_ru, country_code, name_ru, inscription_text, year_from, year_to, period_text, colors, mark_type, confidence, image_path` (первое `mark_images` по `sort_order`, иначе первое фото предмета с `shows_mark` через `item_marks`). Поиск `q`: `ilike '%'||q||'%'` OR `similarity(x, q) > 0.3` по `marks.name_ru`, `inscription_text`, `inscription_translit`, `makers.name_ru`, `makers.name_original`; сортировка — по max similarity при `q`, иначе `country_code, makers.name_ru, year_from nulls last`. `grant execute on function search_marks(jsonb) to anon, authenticated`.

- [ ] **Step 1: Написать миграцию** по Interfaces.
- [ ] **Step 2: Спросить пользователя** «Применить миграцию 0014 к проекту Supabase?» — дальше только после «да».
- [ ] **Step 3: Применить** через Supabase MCP `apply_migration` (name `reference_marks`). Expected: success.
- [ ] **Step 4: Проверка RLS** через `execute_sql` в транзакции с откатом:
```sql
begin;
insert into makers (slug, name_ru, reference_status) values ('zz-test', 'Тест', 'published');
insert into marks (maker_id, slug, name_ru, status) select id, 'draft-mark', 'Черновик', 'review' from makers where slug='zz-test';
insert into marks (maker_id, slug, name_ru, status, inscription_text) select id, 'pub-mark', 'Опубл.', 'published', 'Meissen' from makers where slug='zz-test';
set local role anon;
select slug from marks where slug in ('draft-mark','pub-mark');                -- только pub-mark
select count(*) from mark_private_notes;                                        -- 0
select (search_marks('{"maker":"zz-test"}'::jsonb)->>'total')::int;             -- 1
select (search_marks(jsonb_build_object('q', repeat('я', 500)))->>'total')::int; -- 0, без ошибки
select (search_marks('{"q":"meisen"}'::jsonb)->>'total')::int;                  -- ≥1 (опечатка через trgm)
rollback;
```
- [ ] **Step 5:** `get_advisors` (security + performance). Expected: нет новых предупреждений по новым объектам; недостающие индексы FK — дописать в миграцию отдельной `0015_…` (уже применённую `0014` не редактировать).
- [ ] **Step 6: Commit** `feat(db): reference marks schema, RLS and search_marks RPC`.

---

### Task 2: Типы и словари

**Files:**
- Create: `lib/reference/vocab.ts`, `lib/reference/countries.ts`, `lib/reference/types.ts`
- Test: `tests/unit/reference-vocab.test.ts`

**Interfaces — Produces:**
- `vocab.ts`: `MARK_TYPES: Record<MarkType, string>`; `CONFIDENCE: Record<Confidence, { label: string; hint: string }>` (`high` — «Высокая: подтверждено двумя независимыми источниками», `medium` — «Средняя: один надёжный источник», `low` — «Низкая: источники расходятся или вторичны»); `COLORS: Record<string, { ru: string; swatch: string }>` для `blue, cobalt, green, red, black, gold, brown, purple, gray, multicolor`; `MOTIFS: Record<string, string>` для `crossed_swords, crown, eagle, double_eagle, monogram, scepter, shield, beehive, anchor, star, lion, wreath, cross, hammer_sickle, text_only, bird, flower, castle`; `isColor(s: string): boolean`, `isMotif(s: string): boolean`, `isMarkType(s: string): s is MarkType`.
- `countries.ts`: `interface CountryInfo { code: string; slug: string; name_ru: string; adjective_gen: string }`; `COUNTRIES: CountryInfo[]` — `RU rossiya Россия русского`, `SU sssr СССР советского`, `DE germaniya Германия немецкого`, `AT avstriya Австрия австрийского`, `CZ chekhiya Чехия чешского`, `FR frantsiya Франция французского`, `GB velikobritaniya Великобритания английского`, `DK daniya Дания датского`, `HU vengriya Венгрия венгерского`, `IT italiya Италия итальянского`, `PL polsha Польша польского`, `ES ispaniya Испания испанского`, `NL niderlandy Нидерланды голландского`, `SE shvetsiya Швеция шведского`, `JP yaponiya Япония японского`, `CN kitay Китай китайского`, `LV latviya Латвия латвийского`, `UA ukraina Украина украинского`, `BY belarus Беларусь белорусского`; `countryByCode(code: string): CountryInfo | null`; `countryBySlug(slug: string): CountryInfo | null`.
- `types.ts`: `MarkType`, `Confidence = 'high'|'medium'|'low'`, `ReferenceStatus = 'draft'|'review'|'published'`, `MakerKind`;
  `Source { id: string; title: string; author: string|null; year: number|null; publisher: string|null; url: string|null; kind: 'museum'|'book'|'article'|'archive'|'web'; reliability: 'primary'|'authoritative'|'secondary'; locator: string|null; supports: string[] }`;
  `MarkImage { storage_path: string; alt_ru: string|null; author: string|null; license: string|null; license_url: string|null; source_page_url: string|null; width: number|null; height: number|null; source: 'commons'|'own_upload'|'item' }`;
  `MarkSummary { slug; maker_slug; maker_name_ru; country_code: string|null; name_ru; inscription_text: string|null; year_from: number|null; year_to: number|null; period_text: string|null; colors: string[]; mark_type: MarkType|null; confidence: Confidence; image_path: string|null }`;
  `ClueSummary { slug; phrase; year_from: number|null; year_to: number|null; confidence: Confidence }`;
  `MarkDetail extends MarkSummary { id; is_approximate: boolean; inscription_translation_ru; inscription_translit; motifs: string[]; placement_ru; description_ru; dating_ru; fakes_ru; confusions_ru; notes_ru; seo_title; seo_description; status: ReferenceStatus; verified_at: string|null; updated_at: string; images: MarkImage[]; sources: Source[]; clues: ClueSummary[] }` (текстовые поля — `string|null`);
  `FactorySummary { slug; name_ru; name_original: string|null; country_code: string|null; city: string|null; active_from: number|null; active_to: number|null; mark_count: number }`;
  `FactoryReference extends Omit<FactorySummary,'mark_count'> { id; kind: MakerKind; reference_body_ru: string|null; show_in_store: boolean; reference_updated_at: string|null; marks: MarkSummary[]; relations: { relation: string; year: number|null; note_ru: string|null; direction: 'from'|'to'; other: { slug: string; name_ru: string } }[]; sources: Source[] }`;
  `ClueDetail extends ClueSummary { explanation_ru: string|null; seo_title: string|null; seo_description: string|null; updated_at: string; sources: Source[]; marks: MarkSummary[] }`.

- [ ] **Step 1: Failing test** `tests/unit/reference-vocab.test.ts`:
  - `expect(countryBySlug('germaniya')?.code).toBe('DE')`; `expect(countryByCode('DE')?.adjective_gen).toBe('немецкого')`; `expect(countryByCode('XX')).toBeNull()`;
  - все `COUNTRIES.slug` уникальны и `toMatch(/^[a-z-]+$/)`; все `code` уникальны и `toMatch(/^[A-Z]{2}$/)`;
  - `isColor('blue')` true, `isColor('<script>')` false; `isMarkType('stamp')` true, `isMarkType('foo')` false; `isMotif('crossed_swords')` true.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-vocab.test.ts` → FAIL (модуль не найден).
- [ ] **Step 3:** Реализовать три файла по Interfaces.
- [ ] **Step 4:** Тот же запуск → PASS.
- [ ] **Step 5: Commit** `feat(reference): vocabularies, countries and types`.

---

### Task 3: Годы и таймлайн

**Files:**
- Create: `lib/reference/years.ts`
- Test: `tests/unit/reference-years.test.ts`

**Interfaces — Produces:** `formatYears(from: number|null, to: number|null, opts?: { approximate?: boolean; periodText?: string|null }): string`; `timelineSpan(marks: { year_from: number|null; year_to: number|null }[], now?: number): { min: number; max: number } | null`; `barPosition(span: { min: number; max: number }, from: number|null, to: number|null, now?: number): { leftPct: number; widthPct: number; openStart: boolean; openEnd: boolean }`; `isActiveInYear(from: number|null, to: number|null, year: number): boolean`. `now` по умолчанию — текущий год.

- [ ] **Step 1: Failing tests:**
  - `formatYears(1889, 1917)` → `'1889–1917'`; `(1949, null)` → `'с 1949'`; `(null, 1891)` → `'до 1891'`; `(null, null)` → `'годы не установлены'`; `(1890, 1900, { approximate: true })` → `'ок. 1890–1900'`; `(1890, 1900, { periodText: 'конец XIX века' })` → `'конец XIX века (1890–1900)'`; `(1900, 1900)` → `'1900'`.
  - `timelineSpan([])` → `null`; `timelineSpan([{year_from:1890,year_to:null}], 2026)` → `{min:1890,max:2026}`; все границы null → `null`.
  - `barPosition({min:1800,max:2000}, 1900, 1950)` → `{leftPct:50,widthPct:25,openStart:false,openEnd:false}`; `barPosition({min:1800,max:2000}, null, 1850)` → `openStart:true, leftPct:0`; `barPosition({min:1900,max:1900}, 1900, 1900)` → `widthPct` конечное число ≥ 1 (нет деления на ноль).
  - `isActiveInYear(1889, 1917, 1900)` true; `(1949, null, 2000)` true; `(null, null, 1900)` false; `(1889, 1917, 1920)` false.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-years.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать. Тире — `–` (U+2013).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** `feat(reference): year formatting and timeline math`.

---

### Task 4: SEO-функции и JSON-LD

**Files:**
- Create: `lib/seo/reference.ts`
- Modify: `lib/seo/jsonld.ts` (три билдера в конец файла)
- Test: `tests/unit/reference-seo.test.ts`; дополнить `tests/unit/jsonld.test.ts`

**Interfaces:**
- Consumes: `formatYears` (Task 3), `CountryInfo` (Task 2), типы (Task 2), `env.siteUrl`, `imageUrl` (`lib/supabase/storage.ts`).
- Produces (`lib/seo/reference.ts`): `MIN_DESCRIPTION_CHARS = 300`; `isMarkIndexable(m: Pick<MarkDetail,'status'|'description_ru'|'sources'>): boolean` — `published` и `description_ru.trim().length ≥ 300` и `sources.length ≥ 1`; `markTitle(m: MarkDetail): string` — `seo_title` или `` `Марка ${maker_name_ru} ${formatYears(...)}: ${name_ru} — как датировать` ``; `markDescription(m: MarkDetail): string` — `seo_description` или собранная из `inscription_text`, типа, цвета, годов, ≤ 160 символов, обрезка по границе слова + «…»; `factoryTitle(f: FactoryReference): string` — `` `Клейма и марки ${name_ru}${name_original ? ` (${name_original})` : ''}: годы, как определить` ``; `countryTitle(c: CountryInfo): string` — `` `Клейма ${c.adjective_gen} фарфора: фабрики и марки по годам` ``; `clueTitle(c: ClueSummary): string` — `` `«${phrase}» на фарфоре — как датировать по надписи` ``.
- Produces (`jsonld.ts`): `buildMarkJsonLd(m: MarkDetail, url: string)` → `Article`: `headline`, `description`, `inLanguage: 'ru'`, `dateModified: updated_at`, `about: { '@type': 'Organization', name: maker_name_ru, url: `${env.siteUrl}/marki/${maker_slug}` }`, `citation: sources.map(s => s.url ?? s.title)`, `image` (если есть), `mainEntityOfPage: url`; **без** `offers`. `buildImageObjectJsonLd(img: MarkImage)` → для `commons`: `ImageObject` с `contentUrl: imageUrl(storage_path)`, `creator: { '@type': 'Person', name: author }`, `license: license_url`, `acquireLicensePage: source_page_url`, `creditText: author`; для остальных — `null`. `buildFactoryJsonLd(f: FactoryReference)` → `Organization`: `name`, `alternateName` (если `name_original`), `foundingDate` (если `active_from`), `dissolutionDate` (только если `active_to`), `address: { '@type': 'PostalAddress', addressLocality: city }` (если `city`), `url`.

- [ ] **Step 1: Failing tests** `reference-seo.test.ts`:
  - `isMarkIndexable` false для `status:'review'`; false при `description_ru` из 299 символов; false при `sources: []`; true для published + 300 символов + 1 источник.
  - `markTitle({...m, seo_title:'X'})` → `'X'`; без `seo_title` для Meissen 1924–1934 «Мечи с точкой» → `'Марка Meissen 1924–1934: Мечи с точкой — как датировать'`.
  - `markDescription(m).length ≤ 160` и `not.toMatch(/\s$/)`.
  - `countryTitle(countryByCode('DE')!)` → `'Клейма немецкого фарфора: фабрики и марки по годам'`.
  `jsonld.test.ts`: `buildMarkJsonLd(m, url)['@type']` → `'Article'`, `not.toHaveProperty('offers')`, `about.name` = фабрика; `buildImageObjectJsonLd({...img, source:'own_upload'})` → `null`; для `commons` есть `license` и `acquireLicensePage`; `buildFactoryJsonLd({...f, active_to:null})` → `not.toHaveProperty('dissolutionDate')`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-seo.test.ts tests/unit/jsonld.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** → PASS (старые тесты `jsonld.test.ts` зелёные).
- [ ] **Step 5: Commit** `feat(seo): reference titles, indexability and JSON-LD builders`.

---

### Task 5: Маппинг и запросы

**Files:**
- Create: `lib/reference/map.ts`, `lib/queries/marks.ts`
- Modify: `lib/queries/makers.ts`
- Test: `tests/unit/reference-map.test.ts`

**Interfaces:**
- Consumes: типы (Task 2), `isMarkIndexable` (Task 4), `filtersToRpc`/`MarkFilters` (Task 7 — выполняется раньше, см. порядок), `createStaticClient` (`lib/supabase/static.ts`), `isSupabaseConfigured` (`lib/env.ts`), `ItemListRow` (`types/database.ts`).
- Produces (`map.ts`, чистые): `mapSources(rows: unknown): Source[]` — порядок `primary` → `authoritative` → `secondary`, затем по `year` по возрастанию; `mapMarkImages(markImages: unknown, itemPhotos: unknown): MarkImage[]` — сначала `own_upload` и `item`, потом `commons`, дубликаты `storage_path` убраны; `neighbors(marks: MarkSummary[], slug: string): { prev: MarkSummary|null; next: MarkSummary|null }` — порядок `year_from nulls last`, затем `name_ru`.
- Produces (`lib/queries/marks.ts`, `import "server-only"`; без Supabase — `[]` / `null` / `{marks:[],total:0}`):
  - `listReferenceFactories(countryCode?: string): Promise<FactorySummary[]>` — `reference_status='published'`, `mark_count` = число published-марок, фабрики с 0 марками не возвращать.
  - `getFactoryReference(makerSlug: string): Promise<FactoryReference | null>` — `null`, если фабрика не `published`; `marks` только published.
  - `getMark(makerSlug: string, markSlug: string): Promise<MarkDetail | null>` — `.select('…, maker:makers!inner(slug, name_ru, country_code, reference_status)')`, `.eq('slug', markSlug).eq('maker.slug', makerSlug).eq('status','published').eq('maker.reference_status','published')`; изображения = `mark_images` + фото предметов (`item_marks` → `item_images` где `shows_mark`, предметы со статусом `in_stock|reserved|sold`).
  - `searchMarks(filters: MarkFilters): Promise<{ marks: MarkSummary[]; total: number }>` — `rpc('search_marks', { filters: filtersToRpc(filters) })`.
  - `getFactorySlugs(): Promise<string[]>`, `getMarkParams(): Promise<{ maker: string; mark: string }[]>`, `getClueSlugs(): Promise<string[]>`.
  - `getSitemapEntries(): Promise<{ path: string; updated_at: string | null; image?: string }[]>` — страны с фабриками, фабрики с ≥1 published маркой, марки с `isMarkIndexable`, опубликованные признаки.
  - `listConfusableMarks(m: MarkDetail, limit = 4): Promise<MarkSummary[]>` — published марки других фабрик с `motifs` overlap.
  - `listItemsWithMark(markId: string, limit = 8): Promise<ItemListRow[]>` — статусы `in_stock|reserved|sold`, в наличии первыми.
  - `listMarksForItem(itemId: string): Promise<MarkSummary[]>` — только published марки опубликованных фабрик.
  - `listDatingClues(): Promise<ClueSummary[]>`, `getDatingClue(slug: string): Promise<ClueDetail | null>`.
- `makers.ts`: `Maker` + `show_in_store: boolean`; добавить в `SELECT`; `listBrands` и `getBrandSlugs` — `.eq('show_in_store', true)`.

- [ ] **Step 1: Failing tests** `reference-map.test.ts`: `mapSources` ставит `primary` перед `secondary`; `mapMarkImages` ставит `item` раньше `commons` и удаляет дубль `storage_path`; `neighbors(list, 'b')` → соседи по годам; марка без `year_from` в конце; у первой `prev === null`, у последней `next === null`; неизвестный slug → оба `null`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-map.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать `map.ts`, затем `lib/queries/marks.ts` (по образцу `lib/queries/makers.ts`), правку `makers.ts`.
- [ ] **Step 4:** → PASS; `pnpm build` → PASS (типы).
- [ ] **Step 5: Commit** `feat(reference): queries and row mapping`.

---

### Task 6: RichText-ссылки и общая сетка

**Files:**
- Create: `lib/content/inline.ts`, `components/catalog/ItemGrid.tsx`
- Modify: `components/content/RichText.tsx`; страницы, где повторяется сетка `ItemCard` (найти `grep -rn "ItemCard" app/`)
- Test: `tests/unit/inline.test.ts`

**Interfaces — Produces:** `type InlineSegment = { type: 'text'; value: string } | { type: 'link'; text: string; href: string }`; `parseInline(text: string): InlineSegment[]` — ссылка только если `href` начинается с `/` и не с `//`; иначе весь `[x](y)` остаётся текстом. `ItemGrid({ items: ItemListRow[]; priorityCount?: number })` — те же классы сетки, что сейчас на `maker/[slug]`.

- [ ] **Step 1: Failing tests:** `parseInline('см. [Meissen](/marki/meissen).')` → `[text 'см. ', link Meissen /marki/meissen, text '.']`; `'[x](https://evil.ru)'`, `'[x](//evil.ru)'`, `'[x](javascript:alert(1))'` → ровно один `text`-сегмент; строка без разметки → один сегмент.
- [ ] **Step 2:** `pnpm vitest run tests/unit/inline.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать `parseInline`; в `RichText` абзацы рендерить сегментами (`next/link`), заголовки — как есть. Вынести `ItemGrid`, заменить дубли.
- [ ] **Step 4:** → PASS; `pnpm build` → PASS; `pnpm test:e2e tests/e2e/visual.spec.ts` → снапшоты без изменений (если e2e недоступны без живого Supabase — отметить).
- [ ] **Step 5: Commit** `feat(content): internal links in RichText; extract ItemGrid`.

---

### Task 7: Фильтры определителя

**Files:**
- Create: `lib/reference/filters.ts`
- Test: `tests/unit/reference-filters.test.ts`

**Interfaces — Produces:** `MarkFilters { q?: string; country?: string /* slug */; maker?: string; color?: string; motif?: string; type?: MarkType; year?: number; page: number }`; `PAGE_SIZE = 24`; `parseMarkFilters(sp: Record<string, string | string[] | undefined>): MarkFilters`; `hasActiveFilters(f: MarkFilters): boolean`; `filtersToRpc(f: MarkFilters): Record<string, unknown>` (страна → `code`, `limit: PAGE_SIZE`, `offset: (page-1)*PAGE_SIZE`, без `undefined`-ключей); `filtersToQuery(f: MarkFilters, patch?: Partial<MarkFilters>): string` (`?a=b…` без пустых ключей и без `page=1`; пусто → `''`).

- [ ] **Step 1: Failing tests:** `q: '  мейсен  '` → `'мейсен'`; `q` из 500 символов → длина 100; пустая `q` → `undefined`; `color: ['blue','red']` → `'blue'`; `color: 'pink'`, `motif: 'x'`, `type: 'foo'`, `country: 'atlantida'` → `undefined`; `year: '18x9'` → `undefined`, `'1890'` → `1890`, `'1200'` → `undefined` (вне 1500–2100); `page` по умолчанию 1, `'-3'` → 1; `hasActiveFilters({page:2})` → `true`; `hasActiveFilters({page:1})` → `false`; `filtersToRpc({page:3, country:'germaniya'})` → `{ country:'DE', limit:24, offset:48 }`; `filtersToQuery({page:1}, {color:'blue'})` → `'?color=blue'`.
- [ ] **Step 2:** `pnpm vitest run tests/unit/reference-filters.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать (валидация — `isColor`, `isMotif`, `isMarkType`, `countryBySlug`; `maker` — `^[a-z0-9-]{1,80}$`).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** `feat(reference): finder filter parsing`.

---

### Task 8: Компоненты справочника

**Files:**
- Create: `components/reference/MarkCard.tsx`, `MarkTimeline.tsx`, `MarkFacts.tsx`, `ConfidenceBadge.tsx`, `SourcesList.tsx`, `MarkFigure.tsx`, `MarkFinder.tsx`

**Interfaces:**
- Consumes: Tasks 2, 3, 7; `imageUrl`.
- Produces (все — серверные компоненты):
  - `MarkCard({ mark: MarkSummary; compact?: boolean })` — ссылка `/marki/{maker_slug}/{slug}`; изображение `object-contain` на `bg-surface` или текстовая плашка с `inscription_text`; `formatYears`; фабрика.
  - `MarkTimeline({ marks: MarkSummary[] })` — полоса на марку по `barPosition`, открытые границы — градиент; каждая полоса — ссылка с `aria-label`; `timelineSpan` = `null` → не рендерит ничего.
  - `MarkFacts({ mark: MarkDetail })` — `<dl>`: годы, тип, цвета, надпись (оригинал / перевод / транслит), где ставилась, `ConfidenceBadge`; пустые строки не выводятся.
  - `ConfidenceBadge({ level: Confidence })` — метка + `title`-подсказка из `CONFIDENCE`.
  - `SourcesList({ sources: Source[] })` — `<ol>` с автором, названием, годом, `locator`; внешние ссылки `rel="nofollow noopener noreferrer" target="_blank"`; пусто → ничего.
  - `MarkFigure({ image: MarkImage; priority?: boolean })` — `object-contain` на `bg-surface`; `<figcaption>` с автором и лицензией (ссылка на `license_url`) для `commons`, «Фото из коллекции Антик» для `item`/`own_upload`.
  - `MarkFinder({ filters: MarkFilters })` — GET-форма `action="/marki"`: поле надписи, селекты страны (`COUNTRIES`), цвета, мотива, типа, поле года; без клиентского JS.
- [ ] **Step 1:** Реализовать (токены и типографика — как на `app/(storefront)/maker/[slug]/page.tsx`: `eyebrow`, `font-display`, `text-muted`, `text-faint`).
- [ ] **Step 2:** `pnpm lint` и `pnpm build` → PASS.
- [ ] **Step 3: Commit** `feat(reference): marks UI components`.

---

### Task 9: Хаб `/marki` и страны

**Files:**
- Create: `app/(storefront)/marki/page.tsx`, `app/(storefront)/marki/strana/[country]/page.tsx`

**Interfaces — Consumes:** `parseMarkFilters`, `hasActiveFilters`, `filtersToQuery`, `searchMarks`, `listReferenceFactories`, `countryBySlug`, `countryByCode`, `countryTitle`, `COUNTRIES`, компоненты Task 8, `Breadcrumbs`, `JsonLd`, `buildItemListJsonLd`.

- [ ] **Step 1: `/marki`** — `revalidate = 3600`. `generateMetadata({ searchParams })`: title `{ absolute: 'Марки фарфора мира: определитель клейм по надписи, цвету и годам' }`, description про определитель, canonical `/marki`, `robots` = `{ index: false, follow: true }` при `hasActiveFilters`. Тело: крошки Главная / Справочник марок; H1 «Справочник марок фарфора»; интро (2 абзаца: что можно найти и как читать достоверность); `MarkFinder`; при фильтрах — результаты `MarkCard` + пагинация (`filtersToQuery`) и пустое состояние «Ничего не найдено — попробуйте написать надпись латиницей или убрать фильтр цвета»; без фильтров — блоки стран (`listReferenceFactories()` сгруппировать по `country_code`, заголовок — ссылка на `/marki/strana/{slug}`) и ссылка «Датирующие надписи» → `/marki/priznaki`. Без данных — фраза «Справочник наполняется».
- [ ] **Step 2: `/marki/strana/[country]`** — `generateStaticParams`: slug'и стран, где есть фабрики; `dynamicParams = true`; неизвестный slug или 0 фабрик → `notFound()`. Metadata: `countryTitle`, canonical. H1 `Клейма ${adjective_gen} фарфора`; список фабрик (название, оригинал, город, годы `formatYears`, число марок → `/marki/{slug}`); крошки Главная / Справочник марок / страна; `buildItemListJsonLd` по фабрикам.
- [ ] **Step 3:** `pnpm build && pnpm start` → `curl -s 'localhost:3000/marki?color=blue' | grep -o '<meta name="robots"[^>]*>'` содержит `noindex`; `curl -s localhost:3000/marki | grep -c 'noindex'` → `0`.
- [ ] **Step 4: Commit** `feat(marki): hub with finder and country hubs`.

---

### Task 10: Страница фабрики `/marki/[maker]`

**Files:**
- Create: `app/(storefront)/marki/[maker]/page.tsx`

**Interfaces — Consumes:** `getFactoryReference`, `getFactorySlugs`, `searchItems({ maker, limit: 8 })` (`lib/queries/items.ts`), `factoryTitle`, `buildFactoryJsonLd`, `buildItemListJsonLd`, `buildFaqJsonLd`, `ItemGrid`, `MarkTimeline`, `MarkCard`, `SourcesList`, `RichText`, `formatYears`, `countryByCode`.

- [ ] **Step 1: Реализовать** — `revalidate = 3600`, `dynamicParams = true`, `generateStaticParams` из `getFactorySlugs`; `null` → `notFound()`. Metadata: `factoryTitle`, description — первые предложения `reference_body_ru` без `## `-строк (≤ 160, по границе слова), canonical `/marki/{slug}`. Тело: крошки Главная / Справочник марок / страна (`/marki/strana/{slug}`) / фабрика; H1 `Марки ${name_ru}`; строка фактов (оригинальное название, город, страна, `formatYears(active_from, active_to)`); `MarkTimeline`; сетка `MarkCard`; `RichText(reference_body_ru)`; «Владельцы и преемники» (`relations` → ссылки `/marki/{other.slug}` с годом); «Предметы {name_ru} в магазине» (`ItemGrid`) + ссылка на `/maker/{slug}` — только если `show_in_store` и предметов > 0; FAQ из данных: «Как датировать фарфор {name_ru} по клейму?» (ответ: число марок, диапазон лет, ссылка на определитель) и «Сколько марок использовала фабрика {name_ru}?»; `SourcesList`; «Обновлено: {дата}». JSON-LD: `buildFactoryJsonLd`, `buildItemListJsonLd` марок, `buildFaqJsonLd`.
- [ ] **Step 2:** `pnpm build` → PASS.
- [ ] **Step 3: Commit** `feat(marki): factory reference page`.

---

### Task 11: Страница марки и датирующие признаки

**Files:**
- Create: `app/(storefront)/marki/[maker]/[mark]/page.tsx`, `app/(storefront)/marki/priznaki/page.tsx`, `app/(storefront)/marki/priznaki/[slug]/page.tsx`

**Interfaces — Consumes:** `getMark`, `getMarkParams`, `getFactoryReference`, `neighbors`, `listConfusableMarks`, `listItemsWithMark`, `listDatingClues`, `getDatingClue`, `getClueSlugs`, `markTitle`, `markDescription`, `isMarkIndexable`, `clueTitle`, `buildMarkJsonLd`, `buildImageObjectJsonLd`, `imageUrl`, компоненты Task 8, `ItemGrid`, `RichText`.

- [ ] **Step 1: Страница марки** — `revalidate = 3600`, `dynamicParams = true`, `generateStaticParams` из `getMarkParams`; `null` → `notFound()`. Metadata: `markTitle`, `markDescription`, canonical `/marki/{maker}/{mark}`, `robots` = `{ index: false, follow: true }` если `!isMarkIndexable`, `openGraph.images` — первое изображение (`imageUrl(path, { width: 1200 })`). Тело: крошки (… / фабрика / марка); H1 `name_ru`; подзаголовок `` `Марка ${maker_name_ru}, ${formatYears(...)}` ``; галерея `MarkFigure`; `MarkFacts`; разделы через `RichText` (пустые не выводить): «Как выглядит» (`description_ru`), «Как датировать» (`dating_ru`), «С чем путают» (`confusions_ru` + `listConfusableMarks` карточками), «Подделки» (`fakes_ru`), «Примечания» (`notes_ru`); «Датирующие признаки» (`clues` → `/marki/priznaki/{slug}`); пред./след. марка фабрики (`neighbors(factory.marks, slug)`); «Предметы с этой маркой» (`listItemsWithMark` → `ItemGrid`, если есть); `SourcesList`; «Проверено: {verified_at}». JSON-LD: `buildMarkJsonLd` + `buildImageObjectJsonLd` для каждого изображения (null пропустить).
- [ ] **Step 2: `/marki/priznaki`** — title `{ absolute: 'Датирующие надписи на фарфоре: Made in, Bavaria, West Germany и другие' }`, canonical; список признаков (фраза, `formatYears`, `ConfidenceBadge`). **`/marki/priznaki/[slug]`** — `generateStaticParams` из `getClueSlugs`; `null` → `notFound()`; metadata `clueTitle`; H1 `«{phrase}»`; годы; `RichText(explanation_ru)`; марки с признаком (`MarkCard`); `SourcesList`; крошки Главная / Справочник марок / Датирующие надписи / фраза.
- [ ] **Step 3:** `pnpm build` → PASS.
- [ ] **Step 4: Commit** `feat(marki): mark page and dating clues`.

---

### Task 12: Встраивание в сайт и e2e

**Files:**
- Modify: `app/sitemap.ts`, `app/api/revalidate/route.ts`, `app/(storefront)/maker/[slug]/page.tsx`, `app/(storefront)/item/[slug]/page.tsx`, компоненты навигации шапки и подвала (`grep -rn '"/brands"' components app`), `tests/e2e/a11y.spec.ts`
- Create: `tests/e2e/marki.spec.ts`

**Interfaces — Consumes:** `getSitemapEntries`, `listMarksForItem`, `getFactoryReference`, `MarkCard`.

- [ ] **Step 1: Sitemap** — добавить `/marki` (priority 0.8), `/marki/priznaki` и все `getSitemapEntries()` (`lastModified` из `updated_at`, `images: [abs url]` — если поле поддерживается по доке из Task 0).
- [ ] **Step 2: Revalidate** — поддержать в теле `mark_maker_slug`, `mark_slug`, `clue_slug`: при любом из них ревалидировать `/marki` и `/marki/priznaki`; плюс `/marki/{mark_maker_slug}`, `/marki/{mark_maker_slug}/{mark_slug}`, `/marki/priznaki/{clue_slug}` при наличии. Обновить комментарий с форматом тела.
- [ ] **Step 3: `/maker/[slug]`** — `maker.show_in_store === false` → `permanentRedirect(`/marki/${slug}`)` (и в `generateMetadata` не падать); если `getFactoryReference(slug)` не `null` — блок «Марки и клейма {name_ru}» (число марок, `formatYears` диапазона) со ссылкой на `/marki/{slug}`.
- [ ] **Step 4: Карточка предмета** — блок «Клеймо»: `listMarksForItem(item.id)` → `MarkCard compact`; не выводить, если пусто. Ссылка эпохи → `/era/{slug}` вместо `/catalog?era=`.
- [ ] **Step 5: Навигация** — пункт «Справочник марок» → `/marki` в шапке (рядом с «Бренды») и подвале.
- [ ] **Step 6: e2e** — `tests/e2e/marki.spec.ts`:
  - `/marki` → статус 200, H1 содержит «Справочник марок», `link[rel=canonical]` заканчивается на `/marki`, нет `meta[name=robots][content*=noindex]`;
  - `/marki?color=blue` → `meta[name=robots]` содержит `noindex`;
  - `/marki/strana/nesushchestvuet`, `/marki/nesushchestvuet`, `/marki/nesushchestvuet/x`, `/marki/priznaki/nesushchestvuet` → 404;
  - `/sitemap.xml` содержит `/marki</loc>` и не содержит `zz-test`.
  В `a11y.spec.ts` добавить `/marki` и `/marki/priznaki` в список проверяемых страниц. Тесты с реальными марками (H1, BreadcrumbList, Article JSON-LD, чужой slug → 404, review-марка → 404) — в плане 3 вместе с пилотным контентом.
- [ ] **Step 7: Полная проверка:**
  - `pnpm lint` → PASS; `pnpm test` → PASS;
  - сборка без env: `env -u NEXT_PUBLIC_SUPABASE_URL -u NEXT_PUBLIC_SUPABASE_ANON_KEY pnpm build` → PASS;
  - `pnpm build && pnpm test:e2e` → PASS, включая существующий тест «brands index lists 20 brands» (если e2e требуют живой Supabase, а env нет — явно указать в отчёте, что прогон не выполнен);
  - Playwright-скриншоты `/marki` на 1280px и 390px — проверить вёрстку глазами, изображения не обрезаны.
- [ ] **Step 8: Commit** `feat(marki): sitemap, revalidation, cross-links and e2e`; `git push -u origin claude/zen-hawking-e7l5en`.
