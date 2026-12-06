import { describe, expect, it } from "vitest";
import { SWIPE_MIN_PX, swipeDirection, wrapIndex } from "@/lib/gallery";

describe("wrapIndex", () => {
  it.each([
    [0, 3, 0],
    [3, 3, 0],
    [-1, 3, 2],
    [7, 3, 1],
    [0, 0, 0],
  ])("wrapIndex(%i, %i) = %i", (i, n, expected) => {
    expect(wrapIndex(i, n)).toBe(expected);
  });
});

describe("swipeDirection", () => {
  it("влево — следующее, вправо — предыдущее", () => {
    expect(swipeDirection(-80, 5)).toBe(1);
    expect(swipeDirection(80, -5)).toBe(-1);
  });
  it("короткий или вертикальный жест — не свайп", () => {
    expect(swipeDirection(SWIPE_MIN_PX - 1, 0)).toBe(0);
    expect(swipeDirection(-60, 70)).toBe(0);
  });
});
