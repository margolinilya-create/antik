# Контент справочника марок (план 3)

Факты справочника хранятся как JSON-файлы в репозитории. `scripts/build-reference-content.mjs` проверяет их
валидатором (`scripts/reference-content-lib.mjs`) и собирает идемпотентный SQL в
`supabase/content/build/reference-content.sql`. Проверяй импорт на локальном стенде.
Для рабочего каталога нужен отдельный согласованный импорт в PostgreSQL на REG.RU
по [правилам работы с БД](../../docs/plans/2026-12-16-reg-ru.md#изменения-базы-и-служб).
Старая облачная база в Supabase MCP с рабочей галереей не синхронизируется.

Правила, которые нельзя нарушать (CLAUDE.md §2.4, спека `docs/specs/2026-12-07-porcelain-marks-reference-design.md`):

- **У каждого факта есть источник.** Это URL, место в источнике (`locator`) и короткая дословная цитата-основание
  (`quote`, не длиннее 300 символов). Цитата нужна для проверки: генератор кладёт её в приватную заметку
  марки, а на сайт она не попадает.
- **Тексты — своими словами.** Никаких переводов и пересказов чужих статей абзацами. Нет основания — поле пустое.
- **Всё уходит со статусом `review`.** Публикует только владелец, в админке. Генератор ничего не публикует,
  `reference_status` фабрики не трогает.
- **Правки владельца не перетираются.** Строки, которые уже есть, генератор пропускает (`on conflict do nothing`).
  Пустые справочные поля фабрики заполняет, заполненные не трогает.
- **Связи пишутся только вместе с новой записью.** Источники, надписи и приватная заметка марки (так же
  источники надписи, истории фабрики и термина) вставляются в одном операторе с самой записью и только если
  она вставлена сейчас. Источник, который владелец убрал в админке, повторный прогон не вернёт; источник,
  добавленный в JSON к уже загруженной записи, тоже не появится — его добавляют в админке.

## Файлы

```
supabase/content/marks/<страна>/<slug-фабрики>.json   фабрика и её марки
supabase/content/clues.json                            датирующие надписи
supabase/content/build/reference-content.sql           собранный SQL (генерируется, в git)
```

## Фабрика: `marks/<страна>/<slug>.json`

```jsonc
{
  "maker": {
    "slug": "meissen",                 // строка makers.slug; если её нет — генератор создаст (show_in_store=false)
    "name_ru": "Мейсенская фарфоровая мануфактура",
    "name_original": "Staatliche Porzellan-Manufaktur Meissen",
    "kind": "factory",                 // factory | decorator | retailer | reign
    "country_code": "DE",              // из lib/reference/countries.ts
    "city": "Мейсен",
    "active_from": 1710,
    "active_to": null                  // null — работает
  },
  "history_ru": "## Основание\nАбзац…",   // RichText (CLAUDE.md §8), своими словами; может быть null
  "history_sources": [ { "source": "met", "locator": "…", "supports": ["history"], "quote": "…" } ],
  "sources": [
    {
      "key": "met",                    // ключ внутри файла; в БД источник ищется по url (или title без url)
      "title": "…", "author": null, "year": null, "publisher": "The Metropolitan Museum of Art",
      "url": "https://…",
      "kind": "museum",                // museum | book | article | archive | web
      "reliability": "authoritative"   // primary | authoritative | secondary
    }
  ],
  "marks": [
    {
      "slug": "mechi-s-tochkoy-1763-1774",
      "name_ru": "Скрещённые мечи с точкой",
      "inscription_text": null, "inscription_translation_ru": null, "inscription_translit": null,
      "mark_type": "underglaze",       // overglaze_print | underglaze | stamp | impressed | incised | handwritten | decal
      "colors": ["cobalt"],            // ключи COLORS из lib/reference/vocab.ts
      "motifs": ["crossed_swords"],    // ключи MOTIFS из lib/reference/vocab.ts
      "year_from": 1763, "year_to": 1774, "is_approximate": false, "period_text": "«точечный период»",
      "confidence": "high",            // high — ≥ 2 независимых источника согласны по годам; medium — один надёжный; low — расходятся
      "placement_ru": "…", "description_ru": "… ≥ 300 символов …", "dating_ru": "…",
      "fakes_ru": null, "confusions_ru": null, "notes_ru": "расхождения источников, если есть",
      "sort_order": 10,
      "sources": [ { "source": "met", "locator": "…", "supports": ["years", "description"], "quote": "…" } ],
      "clues": ["made-in-germany"],    // slug датирующих надписей из clues.json
      "verification": "…",             // вывод проверяющего прохода — в приватную заметку
      "outside_active_years": null     // годы вне жизни фабрики — только с объяснением (тоже в заметку)
    }
  ],
  "commons_candidates": [              // фото для владельца; генератор их не загружает
    { "mark_slug": "…", "file_page_url": "https://commons.wikimedia.org/wiki/File:…", "author": "…",
      "license": "CC BY-SA 4.0", "license_url": "https://…" }
  ]
}
```

Правила валидатора сверх формы полей:

- годы марки — в пределах жизни фабрики; выходят за них — только с непустым `outside_active_years`
  (марки предшественника, ранний период под другим владельцем);
- `confidence: "high"` — не меньше двух источников с `supports` по годам (`years` у марки, `dating` у
  надписи) на **разных** сайтах;
- один источник можно указать у марки несколько раз (разные места): генератор склеивает ссылки —
  `supports` объединяются, места идут через «; ».

## Датирующие надписи: `clues.json`

```jsonc
{
  "sources": [ /* как выше */ ],
  "clues": [
    {
      "slug": "made-in-germany", "phrase": "Made in Germany",
      "year_from": 1887, "year_to": null, "confidence": "high",
      "explanation_ru": "… ≥ 300 символов, своими словами …",
      "sort_order": 10,
      "sources": [ { "source": "…", "locator": "…", "supports": ["dating"], "quote": "…" } ],
      "verification": "…"
    }
  ]
}
```

## Сборка

```
node scripts/build-reference-content.mjs            проверить файлы и собрать SQL
node scripts/build-reference-content.mjs --check    только проверить (CI, юнит-тест)
docker exec -i supabase_db_antik psql -U postgres -v ON_ERROR_STOP=1 < supabase/content/build/reference-content.sql
```

## Словарь: `glossary.json` (план 4, `/slovar`)

```jsonc
{
  "sources": [ /* как выше */ ],
  "terms": [
    {
      "slug": "biskvit", "term_ru": "Бисквит", "term_original": "biscuit",
      "short_def_ru": "одно предложение, до 300 символов",
      "body_ru": "… ≥ 300 символов, своими словами, RichText …",   // короче — термин закрыт от индекса
      "material_slug": "farfor",        // slug из materials (сверяется со снимком supabase/seed.test.sql) или null
      "technique_slug": null,           // slug из techniques или null
      "sort_order": 0,
      "sources": [ { "source": "…", "locator": "…", "supports": ["definition", "identification"], "quote": "…" } ],
      "related": ["glazur"],            // slug других терминов файла
      "verification": "…"               // вывод проверяющего прохода
    }
  ]
}
```

Собирается в отдельный `supabase/content/build/glossary-content.sql`: только вставки со статусом `review`
(`on conflict do nothing`). Своей таблицы приватных заметок у словаря нет — цитаты-основания и вывод
проверки остаются в этом файле репозитория.
