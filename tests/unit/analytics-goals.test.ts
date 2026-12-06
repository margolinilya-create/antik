// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reachGoal } from "@/lib/analytics";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  window.ym = vi.fn();
  window.gtag = vi.fn();
});

afterEach(() => vi.unstubAllEnvs());

describe("reachGoal", () => {
  it("шлёт цель в Метрику и GA", () => {
    reachGoal("lead_offer");
    expect(window.ym).toHaveBeenCalledWith(114910294, "reachGoal", "lead_offer");
    expect(window.gtag).toHaveBeenCalledWith("event", "lead_offer");
  });
  it("без загруженных счётчиков — тихо", () => {
    window.ym = undefined;
    window.gtag = undefined;
    expect(() => reachGoal("subscribe")).not.toThrow();
  });
});
