#!/usr/bin/env node
// Снимок ПУБЛИЧНЫХ данных витрины в supabase/seed.test.sql для локального стека и CI.
// Ходит в REST под anon-ключом: RLS отдаёт ровно то, что и так видно на сайте
// (справочники, опубликованные предметы и фото, журнал, отзывы). Заявки,
// подписчики и профили anon недоступны по построению — ПДн в снимок не попадут.
// Запуск: node --env-file=.env.production scripts/dump-fixtures.mjs
import { writeFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error("Нужны NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

// Родители раньше детей (FK).
const TABLES = [
  "categories", "eras", "materials", "techniques", "makers",
  "items", "item_images", "item_materials", "item_techniques",
  "journal_posts", "testimonials",
];
// Вычисляемые колонки и ссылки на чужих пользователей auth.
const SKIP = { items: ["search_tsv", "created_by"], journal_posts: ["search_tsv"] };

const lit = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return String(v);
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return `'${s.replaceAll("'", "''")}'`;
};

async function fetchAll(table) {
  const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  if (rows.length >= 1000) throw new Error(`${table}: ≥1000 строк — добавьте постраничную выгрузку`);
  return rows;
}

const out = [
  "-- СГЕНЕРИРОВАНО scripts/dump-fixtures.mjs — не править руками.",
  "-- Публичные данные витрины для локального Supabase и CI. Цены «по запросу» обнулены.",
  "do $$ begin if exists (select 1 from auth.users) then raise exception 'seed.test.sql: только для пустой локальной БД (в auth.users уже есть пользователи)'; end if; end $$;",
  `truncate ${TABLES.join(", ")} restart identity cascade;`,
  "",
];
for (const table of TABLES) {
  let rows = await fetchAll(table);
  if (table === "items") rows = rows.map((r) => (r.price_on_request ? { ...r, price: null } : r));
  if (table === "categories") rows.sort((a, b) => Number(Boolean(a.parent_id)) - Number(Boolean(b.parent_id)));
  const skip = SKIP[table] ?? [];
  for (const row of rows) {
    const cols = Object.keys(row).filter((c) => !skip.includes(c));
    out.push(`insert into ${table} (${cols.join(", ")}) values (${cols.map((c) => lit(row[c])).join(", ")});`);
  }
  out.push("");
  console.log(`${table}: ${rows.length}`);
}
writeFileSync("supabase/seed.test.sql", out.join("\n"));
