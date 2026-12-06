// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reachGoal } from "@/lib/analytics";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  localStorage.setItem("antik-cookie-consent", "all");
  window.ym = vi.fn();
  window.gtag = vi.fn();
});

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe("reachGoal", () => {
  it("шлёт цель в Метрику и GA", () => {
    reachGoal("lead_offer");
    expect(window.ym).toHaveBeenCalledWith(114910294, "reachGoal", "lead_offer");
    expect(window.gtag).toHaveBeenCalledWith("event", "lead_offer");
  });
  it("передаёт параметры цели в Метрику и GA", () => {
    reachGoal("messenger_click", { channel: "telegram", place: "item" });
    expect(window.ym).toHaveBeenCalledWith(114910294, "reachGoal", "messenger_click", {
      channel: "telegram",
      place: "item",
    });
    expect(window.gtag).toHaveBeenCalledWith("event", "messenger_click", { channel: "telegram", place: "item" });
  });
  it("параметры тоже только с согласием", () => {
    localStorage.setItem("antik-cookie-consent", "necessary");
    reachGoal("share_click", { network: "vk" });
    expect(window.ym).not.toHaveBeenCalled();
  });
  it("без согласия «Принять все» — тихо, даже если счётчик ещё в памяти страницы (отзыв до перезагрузки)", () => {
    localStorage.setItem("antik-cookie-consent", "necessary");
    reachGoal("lead_cart");
    localStorage.removeItem("antik-cookie-consent");
    reachGoal("subscribe");
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("без загруженных счётчиков — тихо", () => {
    window.ym = undefined;
    window.gtag = undefined;
    expect(() => reachGoal("subscribe")).not.toThrow();
  });
});
