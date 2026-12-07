import { afterEach, describe, expect, it, vi } from "vitest";

const created = vi.hoisted(() => [] as unknown[][]);
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => {
    created.push(args);
    return {};
  },
}));
vi.mock("@/lib/env", () => ({ env: { supabaseUrl: "http://127.0.0.1:54321", supabaseAnonKey: "anon" } }));

import { STATIC_QUERY_TIMEOUT_MS, createStaticClient } from "@/lib/supabase/static";

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

function clientFetch(): Fetch {
  created.length = 0;
  createStaticClient();
  const options = created[0][2] as { global?: { fetch?: Fetch } };
  expect(options.global?.fetch).toBeTypeOf("function");
  return options.global!.fetch!;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createStaticClient — зависшая БД становится ошибкой", () => {
  it("таймаут — 8 секунд", () => {
    expect(STATIC_QUERY_TIMEOUT_MS).toBe(8000);
  });

  it("каждый запрос уходит с сигналом таймаута; заголовки и метод не теряются", async () => {
    const seen: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_input: string, init: RequestInit) => {
      seen.push(init);
      return new Response("[]");
    });
    await clientFetch()("http://127.0.0.1:54321/rest/v1/items", { method: "GET", headers: { apikey: "anon" } });
    expect(seen[0].signal).toBeInstanceOf(AbortSignal);
    expect(seen[0].signal!.aborted).toBe(false);
    expect(seen[0].method).toBe("GET");
    expect(seen[0].headers).toEqual({ apikey: "anon" });
  });

  it("отмена со стороны вызывающего тоже доходит до запроса", async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal("fetch", async (_input: string, init: RequestInit) => {
      signal = init.signal ?? undefined;
      return new Response("[]");
    });
    const caller = new AbortController();
    await clientFetch()("http://x", { signal: caller.signal });
    expect(signal!.aborted).toBe(false);
    caller.abort();
    expect(signal!.aborted).toBe(true);
  });

  // postgrest-js повторяет GET после сетевой ошибки (до 3 раз), но не после AbortError: таймаут
  // должен прийти как AbortError, иначе зависшая БД держит рендер 4 × 8 с + паузы (≈ 39 с).
  it("сработавший таймаут обрывает запрос ошибкой AbortError — без повторов supabase-js", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
      const c = new AbortController();
      setTimeout(() => c.abort(new DOMException("timeout", "TimeoutError")), STATIC_QUERY_TIMEOUT_MS);
      return c.signal;
    });
    vi.stubGlobal(
      "fetch",
      (_input: string, init: RequestInit) =>
        new Promise((_ok, fail) => init.signal!.addEventListener("abort", () => fail(init.signal!.reason))),
    );
    const pending = clientFetch()("http://x");
    vi.advanceTimersByTime(STATIC_QUERY_TIMEOUT_MS);
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(timeout).toHaveBeenCalledWith(STATIC_QUERY_TIMEOUT_MS);
    timeout.mockRestore();
    vi.useRealTimers();
  });

  it("сетевая ошибка до таймаута не подменяется", async () => {
    const failure = new TypeError("fetch failed");
    vi.stubGlobal("fetch", async () => {
      throw failure;
    });
    await expect(clientFetch()("http://x")).rejects.toBe(failure);
  });
});
