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

/** Причина не удалять (строка) или null. Пробный прогон ничего не удаляет — отказа нет. */
export function deletionRefusal({ remove, host, confirmHost, failed, referencedCount }) {
  if (!remove) return null;
  if (confirmHost !== host) return `Удаление — только с подтверждением базы: добавьте --confirm-host=${host}`;
  if (failed) return "Один из запросов к базе или Storage не удался — удалять по неполным данным нельзя.";
  if (referencedCount === 0) return "Набор используемых путей пуст — это похоже на сбой, а не на пустую галерею. Удаление отменено.";
  return null;
}
