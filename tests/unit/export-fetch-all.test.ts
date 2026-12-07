import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

import { QueryError, fetchAllRows } from "@/lib/queries/result";

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ i }));

describe("fetchAllRows — выгрузки CSV", () => {
  it("собирает пачки до пустой", async () => {
    const page = vi
      .fn()
      .mockResolvedValueOnce({ data: rows(1000), error: null })
      .mockResolvedValueOnce({ data: rows(5), error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    expect(await fetchAllRows("t", page)).toHaveLength(1005);
    expect(page).toHaveBeenNthCalledWith(2, 1000, 1999);
    expect(page).toHaveBeenCalledTimes(3);
  });

  it("ошибка пачки — исключение, а не частичный результат", async () => {
    const page = vi
      .fn()
      .mockResolvedValueOnce({ data: rows(1000), error: null })
      .mockResolvedValueOnce({ data: null, error: { code: "57014", message: "timeout" } });
    await expect(fetchAllRows("t", page)).rejects.toBeInstanceOf(QueryError);
  });

  it("упёрлись в лимит строк — исключение, а не молчаливое усечение", async () => {
    const page = vi.fn().mockResolvedValue({ data: rows(1000), error: null });
    await expect(fetchAllRows("t", page, 3000)).rejects.toBeInstanceOf(QueryError);
    // Три полные пачки и одна строка сверх лимита (max + 1).
    expect(page).toHaveBeenCalledTimes(4);
    expect(page).toHaveBeenLastCalledWith(3000, 3000);
  });
});
