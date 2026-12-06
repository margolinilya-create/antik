import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  MIN_ORPHAN_AGE_MS,
  collectPages,
  contentRangeTotal,
  deletionRefusal,
  missingReferences,
  findOrphans,
  isManagedPath,
  parseArgs,
} from "../../scripts/orphan-images-lib.mjs";

const SCRIPT = path.resolve(__dirname, "../../scripts/cleanup-orphan-images.mjs");
const NOW = Date.parse("2026-12-06T12:00:00Z");
const old = new Date(NOW - 2 * MIN_ORPHAN_AGE_MS).toISOString();
const obj = (name: string, size = 100, created_at = old) => ({ name, size, created_at });

describe("orphan-images-lib", () => {
  it("parseArgs: по умолчанию пробный прогон, удаление — только с --delete", () => {
    expect(parseArgs([])).toEqual({ remove: false, confirmHost: null });
    expect(parseArgs(["--dry-run"])).toEqual({ remove: false, confirmHost: null });
    expect(parseArgs(["--delete", "--confirm-host=abc.supabase.co"])).toEqual({
      remove: true,
      confirmHost: "abc.supabase.co",
    });
    expect(parseArgs(["--delete", "--dry-run"]).remove).toBe(false);
  });

  it("isManagedPath: только файлы в items/ и journal/", () => {
    expect(isManagedPath("items/i1/a.webp")).toBe(true);
    expect(isManagedPath("journal/p1/a.webp")).toBe(true);
    expect(isManagedPath("hero.jpg")).toBe(false);
    expect(isManagedPath("other/items/a.webp")).toBe(false);
    expect(isManagedPath("itemsX/a.webp")).toBe(false);
    expect(isManagedPath("items/../x.webp")).toBe(false);
  });

  it("findOrphans: без строки в БД — сирота; число и общий размер", () => {
    const r = findOrphans({
      objects: [obj("items/i1/a.webp", 10), obj("items/i1/b.webp", 20), obj("journal/p1/c.webp", 30)],
      referenced: ["items/i1/a.webp", "journal/p1/x.webp"],
      now: NOW,
    });
    expect(r.orphans.map((o: { name: string }) => o.name)).toEqual(["items/i1/b.webp", "journal/p1/c.webp"]);
    expect(r.totalBytes).toBe(50);
  });

  it("findOrphans: объект моложе 24 часов — не сирота (его строку ещё регистрируют)", () => {
    const fresh = new Date(NOW - MIN_ORPHAN_AGE_MS + 60_000).toISOString();
    const r = findOrphans({ objects: [obj("items/i1/new.webp", 10, fresh)], referenced: ["items/i9/z.webp"], now: NOW });
    expect(MIN_ORPHAN_AGE_MS).toBe(24 * 60 * 60 * 1000);
    expect(r.orphans).toEqual([]);
    expect(r.skippedFresh).toBe(1);
  });

  it("findOrphans: без даты создания — не сирота", () => {
    const r = findOrphans({ objects: [{ name: "items/i1/a.webp", size: 1, created_at: null }], referenced: ["x"], now: NOW });
    expect(r.orphans).toEqual([]);
  });

  it("findOrphans: объекты вне items/ и journal/ не трогаются", () => {
    const r = findOrphans({ objects: [obj("hero.jpg"), obj("misc/a.webp")], referenced: ["items/i1/a.webp"], now: NOW });
    expect(r.orphans).toEqual([]);
  });

  it("deletionRefusal: пустой набор ссылок или сбой запроса — удалять нельзя", () => {
    const base = {
      remove: true,
      host: "127.0.0.1:54321",
      confirmHost: "127.0.0.1:54321",
      failed: false,
      referencedCount: 5,
      missingCount: 0,
    };
    expect(deletionRefusal(base)).toBeNull();
    expect(deletionRefusal({ ...base, referencedCount: 0 })).toMatch(/пуст/);
    expect(deletionRefusal({ ...base, failed: true })).toMatch(/запрос/);
  });

  it("deletionRefusal: пробный прогон ничего не удаляет — отказа нет", () => {
    expect(deletionRefusal({ remove: false, host: "abc.supabase.co", confirmHost: null, failed: true, referencedCount: 0, missingCount: 0 })).toBeNull();
  });

  it("deletionRefusal: удаление — только с совпадающим --confirm-host (и локально тоже)", () => {
    expect(
      deletionRefusal({ remove: true, host: "127.0.0.1:54321", confirmHost: null, failed: false, referencedCount: 5, missingCount: 0 }),
    ).toContain("--confirm-host=127.0.0.1:54321");
    const remote = { remove: true, host: "abc.supabase.co", failed: false, referencedCount: 5, missingCount: 0 };
    expect(deletionRefusal({ ...remote, confirmHost: null })).toContain("--confirm-host=abc.supabase.co");
    expect(deletionRefusal({ ...remote, confirmHost: "other.supabase.co" })).toContain("--confirm-host=abc.supabase.co");
    expect(deletionRefusal({ ...remote, confirmHost: "abc.supabase.co" })).toBeNull();
  });
});

describe("полнота набора используемых путей", () => {
  /** Сервер с max_rows: отдаёт не больше cap строк за запрос, сколько бы ни попросили. */
  const server = (rows: string[], cap: number, total: number | null = rows.length) =>
    async (offset: number, limit: number) => ({ rows: rows.slice(offset, offset + Math.min(limit, cap)), total });
  const ROWS = Array.from({ length: 1234 }, (_, i) => `items/i${i}/a.webp`);

  it("collectPages: короткая страница — не конец; читает до пустой страницы", async () => {
    expect(await collectPages(server(ROWS, 500), 1000)).toEqual(ROWS);
  });

  it("collectPages: собрано меньше, чем сказал Content-Range, — ошибка (набор усечён)", async () => {
    const lossy = async (offset: number, limit: number) => ({
      rows: offset === 0 ? ROWS.slice(0, Math.min(limit, 500)) : [],
      total: ROWS.length,
    });
    await expect(collectPages(lossy, 1000)).rejects.toThrow(/500 из 1234/);
  });

  it("collectPages: без total (Storage list) — до пустой страницы", async () => {
    expect(await collectPages(server(ROWS, 300, null), 1000)).toEqual(ROWS);
  });

  it("contentRangeTotal: число после «/», иначе null", () => {
    expect(contentRangeTotal("0-999/1342")).toBe(1342);
    expect(contentRangeTotal("*/0")).toBe(0);
    expect(contentRangeTotal("0-999/*")).toBeNull();
    expect(contentRangeTotal(null)).toBeNull();
  });

  it("missingReferences: используемый путь, которого нет среди объектов, — подозрение на неполный список", () => {
    const objects = [obj("items/i1/a.webp"), obj("items/i1/b.webp")];
    expect(missingReferences({ objects, referenced: ["items/i1/a.webp"] })).toEqual([]);
    expect(missingReferences({ objects, referenced: ["items/i1/a.webp", "items/i2/c.webp"] })).toEqual(["items/i2/c.webp"]);
  });

  it("deletionRefusal: есть используемые пути без объекта — удалять нельзя", () => {
    const ok = { remove: true, host: "h", confirmHost: "h", failed: false, referencedCount: 5, missingCount: 0 };
    expect(deletionRefusal(ok)).toBeNull();
    expect(deletionRefusal({ ...ok, missingCount: 2 })).toMatch(/2 используемых пут/);
  });

  it("полный набор: сиротами считаются только файлы без ссылки", async () => {
    const objects = [obj("items/i1/a.webp"), obj("items/i1/b.webp"), obj("collections-cover/x.webp")];
    const referenced = await collectPages(server(["items/i1/a.webp"], 500), 1000);
    expect(missingReferences({ objects, referenced })).toEqual([]);
    expect(findOrphans({ objects, referenced, now: NOW }).orphans.map((o: { name: string }) => o.name)).toEqual([
      "items/i1/b.webp",
    ]);
  });
});

describe("cleanup-orphan-images.mjs", () => {
  const run = (env: Record<string, string>, args: string[] = []) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      env: { PATH: process.env.PATH ?? "", ...env } as unknown as NodeJS.ProcessEnv,
      encoding: "utf8",
    });

  it("без ключей не стартует", () => {
    const r = run({});
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("удаление в удалённой базе без --confirm-host — отказ до любых запросов", () => {
    const r = run({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "x" }, ["--delete"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("--confirm-host=abc.supabase.co");
  });
});
