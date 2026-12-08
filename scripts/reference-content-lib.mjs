// Конвейер контента справочника марок (план 3): проверка JSON-файлов фактов и сборка идемпотентного SQL.
// Формат файлов и правила — supabase/content/README.md. Чистые функции: их проверяет
// tests/unit/reference-content.test.ts, а scripts/build-reference-content.mjs читает файлы и пишет SQL.
//
// Импорт .ts напрямую: Node 22 снимает типы сам (vocab.ts импортирует из ./types только типы).
import {
  COLORS,
  COMMONS_LICENSES,
  CONFIDENCE,
  MAKER_KINDS,
  MARK_TYPES,
  MOTIFS,
  SOURCE_KINDS,
  SOURCE_RELIABILITY,
  SUPPORTS,
} from "../lib/reference/vocab.ts";
import { countryByCode } from "../lib/reference/countries.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MAX = 100;
const QUOTE_MAX = 300;
/** Порог индексации марки и надписи (isMarkIndexable / isClueIndexable, lib/seo/reference.ts). */
export const MIN_TEXT = 300;
// Управляющие символы C0, кроме \n и \t, — ни в одном тексте справочника.
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;
const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
const isInt = (v) => Number.isInteger(v);
const isSlug = (s) => typeof s === "string" && s.length <= SLUG_MAX && SLUG.test(s);
const isHttp = (s) => typeof s === "string" && /^https?:\/\/[^\s]+$/.test(s);
const thisYear = () => new Date().getFullYear();

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Проверка списка источников файла; возвращает Map key → источник. */
function checkSources(sources, errors) {
  const byKey = new Map();
  if (!Array.isArray(sources)) {
    errors.push("sources: должен быть массив");
    return byKey;
  }
  for (const [i, s] of sources.entries()) {
    const at = `sources[${i}]${s?.key ? ` (${s.key})` : ""}`;
    if (!s || typeof s.key !== "string" || !s.key) {
      errors.push(`${at}: нет key`);
      continue;
    }
    if (byKey.has(s.key)) errors.push(`${at}: key повторяется`);
    byKey.set(s.key, s);
    if (typeof s.title !== "string" || !s.title.trim()) errors.push(`${at}: нет title`);
    if (s.url !== null && s.url !== undefined && !isHttp(s.url)) errors.push(`${at}: url только http(s)`);
    if (!has(SOURCE_KINDS, s.kind)) errors.push(`${at}: kind «${s.kind}» не из словаря`);
    if (!has(SOURCE_RELIABILITY, s.reliability)) errors.push(`${at}: reliability «${s.reliability}» не из словаря`);
    if (s.year !== null && s.year !== undefined && !(isInt(s.year) && s.year > 0 && s.year <= thisYear()))
      errors.push(`${at}: year — целый год`);
    for (const f of ["title", "author", "publisher"]) if (typeof s[f] === "string" && CONTROL.test(s[f])) errors.push(`${at}: управляющие символы в ${f}`);
  }
  return byKey;
}

/** Проверка ссылок на источники (марка, надпись, история). */
function checkLinks(links, byKey, at, errors) {
  if (!Array.isArray(links) || links.length === 0) {
    errors.push(`${at}: нет источников`);
    return [];
  }
  // Один источник можно цитировать несколько раз (разные факты, разные цитаты): генератор склеит ссылки.
  for (const [i, l] of links.entries()) {
    const lat = `${at}.sources[${i}]`;
    if (!l || !byKey.has(l.source)) {
      errors.push(`${lat}: неизвестный источник «${l?.source}»`);
      continue;
    }
    if (!Array.isArray(l.supports) || l.supports.length === 0) errors.push(`${lat}: supports пуст`);
    else for (const s of l.supports) if (!has(SUPPORTS, s)) errors.push(`${lat}: supports «${s}» не из словаря`);
    if (typeof l.quote !== "string" || !l.quote.trim()) errors.push(`${lat}: нет цитаты-основания`);
    else if (l.quote.length > QUOTE_MAX) errors.push(`${lat}: цитата длиннее ${QUOTE_MAX} символов`);
    if (l.locator !== null && l.locator !== undefined && typeof l.locator !== "string") errors.push(`${lat}: locator — строка`);
  }
  return links.filter((l) => l && byKey.has(l.source));
}

/** Годы и достоверность: у годов есть источник, high — ≥ 2 независимых (разные сайты) по годам. */
function checkYearsAndConfidence(row, links, byKey, at, errors, yearKey) {
  if (!has(CONFIDENCE, row.confidence)) errors.push(`${at}: confidence «${row.confidence}» не из словаря`);
  const hasYears = row.year_from !== null && row.year_from !== undefined;
  const hasYearsTo = row.year_to !== null && row.year_to !== undefined;
  if (!hasYears && !hasYearsTo) return;
  const yearLinks = links.filter((l) => Array.isArray(l.supports) && l.supports.includes(yearKey));
  if (yearLinks.length === 0) errors.push(`${at}: годы не подтверждены ни одним источником (supports «${yearKey}»)`);
  if (row.confidence === "high") {
    const origins = new Set(yearLinks.map((l) => hostOf(byKey.get(l.source)?.url) ?? `title:${byKey.get(l.source)?.title}`));
    if (origins.size < 2) errors.push(`${at}: confidence high — нужны ≥ 2 независимых источника по годам (разные сайты)`);
  }
}

function checkYearPair(row, at, errors) {
  for (const f of ["year_from", "year_to"]) {
    const v = row[f];
    if (v !== null && v !== undefined && !(isInt(v) && v > 0 && v <= thisYear())) errors.push(`${at}: ${f} — целый год`);
  }
  if (isInt(row.year_from) && isInt(row.year_to) && row.year_from > row.year_to) errors.push(`${at}: year_from > year_to`);
}

function checkText(row, fields, at, errors) {
  for (const f of fields) {
    const v = row[f];
    if (v === null || v === undefined) continue;
    if (typeof v !== "string") errors.push(`${at}: ${f} — строка или null`);
    else if (CONTROL.test(v)) errors.push(`${at}: управляющие символы в ${f}`);
  }
}

const MARK_TEXTS = [
  "outside_active_years", "name_ru", "inscription_text", "inscription_translation_ru", "inscription_translit", "period_text",
  "placement_ru", "description_ru", "dating_ru", "fakes_ru", "confusions_ru", "notes_ru", "verification",
];

/**
 * Проверка файла фабрики. `clueSlugs` — slug надписей из clues.json (если передан, ссылки марок сверяются).
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validateMakerFile(data, { clueSlugs } = {}) {
  const errors = [];
  const warnings = [];
  const m = data?.maker;
  if (!m || typeof m !== "object") return { errors: ["maker: нет объекта фабрики"], warnings };
  if (!isSlug(m.slug)) errors.push(`maker.slug «${m.slug}»: только латиница, цифры и дефисы`);
  if (["strana", "priznaki"].includes(m.slug)) errors.push(`maker.slug «${m.slug}» зарезервирован`);
  if (typeof m.name_ru !== "string" || !m.name_ru.trim()) errors.push("maker.name_ru: пусто");
  if (!has(MAKER_KINDS, m.kind)) errors.push(`maker.kind «${m.kind}» не из словаря`);
  if (m.country_code !== null && m.country_code !== undefined && !countryByCode(m.country_code))
    errors.push(`maker.country_code «${m.country_code}» нет в lib/reference/countries.ts`);
  checkYearPair({ year_from: m.active_from, year_to: m.active_to }, "maker (active_from/active_to)", errors);
  checkText(m, ["name_ru", "name_original", "city"], "maker", errors);

  const byKey = checkSources(data.sources, errors);
  if (data.history_ru !== null && data.history_ru !== undefined) {
    checkText(data, ["history_ru"], "history_ru", errors);
    checkLinks(data.history_sources, byKey, "history", errors);
  }

  const marks = Array.isArray(data.marks) ? data.marks : [];
  if (!Array.isArray(data.marks)) errors.push("marks: должен быть массив");
  const slugs = new Set();
  const lifeTo = m.active_to ?? thisYear();
  for (const [i, k] of marks.entries()) {
    const at = `marks[${i}]${k?.slug ? ` (${k.slug})` : ""}`;
    if (!k || typeof k !== "object") {
      errors.push(`${at}: не объект`);
      continue;
    }
    if (!isSlug(k.slug)) errors.push(`${at}: slug — только латиница, цифры и дефисы`);
    else if (slugs.has(k.slug)) errors.push(`${at}: slug повторяется`);
    slugs.add(k.slug);
    if (typeof k.name_ru !== "string" || !k.name_ru.trim()) errors.push(`${at}: нет name_ru`);
    if (k.mark_type !== null && k.mark_type !== undefined && !has(MARK_TYPES, k.mark_type))
      errors.push(`${at}: mark_type «${k.mark_type}» не из словаря`);
    for (const c of k.colors ?? []) if (!has(COLORS, c)) errors.push(`${at}: цвет «${c}» не из словаря`);
    for (const c of k.motifs ?? []) if (!has(MOTIFS, c)) errors.push(`${at}: мотив «${c}» не из словаря`);
    if (k.is_approximate !== undefined && typeof k.is_approximate !== "boolean") errors.push(`${at}: is_approximate — true/false`);
    if (k.sort_order !== undefined && !isInt(k.sort_order)) errors.push(`${at}: sort_order — целое`);
    checkText(k, MARK_TEXTS, at, errors);
    checkYearPair(k, at, errors);
    // Марка предшественника или марка, которую ставили после продажи фабрики, — только с объяснением.
    const outside = k.outside_active_years;
    if (outside !== undefined && outside !== null && (typeof outside !== "string" || !outside.trim()))
      errors.push(`${at}: outside_active_years — объяснение, почему годы вне жизни фабрики`);
    const explained = typeof outside === "string" && outside.trim().length > 0;
    if (!explained && isInt(k.year_from) && isInt(m.active_from) && k.year_from < m.active_from)
      errors.push(`${at}: year_from ${k.year_from} раньше основания фабрики (${m.active_from})`);
    if (!explained && isInt(k.year_to) && k.year_to > lifeTo)
      errors.push(`${at}: year_to ${k.year_to} позже закрытия фабрики (${lifeTo})`);
    const links = checkLinks(k.sources, byKey, at, errors);
    checkYearsAndConfidence(k, links, byKey, at, errors, "years");
    for (const c of k.clues ?? []) {
      if (!isSlug(c)) errors.push(`${at}: надпись «${c}» — не slug`);
      else if (clueSlugs && !clueSlugs.has(c)) errors.push(`${at}: надписи «${c}» нет в clues.json`);
    }
    const len = typeof k.description_ru === "string" ? k.description_ru.trim().length : 0;
    if (len < MIN_TEXT) warnings.push(`${at}: описание ${len} < ${MIN_TEXT} символов — марка будет закрыта от индекса`);
  }

  for (const [i, c] of (data.commons_candidates ?? []).entries()) {
    const at = `commons_candidates[${i}]`;
    if (!slugs.has(c?.mark_slug)) errors.push(`${at}: нет марки «${c?.mark_slug}»`);
    if (typeof c?.file_page_url !== "string" || !c.file_page_url.startsWith("https://commons.wikimedia.org/wiki/File:"))
      errors.push(`${at}: file_page_url — страница файла на commons.wikimedia.org`);
    if (!COMMONS_LICENSES.includes(c?.license)) errors.push(`${at}: лицензия «${c?.license}» не из свободных (${COMMONS_LICENSES.join(", ")})`);
    if (typeof c?.author !== "string" || !c.author.trim()) errors.push(`${at}: нет автора`);
  }
  return { errors, warnings };
}

/** Проверка clues.json. @returns {{ errors: string[], warnings: string[] }} */
export function validateCluesFile(data) {
  const errors = [];
  const warnings = [];
  const byKey = checkSources(data?.sources, errors);
  const slugs = new Set();
  for (const [i, c] of (Array.isArray(data?.clues) ? data.clues : []).entries()) {
    const at = `clues[${i}]${c?.slug ? ` (${c.slug})` : ""}`;
    if (!isSlug(c?.slug)) errors.push(`${at}: slug — только латиница, цифры и дефисы`);
    else if (slugs.has(c.slug)) errors.push(`${at}: slug повторяется`);
    slugs.add(c?.slug);
    if (typeof c?.phrase !== "string" || !c.phrase.trim()) errors.push(`${at}: нет phrase`);
    if (c?.sort_order !== undefined && !isInt(c.sort_order)) errors.push(`${at}: sort_order — целое`);
    checkText(c ?? {}, ["phrase", "explanation_ru", "verification"], at, errors);
    checkYearPair(c ?? {}, at, errors);
    const links = checkLinks(c?.sources, byKey, at, errors);
    checkYearsAndConfidence(c ?? {}, links, byKey, at, errors, "dating");
    const len = typeof c?.explanation_ru === "string" ? c.explanation_ru.trim().length : 0;
    if (len < MIN_TEXT) warnings.push(`${at}: объяснение ${len} < ${MIN_TEXT} символов — надпись будет закрыта от индекса`);
  }
  if (!Array.isArray(data?.clues)) errors.push("clues: должен быть массив");
  return { errors, warnings };
}

// --- SQL -------------------------------------------------------------------------------------------

/** Литерал SQL: строка в одинарных кавычках (standard_conforming_strings), число, null, text[]. */
export function sqlLiteral(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("sqlLiteral: не число");
    return String(v);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)) return v.length ? `array[${v.map(sqlLiteral).join(", ")}]::text[]` : "'{}'::text[]";
  const s = String(v);
  if (s.includes("\u0000")) throw new Error("sqlLiteral: NUL в строке");
  return `'${s.replace(/'/g, "''")}'`;
}
const L = sqlLiteral;

/** id источника справочника: по url, а без url — по названию. */
function sourceIdExpr(s) {
  return s.url
    ? `(select id from reference_sources where url = ${L(s.url)} order by created_at, id limit 1)`
    : `(select id from reference_sources where url is null and title = ${L(s.title)} order by created_at, id limit 1)`;
}

function insertSources(sources) {
  return (sources ?? []).map((s) => {
    const exists = s.url
      ? `select 1 from reference_sources where url = ${L(s.url)}`
      : `select 1 from reference_sources where url is null and title = ${L(s.title)}`;
    return (
      `insert into reference_sources (title, author, year, publisher, url, kind, reliability)\n` +
      `select ${L(s.title)}, ${L(s.author ?? null)}, ${L(s.year ?? null)}, ${L(s.publisher ?? null)}, ${L(s.url ?? null)}, ` +
      `${L(s.kind)}::source_kind, ${L(s.reliability)}::source_reliability\n` +
      `where not exists (${exists});`
    );
  });
}

/**
 * Запись и её связи — одним оператором: связи читают только `returning` вставки. Если запись уже есть
 * (on conflict do nothing ничего не вернул), связи не пишутся: источник, надпись или заметку, которые
 * владелец убрал в админке, повторный прогон не вернёт. Новые связи у существующей записи добавляют в админке.
 * @param {string} head вставка записи, кончается на «on conflict (…) do nothing»
 * @param {string} returning что возвращает вставка (id или maker_id)
 * @param {string[]} links вставки связей, читают `ins`
 */
function insertWithLinks(head, returning, links) {
  if (!links.length) return `${head};`;
  const ctes = [`ins as (\n${head}\nreturning ${returning})`, ...links.slice(0, -1).map((l, i) => `l${i + 1} as (\n${l}\n)`)];
  return `with ${ctes.join(",\n")}\n${links.at(-1)};`;
}

/** Связи с источниками для только что вставленной записи (`ins`), одной вставкой. */
function sourceLinks(table, fk, idCol, links, byKey) {
  const merged = mergeLinks(links);
  if (!merged.length) return [];
  const rows = merged
    .map((l) => `(${sourceIdExpr(byKey.get(l.source))}, ${L(l.locator ?? null)}, ${L(l.supports)})`)
    .join(",\n  ");
  return [
    `insert into ${table} (${fk}, source_id, locator, supports)\n` +
      `select ins.${idCol}, v.source_id, v.locator::text, v.supports::text[]\n` +
      `from ins cross join (values\n  ${rows}\n) as v (source_id, locator, supports)\n` +
      `on conflict (${fk}, source_id) do nothing`,
  ];
}

/** Ссылки на один источник — одна строка связки: supports объединяются, места — через «; ». */
export function mergeLinks(links) {
  const out = new Map();
  for (const l of links ?? []) {
    const cur = out.get(l.source);
    if (!cur) {
      out.set(l.source, { source: l.source, locator: l.locator || null, supports: [...(l.supports ?? [])] });
      continue;
    }
    for (const s of l.supports ?? []) if (!cur.supports.includes(s)) cur.supports.push(s);
    if (l.locator && !(cur.locator ?? "").split("; ").includes(l.locator))
      cur.locator = cur.locator ? `${cur.locator}; ${l.locator}` : l.locator;
  }
  return [...out.values()];
}

function privateNote(k, byKey) {
  const lines = ["Основания фактов (конвейер контента, план 3):"];
  for (const l of k.sources ?? []) {
    const s = byKey.get(l.source);
    lines.push(`— ${s?.title ?? l.source}${l.locator ? `, ${l.locator}` : ""} [${(l.supports ?? []).join(", ")}]: «${l.quote}»`);
  }
  if (k.outside_active_years) lines.push("", `Годы вне жизни фабрики: ${k.outside_active_years}`);
  if (k.verification) lines.push("", `Проверка: ${k.verification}`);
  return lines.join("\n");
}

function makerSql(data) {
  const m = data.maker;
  const byKey = new Map((data.sources ?? []).map((s) => [s.key, s]));
  const maker = `(select id from makers where slug = ${L(m.slug)})`;
  const out = [`-- Фабрика ${m.slug}`];
  // Новая фабрика (KPM и т. п.): только справочник, в галерее не показывается.
  out.push(
    `insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)\n` +
      `values (${L(m.slug)}, ${L(m.name_ru)}, ${L(m.kind)}::maker_kind, ${L(m.name_original ?? null)}, ${L(m.country_code ?? null)}, ` +
      `${L(m.city ?? null)}, ${L(m.active_from ?? null)}, ${L(m.active_to ?? null)}, false)\n` +
      `on conflict (slug) do nothing;`,
  );
  // Существующая фабрика: заполняем только пустые справочные поля, правки владельца не трогаем.
  const fill = [];
  for (const f of ["name_original", "country_code", "city", "active_from", "active_to"]) {
    if (m[f] !== null && m[f] !== undefined) fill.push(`${f} = coalesce(${f}, ${L(m[f])})`);
  }
  if (fill.length) out.push(`update makers set ${fill.join(", ")} where slug = ${L(m.slug)};`);
  out.push(...insertSources(data.sources));
  if (data.history_ru) {
    out.push(
      insertWithLinks(
        `insert into maker_reference_texts (maker_id, body_ru) select ${maker}, ${L(data.history_ru)}\n` +
          `where ${maker} is not null on conflict (maker_id) do nothing`,
        "maker_id",
        sourceLinks("maker_sources", "maker_id", "maker_id", data.history_sources, byKey),
      ),
    );
  }
  for (const k of data.marks ?? []) {
    out.push(`-- Марка ${m.slug}/${k.slug}`);
    const links = sourceLinks("mark_sources", "mark_id", "id", k.sources, byKey);
    if (k.clues?.length) {
      links.push(
        `insert into mark_dating_clues (mark_id, clue_id)\n` +
          `select ins.id, c.id from ins cross join dating_clues c where c.slug = any(${L(k.clues)})\n` +
          `on conflict (mark_id, clue_id) do nothing`,
      );
    }
    links.push(`insert into mark_private_notes (mark_id, note) select ins.id, ${L(privateNote(k, byKey))} from ins`);
    out.push(
      insertWithLinks(
        `insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,\n` +
          `  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,\n` +
          `  fakes_ru, confusions_ru, notes_ru, sort_order, status)\n` +
          `select ${maker}, ${L(k.slug)}, ${L(k.name_ru)}, ${L(k.inscription_text ?? null)}, ${L(k.inscription_translation_ru ?? null)}, ` +
          `${L(k.inscription_translit ?? null)}, ${k.mark_type ? `${L(k.mark_type)}::mark_type` : "null"},\n` +
          `  ${L(k.colors ?? [])}, ${L(k.motifs ?? [])}, ${L(k.year_from ?? null)}, ${L(k.year_to ?? null)}, ${L(k.period_text ?? null)}, ` +
          `${L(k.is_approximate ?? false)}, ${L(k.confidence)}::confidence_level,\n` +
          `  ${L(k.placement_ru ?? null)}, ${L(k.description_ru ?? null)}, ${L(k.dating_ru ?? null)}, ${L(k.fakes_ru ?? null)}, ` +
          `${L(k.confusions_ru ?? null)}, ${L(k.notes_ru ?? null)}, ${L(k.sort_order ?? 0)}, 'review'::reference_status\n` +
          `on conflict (maker_id, slug) do nothing`,
        "id",
        links,
      ),
    );
  }
  return out.join("\n\n");
}

function cluesSql(data) {
  const byKey = new Map((data.sources ?? []).map((s) => [s.key, s]));
  const out = ["-- Датирующие надписи", ...insertSources(data.sources)];
  for (const c of data.clues ?? []) {
    out.push(
      insertWithLinks(
        `insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)\n` +
          `values (${L(c.slug)}, ${L(c.phrase)}, ${L(c.year_from ?? null)}, ${L(c.year_to ?? null)}, ${L(c.explanation_ru ?? null)}, ` +
          `${L(c.confidence)}::confidence_level, ${L(c.sort_order ?? 0)}, 'review'::reference_status)\n` +
          `on conflict (slug) do nothing`,
        "id",
        sourceLinks("clue_sources", "clue_id", "id", c.sources, byKey),
      ),
    );
  }
  return out.join("\n\n");
}

/**
 * Весь контент — одной транзакцией: сначала надписи (на них ссылаются марки), затем фабрики.
 * Только insert … on conflict do nothing и coalesce для пустых полей фабрики: правки владельца целы,
 * всё новое — со статусом review, reference_status фабрик не меняется.
 * @param {{ makers: { file: string, data: object }[], clues: object | null }} content
 */
export function buildSql({ makers, clues }) {
  const parts = ["begin;", "set local lock_timeout = '5s';"];
  if (clues && (clues.clues?.length || clues.sources?.length)) parts.push(cluesSql(clues));
  for (const { file, data } of makers) parts.push(`-- ==== ${file}`, makerSql(data));
  parts.push("commit;");
  return parts.join("\n\n") + "\n";
}

// --- Словарь (/slovar, 0032) ------------------------------------------------------------------------

const SHORT_DEF_MAX = 300;

/**
 * Файл терминов словаря: supabase/content/glossary.json. Материал и техника — slug справочников
 * каталога (lookups), related — slug терминов этого же файла.
 * @param {object} data
 * @param {{ materials?: Set<string>, techniques?: Set<string> }} lookups
 */
export function validateGlossaryFile(data, { materials = new Set(), techniques = new Set() } = {}) {
  const errors = [];
  const warnings = [];
  const byKey = checkSources(data?.sources, errors);
  const terms = Array.isArray(data?.terms) ? data.terms : [];
  if (!Array.isArray(data?.terms)) errors.push("terms: должен быть массив");
  const all = new Set(terms.map((t) => t?.slug));
  const slugs = new Set();
  for (const [i, t] of terms.entries()) {
    const at = `terms[${i}]${t?.slug ? ` (${t.slug})` : ""}`;
    if (!isSlug(t?.slug)) errors.push(`${at}: slug — только латиница, цифры и дефисы`);
    else if (slugs.has(t.slug)) errors.push(`${at}: slug повторяется`);
    slugs.add(t?.slug);
    if (typeof t?.term_ru !== "string" || !t.term_ru.trim()) errors.push(`${at}: нет term_ru`);
    checkText(t ?? {}, ["term_ru", "term_original", "short_def_ru", "body_ru", "verification"], at, errors);
    if (typeof t?.short_def_ru === "string" && t.short_def_ru.length > SHORT_DEF_MAX)
      errors.push(`${at}: short_def_ru длиннее ${SHORT_DEF_MAX} символов`);
    if (t?.material_slug != null && !materials.has(t.material_slug)) errors.push(`${at}: материал «${t.material_slug}» не из справочника`);
    if (t?.technique_slug != null && !techniques.has(t.technique_slug)) errors.push(`${at}: техника «${t.technique_slug}» не из справочника`);
    if (t?.sort_order !== undefined && !isInt(t.sort_order)) errors.push(`${at}: sort_order — целое`);
    for (const r of Array.isArray(t?.related) ? t.related : []) if (!all.has(r)) errors.push(`${at}: related «${r}» — нет такого термина`);
    checkLinks(t?.sources, byKey, at, errors);
    const len = typeof t?.body_ru === "string" ? t.body_ru.trim().length : 0;
    if (len < MIN_TEXT) warnings.push(`${at}: текст ${len} < ${MIN_TEXT} символов — термин будет закрыт от индекса`);
  }
  return { errors, warnings };
}

/** SQL словаря: только вставки со статусом review; правки владельца (и убранные им источники) не перетираются. */
export function buildGlossarySql(data) {
  const byKey = new Map((data.sources ?? []).map((s) => [s.key, s]));
  const out = ["begin;", "set local lock_timeout = '5s';", "-- Словарь", ...insertSources(data.sources)];
  for (const t of data.terms ?? []) {
    const material = t.material_slug ? `(select id from materials where slug = ${L(t.material_slug)})` : "null";
    const technique = t.technique_slug ? `(select id from techniques where slug = ${L(t.technique_slug)})` : "null";
    out.push(
      insertWithLinks(
        `insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)\n` +
          `values (${L(t.slug)}, ${L(t.term_ru)}, ${L(t.term_original ?? null)}, ${L(t.short_def_ru ?? null)}, ${L(t.body_ru ?? null)}, ` +
          `${material}, ${technique}, ${L(t.sort_order ?? 0)}, 'review'::reference_status)\n` +
          `on conflict (slug) do nothing`,
        "id",
        sourceLinks("glossary_sources", "term_id", "id", t.sources, byKey),
      ),
    );
  }
  out.push("commit;");
  return out.join("\n\n") + "\n";
}
