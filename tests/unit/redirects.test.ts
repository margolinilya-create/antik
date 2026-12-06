import { describe, it, expect, vi } from "vitest";
import { REDIRECTABLE, createRedirectCache, lookupRedirect } from "@/lib/redirects";

describe("REDIRECTABLE", () => {
  it("matches slug pages only", () => {
    for (const p of ["/item/a", "/category/b", "/era/c", "/maker/d", "/journal/e", "/item/a/"]) {
      expect(REDIRECTABLE.test(p)).toBe(true);
    }
    for (const p of ["/", "/catalog", "/item/a/opengraph-image", "/admin/items"]) {
      expect(REDIRECTABLE.test(p)).toBe(false);
    }
  });
});

describe("lookupRedirect", () => {
  const map = new Map([["/item/old", "/item/new"]]);
  it("finds a target, tolerating a trailing slash", () => {
    expect(lookupRedirect(map, "/item/old")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/old/")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/other")).toBeNull();
  });
});

describe("createRedirectCache", () => {
  it("fetches once per TTL and keeps the last good snapshot on errors", async () => {
    const fetchRows = vi
      .fn()
      .mockResolvedValueOnce([{ old_path: "/item/a", new_path: "/item/b" }])
      .mockRejectedValueOnce(new Error("down"));
    const get = createRedirectCache(fetchRows, 1000);
    expect((await get(0)).get("/item/a")).toBe("/item/b");
    expect((await get(500)).get("/item/a")).toBe("/item/b");
    expect(fetchRows).toHaveBeenCalledTimes(1);
    expect((await get(1500)).get("/item/a")).toBe("/item/b"); // ошибка → прошлый снимок
    expect(fetchRows).toHaveBeenCalledTimes(2);
  });
  it("shares one in-flight fetch between concurrent callers", async () => {
    const fetchRows = vi.fn().mockResolvedValue([{ old_path: "/item/a", new_path: "/item/b" }]);
    const get = createRedirectCache(fetchRows, 1000);
    const [m1, m2] = await Promise.all([get(0), get(0)]);
    expect(fetchRows).toHaveBeenCalledTimes(1);
    expect(m1).toBe(m2);
  });
  it("returns an empty map when the first fetch fails", async () => {
    const get = createRedirectCache(() => Promise.reject(new Error("down")), 1000);
    expect((await get(0)).size).toBe(0);
  });
});
