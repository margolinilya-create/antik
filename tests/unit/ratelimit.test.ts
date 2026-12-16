import { afterEach, describe, expect, it, vi } from "vitest";
import { createLeadLimiter, leadRateLimited } from "@/lib/ratelimit";

const h = vi.hoisted(() => ({ ip: "203.0.113.7" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-real-ip": h.ip, "x-forwarded-for": "198.51.100.1" }),
}));
afterEach(() => vi.unstubAllEnvs());

describe("ограничение заявок на REG.RU", () => {
  it("скользящее окно, отклонённые попытки не продлевают блокировку", () => {
    const limited = createLeadLimiter();
    for (let i = 0; i < 6; i++) expect(limited("a", i * 1000)).toBe(false);
    expect(limited("a", 59_999)).toBe(true);
    expect(limited("b", 59_999)).toBe(false);
    expect(limited("a", 60_000)).toBe(false);
    expect(limited("a", 60_001)).toBe(true);
    expect(limited("a", 61_000)).toBe(false);
  });

  it("при заполнении сохраняет действующий лимит и освобождает старые записи", () => {
    const limited = createLeadLimiter(1);
    for (let i = 0; i < 6; i++) limited("a", 0);
    for (let i = 0; i < 6; i++) expect(limited("new-" + i, 1)).toBe(false);
    expect(limited("b", 1)).toBe(true);
    expect(limited(null, 1)).toBe(false);
    expect(limited("a", 1)).toBe(true);
    for (let i = 0; i < 6; i++) expect(limited("b", 60_000)).toBe(false);
    expect(limited("b", 60_000)).toBe(true);
  });

  it("включается только на сервере и использует адрес от Nginx", async () => {
    vi.stubEnv("RELIQUA_ENV", "test");
    for (let i = 0; i < 8; i++) expect(await leadRateLimited()).toBe(false);
    vi.stubEnv("RELIQUA_ENV", "production");
    for (let i = 0; i < 6; i++) expect(await leadRateLimited()).toBe(false);
    expect(await leadRateLimited()).toBe(true);
    h.ip = "2001:db8::1";
    expect(await leadRateLimited()).toBe(false);
    h.ip = "";
    for (let i = 0; i < 6; i++) expect(await leadRateLimited()).toBe(false);
    h.ip = "invalid";
    expect(await leadRateLimited()).toBe(true);
  });
});
