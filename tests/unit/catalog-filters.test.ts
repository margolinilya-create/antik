import { describe, expect, it } from "vitest";
import { activeCatalogKeys, toggleCatalogFilter } from "@/lib/catalog-filters";

describe("catalog filters", () => {
  it("resets pagination when changing a facet", () => {
    expect(toggleCatalogFilter({ page: "4", offset: "48", sort: "newest", category: "farfor" }, "maker", "meissen")).toBe("/catalog?sort=newest&category=farfor&maker=meissen");
  });
  it("removes an active filter and retains the others", () => {
    expect(toggleCatalogFilter({ page: "3", category: "farfor", era: "xix" }, "category", "farfor")).toBe("/catalog?era=xix");
  });
  it("returns a clean URL for the final filter", () => {
    expect(toggleCatalogFilter({ page: "3", category: "farfor" }, "category", "farfor")).toBe("/catalog");
  });
  it("recognizes price filters and ignores blank search", () => {
    expect(activeCatalogKeys({ q: " ", price_min: "1000", page: "3" })).toEqual(["price_min"]);
  });
});
