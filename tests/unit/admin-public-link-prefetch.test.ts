import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// «Открыть на сайте ↗» в админке — ссылка на публичную страницу. next/link заранее подгружает её,
// и эта подгрузка пересобирает страницу одновременно со снятием с публикации: в кеше могла
// остаться прежняя версия (e2e admin-marks: «В черновик» → страница марки ещё отвечала 200).
// Поэтому у таких ссылок предзагрузка выключена.

const ROOTS = ["app/(admin)", "components/admin"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

describe("ссылки админки на сайт", () => {
  const found = ROOTS.flatMap(files).flatMap((file) => {
    const src = readFileSync(file, "utf8");
    return [...src.matchAll(/<Link\b[^>]*>\s*Открыть на сайте/g)].map((m) => ({ file, tag: m[0] }));
  });

  it("находит ссылки «Открыть на сайте»", () => {
    expect(found.length).toBeGreaterThanOrEqual(5);
  });

  it.each(found.map((f) => [f.file, f.tag]))("%s: без предзагрузки", (_file, tag) => {
    expect(tag).toContain("prefetch={false}");
  });
});
