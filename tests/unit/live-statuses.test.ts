import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_STATUSES, isLiveStatus } from "@/lib/item-status";

/** Статусы опубликованного предмета — один список на весь код (W2-P), а не копии литерала. */
describe("LIVE_STATUSES", () => {
  it("в наличии, в резерве, продано", () => {
    expect(LIVE_STATUSES).toEqual(["in_stock", "reserved", "sold"]);
    expect(isLiveStatus("reserved")).toBe(true);
    expect(isLiveStatus("archived")).toBe(false);
    expect(isLiveStatus("draft")).toBe(false);
  });

  it.each([
    "lib/queries/items.ts",
    "lib/queries/taxonomy.ts",
    "lib/queries/makers.ts",
    "lib/queries/marks.ts",
    "lib/favorites/refresh.ts",
    "lib/admin/revalidate.ts",
    "lib/admin/public-page.ts",
  ])("%s берёт общий список, без своего литерала", (file) => {
    const src = readFileSync(join(process.cwd(), file), "utf8");
    expect(src).not.toMatch(/"in_stock",\s*"reserved",\s*"sold"/);
    expect(src).toContain("@/lib/item-status");
  });
});
