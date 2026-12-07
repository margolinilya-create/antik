import { beforeEach, describe, expect, it, vi } from "vitest";

const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));

import { QueryError, fetchAllRows, must, mustMaybe, mustPage } from "@/lib/queries/result";

beforeEach(() => {
  logError.mockClear();
});

const rows = (n: number, start = 0) => Array.from({ length: n }, (_, i) => ({ i: start + i }));

describe("must — списки и RPC", () => {
  it("успешный ответ — данные, без записи в лог", () => {
    expect(must("t.list", { data: [{ a: 1 }], error: null })).toEqual([{ a: 1 }]);
    expect(must("t.list", { data: [], error: null })).toEqual([]);
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    ["Postgres", { code: "57014", message: "canceling statement due to statement timeout" }, "57014"],
    ["PostgREST", { code: "PGRST202", message: "Could not find the function" }, "PGRST202"],
    ["сеть, без кода", { code: "", message: "TypeError: fetch failed" }, undefined],
  ])("ошибка (%s) — QueryError со scope и кодом", (_name, error, code) => {
    let thrown: unknown;
    try {
      must("items.search", { data: null, error });
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(QueryError);
    const qe = thrown as QueryError;
    expect(qe.scope).toBe("items.search");
    expect(qe.code).toBe(code);
    expect(qe.cause).toBe(error);
    expect(qe.message).toContain("items.search");
    if (code) expect(qe.message).toContain(code);
    // В сообщении только scope и код — не текст ошибки БД (там бывают данные).
    expect(qe.message).not.toContain(error.message);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(qe, { scope: "items.search", code });
  });

  it("data === null без ошибки — тоже сбой для списка / RPC", () => {
    expect(() => must("items.search", { data: null, error: null })).toThrow(QueryError);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});

describe("mustMaybe — поиск одной строки", () => {
  it("строка найдена — строка; не найдена — null; лога нет", () => {
    expect(mustMaybe("items.bySlug", { data: { slug: "a" }, error: null })).toEqual({ slug: "a" });
    expect(mustMaybe("items.bySlug", { data: null, error: null })).toBeNull();
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    ["57014", { code: "57014", message: "timeout" }],
    ["несколько строк", { code: "PGRST116", message: "multiple rows" }],
    ["сеть", { code: "", message: "fetch failed" }],
  ])("любая ошибка (%s) — исключение и одна запись в лог", (_n, error) => {
    expect(() => mustMaybe("items.bySlug", { data: null, error })).toThrow(QueryError);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "items.bySlug", code: error.code || undefined });
  });
});

describe("fetchAllRows — чтение постранично", () => {
  it("0 строк — пустой список после одного запроса", async () => {
    const page = vi.fn().mockResolvedValue({ data: [], error: null });
    expect(await fetchAllRows("items.slugs", page)).toEqual([]);
    expect(page).toHaveBeenCalledTimes(1);
    expect(page).toHaveBeenNthCalledWith(1, 0, 999);
    expect(logError).not.toHaveBeenCalled();
  });

  it("неполная первая страница — читает дальше до пустой (max_rows сервера мог быть меньше)", async () => {
    const page = vi
      .fn()
      .mockResolvedValueOnce({ data: rows(3), error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const out = await fetchAllRows<{ i: number }>("items.slugs", page);
    expect(out.map((r) => r.i)).toEqual([0, 1, 2]);
    expect(page).toHaveBeenCalledTimes(2);
    expect(page).toHaveBeenNthCalledWith(2, 3, 1002);
  });

  it("сервер режет страницы до 100 строк — список всё равно полный и по порядку", async () => {
    const all = rows(250);
    const page = vi.fn(async (from: number, to: number) => ({
      data: all.slice(from, Math.min(to + 1, from + 100)),
      error: null,
    }));
    const out = await fetchAllRows<{ i: number }>("items.slugs", page, 50_000);
    expect(out.map((r) => r.i)).toEqual(all.map((r) => r.i));
    expect(page.mock.calls.map(([from]) => from)).toEqual([0, 100, 200, 250]);
  });

  it("склеивает полные страницы по порядку", async () => {
    const page = vi
      .fn()
      .mockResolvedValueOnce({ data: rows(1000), error: null })
      .mockResolvedValueOnce({ data: rows(1000, 1000), error: null })
      .mockResolvedValueOnce({ data: rows(3, 2000), error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const out = await fetchAllRows<{ i: number }>("items.slugs", page, 50_000);
    expect(out.map((r) => r.i)).toEqual(rows(2003).map((r) => r.i));
    expect(page).toHaveBeenNthCalledWith(1, 0, 999);
    expect(page).toHaveBeenNthCalledWith(3, 2000, 2999);
    expect(page).toHaveBeenNthCalledWith(4, 2003, 3002);
  });

  it("ровно max строк — полный список, не отказ", async () => {
    const all = rows(2500);
    const page = vi.fn(async (from: number, to: number) => ({ data: all.slice(from, to + 1), error: null }));
    const out = await fetchAllRows<{ i: number }>("items.slugs", page, 2500);
    expect(out).toHaveLength(2500);
    // Последний запрос — одна строка сверх лимита: её нет, значит список полный.
    expect(page).toHaveBeenLastCalledWith(2500, 2500);
    expect(logError).not.toHaveBeenCalled();
  });

  it("max + 1 строк — исключение ROW_LIMIT, в логе scope, код и лимит", async () => {
    const all = rows(2501);
    const page = vi.fn(async (from: number, to: number) => ({ data: all.slice(from, to + 1), error: null }));
    await expect(fetchAllRows("items.slugs", page, 2500)).rejects.toMatchObject({
      scope: "items.slugs",
      code: "ROW_LIMIT",
    });
    // Больше max + 1 строк не запрашиваем.
    expect(page.mock.calls.at(-1)).toEqual([2000, 2500]);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "items.slugs", code: "ROW_LIMIT", limit: 2500 });
  });

  it("ошибка второй страницы — QueryError, ничего не возвращается", async () => {
    const page = vi
      .fn()
      .mockResolvedValueOnce({ data: rows(1000), error: null })
      .mockResolvedValueOnce({ data: null, error: { code: "57014", message: "timeout" } });
    await expect(fetchAllRows("items.slugs", page)).rejects.toMatchObject({ scope: "items.slugs", code: "57014" });
    expect(page).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});

describe("mustPage — страница списка админки", () => {
  it("строки и total из count", () => {
    expect(mustPage("t.page", { data: [{ a: 1 }], error: null, count: 7 })).toEqual({ rows: [{ a: 1 }], total: 7 });
    expect(logError).not.toHaveBeenCalled();
  });

  it("PGRST103 (страница за концом) — пустая страница без записи в лог", () => {
    expect(mustPage("t.page", { data: null, error: { code: "PGRST103", message: "range" }, count: 40 })).toEqual({
      rows: [],
      total: 40,
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it("любой другой сбой — QueryError и одна запись в лог", () => {
    expect(() => mustPage("t.page", { data: null, error: { code: "57014", message: "timeout" } })).toThrow(QueryError);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
