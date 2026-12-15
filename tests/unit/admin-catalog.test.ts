import { describe, expect, it } from "vitest";
import { adminReturnPath, editItemPath, parseCatalogFilters } from "@/lib/admin/catalog";

const id = "a1000000-0000-4000-8000-000000000001";
describe("Каталог админки", () => {
  it("сохраняет выборку, вид и сортировку, ограничивает длину ввода", () => {
    const filters = { status: "archived", category: id, maker: id, task: "size", sort: "title", view: "list" };
    expect(parseCatalogFilters({ ...filters, q: "  Фарфор  " })).toEqual({ ...filters, q: "Фарфор" });
    expect(parseCatalogFilters({ q: "я".repeat(180) }).q).toHaveLength(100);
  });
  it("неизвестные значения и повторы параметров отбрасываются", () => {
    expect(parseCatalogFilters({ q: ["a", "b"], status: "live", task: "zzz", sort: "invalid", category: "../", maker: "0" }))
      .toEqual({});
  });
  it("ссылка из редактора возвращает к предмету в той же выборке", () => {
    const here = "/admin/items?status=in_stock&q=%D0%AF&page=2&view=list";
    const url = new URL(editItemPath(id, here), "https://example.test");
    expect(adminReturnPath(url.searchParams.get("from"))).toBe(here + "#item-" + id);
    expect(adminReturnPath("/admin/inquiries?id=" + id)).toBe("/admin/inquiries?id=" + id);
  });
  it.each([null, "https://example.com", "//example.com", "/admin/items/new", "/admin/inquiries/export", "/admin/../login", "/admin?x=" + "a".repeat(2400)])(
    "не возвращает на неподходящий адрес %#", (value) => expect(adminReturnPath(value)).toBeNull(),
  );
});
