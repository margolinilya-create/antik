// @vitest-environment jsdom
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { site } from "@/lib/site";
import OfferPage from "@/app/(storefront)/oferta/page";
import PrivacyPage from "@/app/(storefront)/politika-konfidencialnosti/page";
import FaqPage from "@/app/(storefront)/faq/page";
import AboutPage from "@/app/(storefront)/about/page";
import GuaranteesPage from "@/app/(storefront)/guarantees/page";
import SellPage from "@/app/(storefront)/sell/page";
import ConciergePage from "@/app/(storefront)/concierge/page";

vi.mock("@/components/marketing/SellForm", () => ({ SellForm: () => null }));
vi.mock("@/components/marketing/SourcingForm", () => ({ SourcingForm: () => null }));
vi.mock("@/lib/seo/meta", () => ({ pageMeta: (m: object) => m }));

function render(Page: ComponentType) {
  const root = document.createElement("main");
  root.innerHTML = renderToStaticMarkup(createElement(Page));
  return root;
}

describe("Условия RELIQUA", () => {
  it.each([OfferPage, PrivacyPage])("документ содержит реквизиты ИП и только заданные контакты · %s", (Page) => {
    const saved = { email: site.email, emailHref: site.emailHref };
    try {
      Object.assign(site, { email: null, emailHref: null });
      const doc = render(Page);
      expect(doc.textContent).toContain("Проект документа");
      expect(doc.textContent).toContain(site.legal.entity);
      expect(doc.textContent).toContain(`ИНН ${site.legal.inn}`);
      expect(doc.textContent).toContain(`ОГРНИП ${site.legal.ogrn}`);
      expect(doc.textContent).toContain(`Регион регистрации — ${site.legal.registrationRegion}`);
      expect(doc.textContent).not.toMatch(/Кутузовский|Фамилия Имя Отчество|0000000000/);
      expect(doc.querySelector('a[href^="mailto:"]')).toBeNull();
      Object.assign(site, { email: "gallery@example.org", emailHref: "mailto:gallery@example.org" });
      expect(render(Page).querySelector('a[href="mailto:gallery@example.org"]')?.textContent).toBe(site.email);
    } finally {
      Object.assign(site, saved);
    }
  });

  it("заявка открывает обсуждение, условия покупки согласуют отдельно", () => {
    const text = render(OfferPage).textContent;
    expect(text).toContain("не закрепляет предмет");
    expect(text).toContain("оплата не требуется");
    expect(text).toContain("стоимость доставки стороны согласуют отдельно");
    expect(text).not.toMatch(/акцепт|страхован|по всему миру/i);
  });

  it("видимые ответы совпадают с разметкой FAQPage", () => {
    const doc = render(FaqPage);
    const faq = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))
      .map((s) => JSON.parse(s.textContent ?? "{}")).find((s) => s["@type"] === "FAQPage");
    const questions = Array.from(doc.querySelectorAll("dt"));
    expect(questions.length).toBeGreaterThan(0);
    expect(faq.mainEntity).toEqual(questions.map((dt) => ({
      "@type": "Question", name: dt.textContent,
      acceptedAnswer: { "@type": "Answer", text: dt.nextElementSibling?.textContent },
    })));
    expect(doc.querySelector("dl")?.textContent).toContain("Оценка бесплатная");
    expect(doc.querySelector("dl")?.textContent).toContain("При покупке через галерею подбор бесплатный");
  });

  it.each([FaqPage, GuaranteesPage, OfferPage, AboutPage])("гарантия и заключение разделены · %s", (Page) => {
    const text = render(Page).textContent;
    expect(text).toMatch(/гарантирует подлинность/);
    expect(text).toMatch(/заключение (предоставляется |— )?по согласованию/);
  });

  it("на услугах указаны условия и способ передать фотографии", () => {
    expect(render(ConciergePage).textContent).toContain("При покупке через галерею подбор бесплатный");
    expect(render(SellPage).textContent).toContain("Бесплатная оценка");
    expect(render(SellPage).textContent).toContain("ссылку на фото");
  });
});
