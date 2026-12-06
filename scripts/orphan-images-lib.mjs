// Чистая логика поиска файлов-сирот в bucket item-images (scripts/cleanup-orphan-images.mjs).
// Каждое правило безопасности покрыто tests/unit/orphan-images.test.ts.

/** Свежий объект — не сирота: браузер уже загрузил файл, а действие админки ещё регистрирует строку. */
export const MIN_ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;

/** Скрипт трогает только папки фото предметов и обложек журнала. */
const MANAGED = /^(items|journal)\/[^/]+\/[^/]+$/;

export function isManagedPath(name) {
  return typeof name === "string" && MANAGED.test(name) && !name.split("/").includes("..");
}

/** По умолчанию — пробный прогон; удаление только с --delete (и без --dry-run). */
export function parseArgs(argv) {
  const value = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
  return {
    remove: argv.includes("--delete") && !argv.includes("--dry-run"),
    confirmHost: value("confirm-host"),
  };
}

/**
 * Сироты: объекты в items/ и journal/ старше суток, на которые не ссылается ни
 * item_images.storage_path, ни journal_posts.cover_path.
 * objects: [{ name, size, created_at }], referenced: пути из БД.
 */
export function findOrphans({ objects, referenced, now }) {
  const refs = new Set(referenced);
  const orphans = [];
  let skippedFresh = 0;
  for (const o of objects) {
    if (!isManagedPath(o.name) || refs.has(o.name)) continue;
    const created = Date.parse(o.created_at ?? "");
    if (!Number.isFinite(created) || now - created < MIN_ORPHAN_AGE_MS) {
      skippedFresh++;
      continue;
    }
    orphans.push(o);
  }
  const totalBytes = orphans.reduce((sum, o) => sum + (Number(o.size) || 0), 0);
  return { orphans, totalBytes, skippedFresh };
}

/**
 * Все строки постранично. fetchPage(offset, limit) → { rows, total }; total — из Content-Range
 * (Prefer: count=exact) или null, если сервер его не даёт (Storage list).
 * Короткая страница — не конец: сервер может урезать её (max_rows у PostgREST), поэтому читаем до
 * пустой страницы и сдвигаемся на число полученных строк. Собрано не столько, сколько сказал
 * сервер, — ошибка: усечённый набор используемых путей превратил бы живые файлы в «сирот».
 */
export async function collectPages(fetchPage, pageSize) {
  const all = [];
  let total = null;
  for (;;) {
    const page = await fetchPage(all.length, pageSize);
    if (page.total !== null && page.total !== undefined) total = page.total;
    if (page.rows.length === 0) break;
    all.push(...page.rows);
  }
  if (total !== null && all.length !== total) throw new Error(`получено ${all.length} из ${total} строк`);
  return all;
}

// Content-Range «0-999/1342» → 1342; «*/0» → 0; без числа → null.
export function contentRangeTotal(header) {
  const m = /\/(\d+)$/.exec(String(header ?? ""));
  return m ? Number(m[1]) : null;
}

/** Используемые пути, которых нет среди найденных объектов: признак неполного списка bucket. */
export function missingReferences({ objects, referenced }) {
  const names = new Set(objects.map((o) => o.name));
  return [...new Set(referenced)].filter((p) => !names.has(p));
}

/** Причина не удалять (строка) или null. Пробный прогон ничего не удаляет — отказа нет. */
export function deletionRefusal({ remove, host, confirmHost, failed, referencedCount, missingCount }) {
  if (!remove) return null;
  if (confirmHost !== host) return `Удаление — только с подтверждением базы: добавьте --confirm-host=${host}`;
  if (failed) return "Один из запросов к базе или Storage не удался — удалять по неполным данным нельзя.";
  if (referencedCount === 0) return "Набор используемых путей пуст — это похоже на сбой, а не на пустую галерею. Удаление отменено.";
  if (missingCount > 0) {
    return `Для ${missingCount} используемых путей в bucket не найдено файла — список объектов может быть неполным. Удаление отменено.`;
  }
  return null;
}
