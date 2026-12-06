import { describe, expect, it } from "vitest";
import { contactLinks, site } from "@/lib/site";

describe("contactLinks", () => {
  it("возвращает только заполненные каналы", () => {
    for (const c of contactLinks()) {
      expect(c.href).toMatch(/^(tel:|mailto:|https:\/\/)/);
      expect(c.label.length).toBeGreaterThan(0);
    }
    const filled = [site.phoneHref, site.emailHref, site.telegramHref, site.whatsappHref].filter(Boolean);
    expect(contactLinks()).toHaveLength(filled.length);
  });

  it("пока владелец не дал данных, выдуманных контактов нет", () => {
    expect(site.phone).toBeNull();
    expect(site.email).toBeNull();
    expect(site.address).toBeNull();
    expect(site.hours).toBeNull();
  });
});
