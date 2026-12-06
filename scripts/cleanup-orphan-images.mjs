#!/usr/bin/env node
// Файлы-сироты в bucket item-images: объекты в items/ и journal/, на которые не ссылается
// ни item_images.storage_path, ни journal_posts.cover_path (до 0027 удаление фото в админке
// не удаляло файл). По умолчанию — пробный прогон: только отчёт. Не для CI. Запуск:
//   локально:  SUPABASE_SERVICE_ROLE_KEY=… node --env-file=.env.local scripts/cleanup-orphan-images.mjs
//              … --delete --confirm-host=127.0.0.1:54321
//   боевая БД: NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
//              node scripts/cleanup-orphan-images.mjs [--delete --confirm-host=<хост проекта>]
import { deletionRefusal, findOrphans, parseArgs } from "./orphan-images-lib.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const { remove, confirmHost } = parseArgs(process.argv.slice(2));
const host = new URL(url).host;
// Подтверждение базы проверяется до любых запросов.
const early = deletionRefusal({ remove, host, confirmHost, failed: false, referencedCount: 1 });
if (early) {
  console.error(early);
  process.exit(1);
}

const BUCKET = "item-images";
const PAGE = 1000;
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
console.log(`База: ${host}${remove ? "" : " — пробный прогон, без удаления"}`);

let failed = false;
const fail = (what, detail) => {
  failed = true;
  console.warn(`  сбой: ${what}: ${detail}`);
};

/** Все файлы под prefix (рекурсивно, постранично). Папки у Storage — записи без id. */
async function listTree(prefix, out) {
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(`${url}/storage/v1/object/list/${BUCKET}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prefix, limit: PAGE, offset, sortBy: { column: "name", order: "asc" } }),
    });
    if (!res.ok) return fail(`список ${prefix}`, `${res.status} ${await res.text()}`);
    const entries = await res.json();
    for (const e of entries) {
      const name = `${prefix}/${e.name}`;
      if (e.id === null) await listTree(name, out);
      else out.push({ name, size: e.metadata?.size ?? 0, created_at: e.created_at ?? null });
    }
    if (entries.length < PAGE) return;
  }
}

/** Значения колонки из REST, постранично. */
async function column(table, col, filter = "") {
  const values = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(
      `${url}/rest/v1/${table}?select=${col}${filter}&order=id&limit=${PAGE}&offset=${offset}`,
      { headers },
    );
    if (!res.ok) {
      fail(table, `${res.status} ${await res.text()}`);
      return values;
    }
    const rows = await res.json();
    values.push(...rows.map((r) => r[col]).filter((v) => typeof v === "string"));
    if (rows.length < PAGE) return values;
  }
}

const objects = [];
for (const root of ["items", "journal"]) await listTree(root, objects);
const referenced = [
  ...(await column("item_images", "storage_path")),
  ...(await column("journal_posts", "cover_path", "&cover_path=not.is.null")),
];
const { orphans, totalBytes, skippedFresh } = findOrphans({ objects, referenced, now: Date.now() });
const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);

console.log(`Объектов в items/ и journal/: ${objects.length}; используемых путей в БД: ${referenced.length}`);
console.log(`Сирот: ${orphans.length} (${mb(totalBytes)} МБ); моложе суток, не трогаем: ${skippedFresh}`);
for (const o of orphans.slice(0, 20)) console.log(`  ${o.name}`);
if (orphans.length > 20) console.log(`  … и ещё ${orphans.length - 20}`);

const refusal = deletionRefusal({ remove, host, confirmHost, failed, referencedCount: referenced.length });
if (refusal) {
  console.error(refusal);
  process.exit(1);
}
if (!remove) {
  if (orphans.length > 0) console.log(`Удалить: добавьте --delete --confirm-host=${host}`);
  process.exit(failed ? 1 : 0);
}

let deleted = 0;
for (let i = 0; i < orphans.length; i += 100) {
  const batch = orphans.slice(i, i + 100).map((o) => o.name);
  const res = await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: "DELETE",
    headers,
    body: JSON.stringify({ prefixes: batch }),
  });
  if (!res.ok) {
    fail("удаление", `${res.status} ${await res.text()}`);
    continue;
  }
  const removed = await res.json();
  deleted += Array.isArray(removed) ? removed.length : 0;
  if (!Array.isArray(removed) || removed.length < batch.length) fail("удаление", "удалены не все файлы пачки");
}
console.log(`Удалено: ${deleted} из ${orphans.length}`);
process.exitCode = failed ? 1 : 0;
