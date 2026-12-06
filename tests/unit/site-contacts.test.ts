import { describe, expect, it } from "vitest";
import { contactLinks, site } from "@/lib/site";
import { PLACEHOLDER_MARKERS } from "../../scripts/launch-markers.mjs";

describe("contactLinks", () => {
  it("возвращает только заполненные каналы", () => {
    for (const c of contactLinks()) {
      expect(c.href).toMatch(/^(tel:|mailto:|https:\/\/)/);
      expect(c.label.length).toBeGreaterThan(0);
    }
    const filled = [site.phoneHref, site.emailHref, site.telegramHref, site.whatsappHref].filter(Boolean);
    expect(contactLinks()).toHaveLength(filled.length);
  });

  it("выдуманных контактов нет: ни одного маркера заглушки из pnpm check:launch", () => {
    expect(PLACEHOLDER_MARKERS.length).toBeGreaterThan(0);
    const contacts = JSON.stringify([
      site.phone, site.phoneHref, site.email, site.emailHref, site.telegram,
      site.telegramHref, site.whatsappHref, site.address, site.hours,
    ]);
    for (const m of PLACEHOLDER_MARKERS) expect(contacts, m).not.toContain(m);
  });
});
