import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className }, props.children as never),
}));
// Подписка тянет server actions (server-only); для ссылок подвала она не нужна.
vi.mock("@/components/marketing/Newsletter", () => ({ Newsletter: () => null }));

import { SiteFooter } from "@/components/layout/SiteFooter";
import { site } from "@/lib/site";
import { isLegalStub } from "../../scripts/launch-markers.mjs";

const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("SiteFooter — колонка «Коллекция» ведёт на лендинги видимых разделов", () => {
  it("каждый раздел — ссылка /category/<slug> с названием", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        categories: [
          { slug: "zhivopis", name_ru: "Живопись" },
          { slug: "farfor", name_ru: "Фарфор" },
        ],
      }),
    );
    expect(html).toContain("Коллекция");
    expect(html).toContain('<a href="/category/zhivopis" class="text-muted transition-colors hover:text-ink">Живопись</a>');
    expect(html).toContain('<a href="/category/farfor" class="text-muted transition-colors hover:text-ink">Фарфор</a>');
    // Порядок — как пришёл (sort_order из БД); остальные колонки на месте.
    const links = hrefs(html);
    expect(links.indexOf("/category/zhivopis")).toBeLessThan(links.indexOf("/category/farfor"));
    expect(links).toContain("/catalog");
    expect(links).toContain("/guarantees");
    expect(links).toEqual(expect.arrayContaining(["/collectors", "/brands", "/marki", "/slovar", "/journal"]));
  });

  it("без разделов — каталог и раздел знаний остаются доступны", () => {
    const html = renderToStaticMarkup(createElement(SiteFooter, { categories: [] }));
    expect(html).not.toContain("Разделы");
    expect(hrefs(html).some((h) => h.startsWith("/category/"))).toBe(false);
    expect(hrefs(html)).toContain("/catalog");
    expect(hrefs(html)).toContain("/collectors");
  });
});

const REAL_LEGAL = {
  entity: "ИП Иванов Иван Иванович",
  inn: "771234567890",
  ogrn: "312774600000123",
  legalAddress: "101000, г. Москва, ул. Мясницкая, 1",
  registrationRegion: "Москва",
};

describe("isLegalStub — реквизиты-заглушки (общий признак подвала и pnpm check:launch)", () => {
  it("регистрационные данные из lib/site.ts заполнены", () => {
    expect(isLegalStub(site.legal)).toBe(false);
  });

  it("настоящие по форме реквизиты (ИП: ИНН 12, ОГРНИП 15; ООО: ИНН 10, ОГРН 13) — не заглушка", () => {
    expect(isLegalStub(REAL_LEGAL)).toBe(false);
    expect(isLegalStub({ ...REAL_LEGAL, entity: "ООО «Реликва»", inn: "7701234567", ogrn: "1027700000012" })).toBe(false);
  });

  it.each([
    ["маркер ФИО", { entity: "ИП Фамилия Имя Отчество" }],
    ["ИНН из нулей", { inn: "000000000000" }],
    ["ИНН не той длины", { inn: "77123" }],
    ["ОГРН с буквами", { ogrn: "31277460000012x" }],
    ["ОГРН из нулей", { ogrn: "0000000000000" }],
    ["пустое название", { entity: "  " }],
    ["адрес-заглушка", { legalAddress: "121248, г. Москва, Кутузовский проспект, 12" }],
  ])("%s — заглушка", (_name, patch) => {
    expect(isLegalStub({ ...REAL_LEGAL, ...patch })).toBe(true);
  });
});

describe("SiteFooter — строка реквизитов только с настоящими реквизитами (§2.4)", () => {
  it("с заглушками строки нет: ни ФИО-заглушки, ни ИНН/ОГРН", () => {
    const saved = site.legal;
    try {
      site.legal = { ...REAL_LEGAL, entity: "ИП Фамилия Имя Отчество" };
      const html = renderToStaticMarkup(createElement(SiteFooter, {}));
      expect(html).not.toContain("ИНН");
      expect(html).not.toContain("ОГРН");
      expect(html).not.toContain(site.legal.entity);
    } finally {
      site.legal = saved;
    }
  });

  it("у ИП выводится ОГРНИП, у организации — ОГРН", () => {
    const saved = site.legal;
    try {
      site.legal = REAL_LEGAL;
      const html = renderToStaticMarkup(createElement(SiteFooter, {}));
      expect(html).toContain("ИП Иванов Иван Иванович · ИНН 771234567890 · ОГРНИП 312774600000123");
      site.legal = { ...REAL_LEGAL, entity: "ООО «Реликва»", inn: "7701234567", ogrn: "1027700000012" };
      expect(renderToStaticMarkup(createElement(SiteFooter, {}))).toContain("ОГРН 1027700000012");
    } finally {
      site.legal = saved;
    }
  });
});
