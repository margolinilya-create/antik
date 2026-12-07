import { describe, expect, it } from "vitest";
import { moveId, orderImages } from "@/lib/images/order";

describe("orderImages", () => {
  it("обложка первой, остальные по sort_order", () => {
    const imgs = [
      { storage_path: "c", sort_order: 2, is_primary: false },
      { storage_path: "a", sort_order: 0, is_primary: false },
      { storage_path: "b", sort_order: 1, is_primary: true },
    ];
    expect(orderImages(imgs).map((i) => i.storage_path)).toEqual(["b", "a", "c"]);
  });

  it("без полей порядка — исходный порядок; вход не мутируется", () => {
    const imgs = [
      { storage_path: "x", is_primary: null },
      { storage_path: "y", is_primary: null },
    ];
    const out = orderImages(imgs);
    expect(out.map((i) => i.storage_path)).toEqual(["x", "y"]);
    expect(out).not.toBe(imgs);
  });
});

describe("moveId", () => {
  it("переставляет соседей", () => {
    expect(moveId(["a", "b", "c"], "c", "up")).toEqual(["a", "c", "b"]);
    expect(moveId(["a", "b", "c"], "a", "down")).toEqual(["b", "a", "c"]);
  });
  it("за край и чужой id → null", () => {
    expect(moveId(["a", "b"], "a", "up")).toBeNull();
    expect(moveId(["a", "b"], "b", "down")).toBeNull();
    expect(moveId(["a", "b"], "z", "up")).toBeNull();
  });
});
