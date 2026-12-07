import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ logError: vi.fn(), limit: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: h.logError }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));
vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    static slidingWindow() {
      return {};
    }
    limit = h.limit;
  }
  return { Ratelimit };
});

beforeEach(() => {
  h.logError.mockClear();
  h.limit.mockReset();
  vi.resetModules();
});
afterEach(() => vi.unstubAllEnvs());

async function load(configured: boolean) {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", configured ? "https://redis.example" : "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", configured ? "tok" : "");
  return (await import("@/lib/ratelimit")).leadRateLimited;
}

describe("leadRateLimited", () => {
  it("без ключей Upstash — не ограничивает и молчит", async () => {
    const leadRateLimited = await load(false);
    expect(await leadRateLimited()).toBe(false);
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("лимит исчерпан — ограничивает, без записи в журнал", async () => {
    h.limit.mockResolvedValue({ success: false });
    const leadRateLimited = await load(true);
    expect(await leadRateLimited()).toBe(true);
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("лимит не исчерпан — не ограничивает", async () => {
    h.limit.mockResolvedValue({ success: true });
    expect(await (await load(true))()).toBe(false);
    expect(h.logError).not.toHaveBeenCalled();
  });

  it("Upstash настроен, но недоступен — заявка не блокируется, сбой в журнале (scope ratelimit), без IP и текста ошибки", async () => {
    h.limit.mockRejectedValue(new Error("connect ECONNREFUSED 203.0.113.7"));
    const leadRateLimited = await load(true);
    expect(await leadRateLimited()).toBe(false);
    expect(h.logError).toHaveBeenCalledTimes(1);
    expect(h.logError.mock.calls[0][1]).toEqual({ scope: "ratelimit", code: null });
    expect(JSON.stringify(h.logError.mock.calls)).not.toContain("203.0.113.7");
  });
});
