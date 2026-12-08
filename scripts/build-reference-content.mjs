#!/usr/bin/env node
// Сборка контента справочника марок (план 3): проверяет supabase/content/**/*.json и пишет
// идемпотентный SQL в supabase/content/build/reference-content.sql. Формат — supabase/content/README.md.
//
//   node scripts/build-reference-content.mjs           проверить и собрать SQL
//   node scripts/build-reference-content.mjs --check   только проверить (ошибка — код выхода 1)
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildGlossarySql,
  buildSql,
  validateCluesFile,
  validateGlossaryFile,
  validateMakerFile,
} from "./reference-content-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = join(ROOT, "supabase/content");
const OUT = join(CONTENT, "build/reference-content.sql");
const GLOSSARY_OUT = join(CONTENT, "build/glossary-content.sql");
const checkOnly = process.argv.includes("--check");

const jsonFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .sort()
        .flatMap((n) => {
          const p = join(dir, n);
          return statSync(p).isDirectory() ? jsonFiles(p) : n.endsWith(".json") ? [p] : [];
        })
    : [];

let failed = false;
const report = (file, { errors, warnings }) => {
  for (const w of warnings) console.warn(`предупреждение ${file}: ${w}`);
  for (const e of errors) console.error(`ошибка ${file}: ${e}`);
  if (errors.length) failed = true;
};
const read = (p) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    console.error(`ошибка ${relative(ROOT, p)}: не JSON (${e.message})`);
    failed = true;
    return null;
  }
};

const cluesPath = join(CONTENT, "clues.json");
const clues = existsSync(cluesPath) ? read(cluesPath) : null;
if (clues) report("clues.json", validateCluesFile(clues));
const clueSlugs = new Set((clues?.clues ?? []).map((c) => c.slug));

const makers = [];
const makerSlugs = new Set();
for (const p of jsonFiles(join(CONTENT, "marks"))) {
  const file = relative(CONTENT, p);
  const data = read(p);
  if (!data) continue;
  report(file, validateMakerFile(data, { clueSlugs }));
  if (makerSlugs.has(data.maker?.slug)) report(file, { errors: [`фабрика «${data.maker.slug}» уже описана в другом файле`], warnings: [] });
  makerSlugs.add(data.maker?.slug);
  makers.push({ file, data });
}

// Словарь: материал и техника термина — slug справочников каталога из публичного снимка витрины.
const seed = readFileSync(join(ROOT, "supabase/seed.test.sql"), "utf8");
const slugsOf = (table) =>
  new Set([...seed.matchAll(new RegExp(`insert into ${table} \\([^)]*\\) values \\('[^']*', '([a-z0-9-]+)'`, "g"))].map((m) => m[1]));
const glossaryPath = join(CONTENT, "glossary.json");
const glossary = existsSync(glossaryPath) ? read(glossaryPath) : null;
if (glossary)
  report("glossary.json", validateGlossaryFile(glossary, { materials: slugsOf("materials"), techniques: slugsOf("techniques") }));

if (failed) {
  console.error("Контент не прошёл проверку — SQL не собран.");
  process.exit(1);
}
const marks = makers.reduce((n, m) => n + (m.data.marks?.length ?? 0), 0);
console.log(`Проверено: фабрик ${makers.length}, марок ${marks}, надписей ${clueSlugs.size}, терминов словаря ${glossary?.terms?.length ?? 0}.`);
if (!checkOnly) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, `-- Сгенерировано scripts/build-reference-content.mjs — не править руками.\n${buildSql({ makers, clues })}`);
  console.log(`SQL: ${relative(ROOT, OUT)}`);
  if (glossary) {
    writeFileSync(GLOSSARY_OUT, `-- Сгенерировано scripts/build-reference-content.mjs — не править руками.\n${buildGlossarySql(glossary)}`);
    console.log(`SQL словаря: ${relative(ROOT, GLOSSARY_OUT)}`);
  }
}
