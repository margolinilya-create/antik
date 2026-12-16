import { describe, expect, it } from "vitest";
import { collectionTitle, displayImages } from "@/lib/format/collection";

describe("подача коллекции", () => {
  it("убирает только повтор имени мастера в конце заголовка", () => {
    expect(collectionTitle("«Marguerites» Lalique", "Lalique")).toBe("«Marguerites»");
    expect(collectionTitle("Портрет Рене Лалика", "Лалик")).toBe("Портрет Рене Лалика");
    expect(collectionTitle("Lalique", "Lalique")).toBe("Lalique");
  });
  it("открывает выбранный ракурс и сохраняет порядок остальных фотографий", () => {
    const images = ["side", "top", "detail"].map((storage_path) => ({
      id: storage_path, storage_path, width: null, height: null, blurhash: null, alt_ru: null,
    }));
    expect(displayImages({ images }, "top")).toEqual([images[1], images[0], images[2]]);
    expect(displayImages({ images }, "detail")).toEqual([images[2], images[0], images[1]]);
    expect(images[0].storage_path).toBe("side");
    expect(displayImages({ images }, "deleted")).toBe(images);
    expect(displayImages({ images: [] }, "top")).toEqual([]);
  });
});
