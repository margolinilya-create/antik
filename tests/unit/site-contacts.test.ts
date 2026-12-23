import { describe, expect, it } from "vitest";
import { contactLinks, site } from "@/lib/site";
import { messengerLinks } from "@/lib/messengers";
import { PLACEHOLDER_MARKERS } from "../../scripts/launch-markers.mjs";

describe("contactLinks", () => {
  it("адрес и номер галереи совпадают с получателями письма и звонка", () => {
    expect(contactLinks()).toEqual(expect.arrayContaining([
      { kind: "phone", label: "+7 (951) 680-45-02", href: "tel:+79516804502" },
      { kind: "email", label: "reliqua.art@gmail.com", href: "mailto:reliqua.art@gmail.com" },
    ]));
  });

  it("возвращает только заполненные каналы", () => {
    for (const c of contactLinks()) {
      expect(c.href).toMatch(/^(tel:|mailto:|https:\/\/)/);
      expect(c.label.length).toBeGreaterThan(0);
    }
    const filled = [site.phoneHref, site.emailHref].filter(Boolean).length + messengerLinks(site.channels).length;
    expect(contactLinks()).toHaveLength(filled);
  });

  it("выдуманных контактов нет: ни одного маркера заглушки из pnpm check:launch", () => {
    expect(PLACEHOLDER_MARKERS.length).toBeGreaterThan(0);
    const contacts = JSON.stringify([
      site.phone, site.phoneHref, site.email, site.emailHref, site.channels, site.address, site.hours,
    ]);
    for (const m of PLACEHOLDER_MARKERS) expect(contacts, m).not.toContain(m);
  });

  it("каналы мессенджеров пока не заполнены — выдуманных нет (§2.4)", () => {
    expect(site.channels).toEqual({ telegram: null, whatsapp: null, max: null });
  });
});
