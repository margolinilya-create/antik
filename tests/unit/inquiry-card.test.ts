import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));
vi.mock("@/components/admin/InquiryStatusSelect", () => ({
  InquiryStatusSelect: (p: { soldHere?: boolean }) => createElement("i", { "data-status": "", "data-sold": String(Boolean(p.soldHere)) }),
}));
vi.mock("@/components/admin/InquiryNote", () => ({ InquiryNote: () => null }));
vi.mock("@/components/admin/InquiryReservation", () => ({
  InquiryReservation: (p: { items: { sold_here?: boolean }[] }) =>
    createElement("i", { "data-reservation": "", "data-sold": p.items.map((i) => String(i.sold_here)).join(",") }),
}));

import { InquiryCard } from "@/components/admin/InquiryCard";
import { INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import { reservationActions } from "@/lib/admin/reservation";
import type { AdminInquiry, LinkedItem } from "@/lib/queries/admin";

const base: AdminInquiry = {
  id: "72000000-0000-4000-8000-000000000001", item_id: null, type: "reserve", status: "new", customer_name: "Анна",
  phone: "+7 (900) 000-00-00", email: "anna@example.com", telegram: "@anna_buyer", message_ru: null, offer_amount: null,
  admin_note: null, total_estimate: null, source: "cart", attribution: null, item: null,
  updated_at: "2026-12-10T10:00:00Z", created_at: "2026-12-07T10:00:00Z", linked_items: [],
  items_snapshot: [
    { item_id: null, slug: "vaza", title: "Ваза", price: null },
    { item_id: null, slug: "chashka", title: "Чашка", price: null },
  ],
};
const html = (q: Partial<AdminInquiry>, linkedItemsFailed = false) =>
  renderToStaticMarkup(createElement(InquiryCard, { q: { ...base, ...q } as AdminInquiry, linkedItemsFailed }));

describe("карточка заявки — слова (C-17)", () => {
  it("корзина: «Приобрести», «Корзина (2)», без «Подборка», «ориентир —» и «Бронь»", () => {
    const h = html({});
    expect(h).toContain("Приобрести");
    expect(h).toContain("Корзина (2)");
    expect(h).not.toMatch(/Подборка|ориентир|Бронь|— —/);
    expect(h).not.toContain("₽");
  });

  it("ориентир и цены — только когда они есть", () => {
    const h = html({
      total_estimate: 120000,
      items_snapshot: [{ item_id: null, slug: "vaza", title: "Ваза", price: 120000, currency: "RUB" }],
    });
    expect(h).toContain("ориентир 120");
    expect(h).toContain("₽");
  });

  it("исторической цене без валюты не приписывает рубли", () => {
    const h = html({ items_snapshot: [{ item_id: null, slug: "vaza", title: "Ваза", price: 200 }] });
    expect(h).toContain("200 (валюта не указана)");
    expect(h).not.toContain("₽");
  });

  it("сырой id формы не показывается", () => {
    const h = html({});
    expect(h).not.toMatch(/·\s*cart/);
    expect(html({ source: "make_offer", type: "offer" })).not.toContain("make_offer");
    expect(html({ source: "e2e", type: "question" })).not.toContain("e2e");
  });

  it("контакты — ссылками tel:, mailto:, t.me", () => {
    const h = html({});
    expect(h).toContain('href="tel:+79000000000"');
    expect(h).toContain('href="mailto:anna@example.com"');
    expect(h).toContain('href="https://t.me/anna_buyer"');
  });

  it("продано по заявке: селект статуса заблокирован, резерв знает о продаже", () => {
    const sold: LinkedItem = { id: "a", slug: "vaza", title_ru: "Ваза", status: "sold", reserved_here: false, sold_here: true };
    const h = html({ status: "won", linked_items: [sold] });
    expect(h).toContain('data-sold="true"');
  });
});

describe("подписи типов", () => {
  it("корзина (reserve) — «Приобрести»", () => {
    expect(INQUIRY_TYPE_LABEL.reserve).toBe("Приобрести");
  });
});

describe("reservationActions — проданное этой заявкой", () => {
  it("все предметы проданы по заявке — не «резерв недоступен», а продано здесь", () => {
    const r = reservationActions([{ id: "a", slug: "v", title_ru: "Ваза", status: "sold", reserved_here: false, sold_here: true }]);
    expect(r).toEqual({ canReserve: false, canSettle: false, blocked: [], soldHere: true });
  });
});
