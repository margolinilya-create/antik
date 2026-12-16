# Справочник марок фарфора — План 2: админка

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Владелец ведёт справочник марок в админке: фабрики (справочные поля, история, связи, источники), марки (поля, источники, датирующие надписи, фото с атрибуцией, приватные заметки, «Проверено и опубликовать»), источники, датирующие надписи; у предмета — марки и флажок «фото клейма».

**Architecture:** По образцу журнала и предметов (CLAUDE.md §10): server actions с `ensureAdmin`, Zod, точным счётом строк, `{ scope, code }` в журнал, ревалидацией `/marki/*` и IndexNow; формы — `onSubmit` + `startTransition`, ошибки у полей. Связи (источники, надписи, марки предмета) — отдельные маленькие действия «добавить / убрать», без многошаговых записей; набор марок предмета — одна RPC `set_item_marks`. Миграция `0031` открывает загрузку в `marks/<uuid>/<файл>`, закрывает `item_marks` неопубликованных предметов и защищает используемый источник от удаления.

**Tech Stack:** Next.js 16.4, React 19.2, Supabase (RLS, pgTAP), zod 4, vitest, Playwright.

**Spec:** `docs/specs/2026-12-07-porcelain-marks-reference-design.md` (раздел «Админка»). План 1 — `docs/plans/2026-12-07-marks-reference-foundation.md`.

**Вне плана:** словарь (`admin/glossary`, `/slovar`) — план 4; наполнение — план 3.

## Global Constraints

- Фото марок не обрезаем: `object-contain` на `bg-surface` (§2.3). Путь фото — `marks/<mark_id>/<uuid>.<ext>`, отдаётся через `/media`.
- Commons — только PD, CC0, CC BY, CC BY-SA; у Commons-фото обязательны автор, лицензия и страница источника (https).
- Никаких выдуманных фактов (§2.4): админка ничего не дописывает за владельца.
- Публикация марки не требует источника (тонкая марка видна, но `noindex` — §8); админка показывает, что марка не будет индексироваться, и почему.
- Опубликованную марку не удалять: сначала снять с публикации (как статьи журнала — §10).
- Используемый источник не удаляется (триггер БД, `23503` с числом ссылок, как 0028).
- slug — `lib/validation/slug.ts`; ошибки — по-русски у поля; «… не найдена — обновите страницу.» при нуле строк.
- В журнал — только `{ scope, code }` (§9); ожидаемые исходы — `isExpectedFailure`.
- Боевая БД: `0031` — через MCP `apply_migration` только после явного «да» владельца и до мержа в `main` (§14).
- В конце — «История версий» CLAUDE.md, §4–§6, §8, §10, версия 0.18.0.

## Review Focus

1. Марка с годами «от» > «до», пустым названием, мусором в цветах/мотивах/типе — понятная ошибка у поля, не 500 и не 23514 «сбой». Тест — Task 2.
2. Повторный slug марки у той же фабрики (23505 `marks_maker_slug_key`) — «адрес занят у этой фабрики»; тот же slug у другой фабрики — можно. Тест — Task 2 (сообщение), Task 3 (действие).
3. Фото Commons без лицензии / с `http://` или чужой лицензией — отказ до записи и загруженный файл удаляется (`registerUpload`). Тест — Task 2, Task 4.
4. Удаление марки: опубликованная — отказ; черновик — строки и файлы в Storage удалены, сбой удаления файла — сказано. Тест — Task 3.
5. Ревалидация: правка марки сбрасывает хаб, фабрику (старую и новую при переносе), страну, страницу марки (старый адрес при смене slug) и страницы надписей. Тест — Task 2 (`markPaths`).

---

### Task 1: Миграция 0031

**Files:** Create `supabase/migrations/0031_reference_admin.sql`, `supabase/tests/database/reference_admin.test.sql`.

**Produces:** RPC `set_item_marks(p_item_id uuid, p_mark_ids uuid[]) returns void` (security invoker, только админ — RLS); триггер `internal.reference_source_delete_guard` (`23503`, `detail` = число ссылок из `mark_sources` + `maker_sources` + `clue_sources`).

- [ ] pgTAP (RED): админ загружает `marks/<uuid>/a.webp` (ok), `marks/x/a.webp` и `reference/marks/<uuid>/a.webp` — отказ; аноним не видит `item_marks` черновика, видит у `in_stock`; удаление используемого источника — `23503`, неиспользуемого — ok; `set_item_marks` заменяет набор (было {a,b} → {b,c}), пустой массив очищает, аноним — `42501`.
- [ ] Миграция: `alter policy item_images_admin_insert/update` с `name ~ '^(items|journal|marks)/[0-9a-f-]{36}/[^/]+$'`; `drop policy item_marks_read` + новая: марка видна (подзапрос) и (предмет `in_stock|reserved|sold` или `is_admin()`); триггер-защита источника; RPC.
- [ ] `npx supabase db reset && npx supabase test db` — всё зелёное. Коммит.

### Task 2: Валидация, пути ревалидации, ошибки

**Files:** Create `lib/validation/reference.ts`, `lib/admin/reference.ts`; modify `lib/admin/errors.ts`, `lib/seo/reference.ts`; tests `tests/unit/reference-admin.test.ts`, `tests/unit/admin-errors.test.ts` (дополнить).

**Produces:**
- `markSchema` (поля `marks` кроме служебных; `colors`/`motifs` — только из `COLORS`/`MOTIFS`, `mark_type` — из `MARK_TYPES` или null, годы 1…текущий, `from ≤ to` с `when`, slug через `normalizeSlug`), `clueSchema`, `sourceSchema`, `sourceLinkSchema` (`locator`, `supports: string[]`), `markImageMetaSchema` (`source`, `alt_ru`, `author`, `license` ∈ `COMMONS_LICENSES`, `license_url`, `source_page_url` — https; для `commons` автор, лицензия, страница обязательны), `makerReferenceSchema` (`kind`, `name_original`, `country_code` ∈ `COUNTRIES`, `city`, `active_from/to`, `show_in_store`, `reference_status`).
- `markPaths({ makerSlug, slug, oldMakerSlug?, oldSlug?, countrySlugs })` → `{ revalidate: string[]; ping: string[] }`; `cluePaths({ slug, oldSlug? })`; `factoryPaths({ slug, countrySlugs })`.
- `referenceSaveErrorMessage(code, constraint)`: `marks_maker_slug_key` → «Такой адрес (slug) уже есть у этой фабрики.», `dating_clues_slug_key` → «Такой адрес (slug) уже занят.», `*_years_order` → «Год от не может быть больше года до.», `makers_reference_slug_reserved` → «Адреса strana и priznaki заняты справочником — выберите другой.»; `taxonomySaveErrorMessage` тоже узнаёт `makers_reference_slug_reserved` (сейчас выдаёт текст про латиницу).
- `isClueIndexable(c)` — опубликована, объяснение ≥ 300 символов, ≥ 1 источник (хвост плана 1: тонкая надпись индексировалась).
- [ ] Тесты (RED) на каждую функцию: значения выше + Review Focus 1–3, 5. Реализация. `pnpm test` зелёный. Коммит.

### Task 3: Запросы и действия: марки

**Files:** Create `lib/queries/admin-reference.ts`, `app/(admin)/admin/marks/actions.ts`; test `tests/unit/marks-actions.test.ts` (Proxy-мок как `journal-actions.test.ts`).

**Produces (queries):** `listAdminMarks({ page, q, maker, country, status, confidence })` → `{ rows: AdminMarkRow[]; total }` (по 50, `makers!inner` для страны, порядок `updated_at desc, id`); `getMarkForEdit(id)` → `AdminMark | null` (с `images`, `sources`, `clues`, `notes`, фабрикой); `listFactoryOptions()`; `listSourceOptions()`; `listClueOptions()`; `listMarkOptions()` (для предмета: id, name_ru, фабрика).

**Produces (actions, все `Promise<ActionState>`):** `saveMark(prev, fd)` (создание → `redirect` на `/admin/marks/<id>/edit`); `publishMark(id)` (`status=published`, `verified_at=now`, `verified_by=user.id`); `setMarkStatus(id, status)`; `deleteMark(id)` (отказ у `published`; файлы через `removeStorageFiles`); `addMarkSource(markId, sourceId, locator, supports)` / `removeMarkSource(markId, sourceId)`; `addMarkClue` / `removeMarkClue`; `addMarkNote(markId, note)` / `deleteMarkNote(id)`; `addMarkImage(markId, path, meta)` (путь `marks/<markId>/`, без `..`; в конец) / `updateMarkImage(id, meta)` / `deleteMarkImage(id)`. Ревалидация — `markPaths`, IndexNow — только у опубликованной.
- [ ] Тесты (RED): нет доступа; не-uuid; 23505 → текст; `deleteMark` опубликованной — отказ без delete; `publishMark` пишет `verified_by`; `addMarkImage` с чужим путём — отказ; лог только `{scope, code}`. Реализация. Коммит.

### Task 4: Экраны марок

**Files:** Create `app/(admin)/admin/marks/{page.tsx,new/page.tsx,[id]/edit/page.tsx}`, `components/admin/reference/{MarkForm,MarkSources,MarkClues,MarkImages,MarkNotes,MarkPublish,MarkFilters}.tsx`; modify `components/admin/AdminNav.tsx` («Марки», «Источники», «Надписи»).

- Список: фильтры (поиск, фабрика, страна, статус, достоверность), ссылка «На проверке» (`?status=review`), колонки: название, фабрика, годы, статус, достоверность, «индексируется» (`isMarkIndexable` — да / почему нет), пагинация `Pagination tone="admin"`.
- Форма марки: поля `markSchema` (цвета и мотивы — флажки из словарей), `key` по `updated_at`, ошибки у полей с фокусом (как `ItemForm`).
- Фото: загрузка `prepareImage` → `uploadPrepared(supabase, "marks/<id>", img)` → `registerUpload(..., (p) => addMarkImage(id, p, meta))`; поля атрибуции; превью `object-contain` на `bg-surface`.
- `MarkPublish`: «Проверено и опубликовать», «На проверку», «В черновик», «Открыть на сайте ↗» у опубликованной.
- [ ] Компонентный тест формы (`tests/unit/mark-form.test.ts`, как `journal-form.test.ts`): ошибка поля → `aria-invalid` и фокус. `pnpm lint`, `pnpm test`. Коммит.

### Task 5: Источники и датирующие надписи

**Files:** Create `app/(admin)/admin/sources/{page.tsx,actions.ts}`, `app/(admin)/admin/clues/{page.tsx,new/page.tsx,[id]/edit/page.tsx,actions.ts}`, `components/admin/reference/{SourceEditor,ClueForm,ClueSources}.tsx`; tests `tests/unit/reference-sources-clues-actions.test.ts`.

**Produces:** `createSource(prev, fd)`, `updateSource(prev, fd)`, `deleteSource(id)` (23503 → «Источник используется (N ссылок) — сначала уберите его из марок, фабрик и надписей.»); `listAdminSources({ page, q })`; `saveClue(prev, fd)`, `setClueStatus(id, status)`, `deleteClue(id)` (отказ у опубликованной), `addClueSource` / `removeClueSource`; `listAdminClues()`, `getClueForEdit(id)`. Ревалидация — `cluePaths` + хаб/sitemap; правка источника — шаблоны марки, фабрики и надписи.
- [ ] Тесты (RED): 23503 с числом; удаление опубликованной надписи — отказ; slug занят. Реализация, экраны. Коммит.

### Task 6: Справочник фабрики

**Files:** Create `app/(admin)/admin/factories/{page.tsx,[id]/page.tsx,actions.ts}`, `components/admin/reference/{FactoryForm,FactoryHistory,FactoryRelations,FactorySources}.tsx`; modify `components/admin/TaxonomyEditor.tsx` (ссылка «Справочник →» у мастера); test `tests/unit/factory-actions.test.ts`.

**Produces:** `saveFactoryReference(prev, fd)` (поля `makerReferenceSchema`; `reference_updated_at = now()`); `saveFactoryHistory(makerId, body)` (upsert `maker_reference_texts`, пустой текст — delete); `addFactoryRelation(fromId, toId, relation, year, note)` / `removeFactoryRelation(id)`; `addFactorySource` / `removeFactorySource`; `listAdminFactories()` (все мастера: справочный статус, число марок, `show_in_store`); `getFactoryForEdit(id)`. Ревалидация — `factoryPaths` (страна старая и новая), `/maker/<slug>`, `/brands`, `/sitemap.xml`.
- [ ] Тесты (RED): страна не из списка — ошибка поля; связь с самим собой — ошибка; пустая история удаляет строку. Реализация, экраны. Коммит.

### Task 7: Предмет — марки и «фото клейма»

**Files:** Modify `app/(admin)/admin/actions.ts` (`setItemMarks(itemId, markIds)`, `updateItemImageShowsMark(id, value)`), `lib/queries/admin.ts` (`getItemForEdit`: `mark_ids`, `images.shows_mark`), `components/admin/ImageUploader.tsx`, страница редактирования предмета; create `components/admin/ItemMarks.tsx`; test `tests/unit/item-marks-actions.test.ts`.

- `setItemMarks` → RPC `set_item_marks`; ревалидация предмета и шаблона марки. `updateItemImageShowsMark` — как `updateItemImageAlt`.
- [ ] Тесты (RED): не-uuid в списке — отказ; RPC вызвана с набором; флажок фото — 0 строк → «Фото не найдено». Реализация. Коммит.

### Task 8: Вебхук и надписи — хвосты плана 1

**Files:** Modify `lib/revalidate/webhook.ts`, `app/(storefront)/marki/priznaki/[slug]/page.tsx`, `lib/queries/marks.ts` (sitemap надписей — только `isClueIndexable`), tests `tests/unit/revalidate-webhook.test.ts`, `tests/unit/sitemap.test.ts`.

- Вебхук: `mark_images`, `mark_sources`, `mark_dating_clues`, `item_marks`, `maker_relations`, `maker_reference_texts`, `maker_sources`, `clue_sources`, `reference_sources` → `/marki`, sitemap и шаблоны фабрики, марки, страны, надписи (без slug).
- Надпись без объяснения ≥ 300 или без источника — `noindex, follow` без canonical и вне sitemap.
- [ ] Тесты (RED), реализация. Коммит.

### Task 9: e2e, документация, выпуск

**Files:** Create `tests/e2e/admin-marks.spec.ts`; modify `CLAUDE.md`, `package.json`.

- [ ] e2e (локальный стек, `loginAsOwner`): фабрика → справочник опубликован → марка создана, источник добавлен, «Проверено и опубликовать» → `/marki/<maker>/<mark>` 200 с H1; марка привязана к предмету → «Клеймо» в карточке предмета; черновик марки — 404 анониму; axe на `/admin/marks`.
- [ ] `pnpm lint`, `pnpm build` (локальный стек), `pnpm test`, `npx supabase test db`, `pnpm exec playwright test --trace off`.
- [ ] CLAUDE.md: §4 (новые файлы), §5–§6 (0031), §8 (надписи), §10 (раздел «Справочник марок»), история `[0.18.0]`; `package.json` 0.18.0. Коммит, пуш в ветку.
