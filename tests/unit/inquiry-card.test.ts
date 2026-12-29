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
vi.mock("@/app/(admin)/admin/inquiries/qualify", () => ({ qualifyInquiry: vi.fn() }));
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

describe("источник заявки", () => {
  it("разделяет форму, первый переход и время записи меток по Москве", () => {
    const h = html({ attribution: {
      ts: "2026-01-02T03:04:05.000Z", landing: "/item/probe", ref: "yandex.ru",
      utm_source: "yandex", utm_medium: "cpc", utm_campaign: "test",
      utm_content: "test_ad", utm_term: "купить вазу", yclid: "hidden-yandex-id", gclid: "hidden-google-id",
    } });
    expect(h).toContain("Форма <strong>корзина</strong>");
    expect(h).toContain("Первый переход · <strong>yandex / cpc / test</strong>");
    expect(h).toContain("до 90 дней");
    expect(h).toContain("Время записи");
    expect(h).toContain("06:04:05 МСК");
    expect(h).toContain("/item/probe");
    expect(h).toContain("yandex.ru");
    expect(h).toContain("test_ad");
    expect(h).toContain("купить вазу");
    expect(h).toContain("Метка Яндекса (yclid)</dt><dd>есть");
    expect(h).toContain("Метка Google (gclid)</dt><dd>есть");
    expect(h).not.toMatch(/hidden-yandex-id|hidden-google-id|конверсия засчитана/i);
  });

  it("при пустой атрибуции не подменяет источник формой или прямым заходом", () => {
    for (const attribution of [null, {}, { yclid: "  ", ts: "bad" }]) {
      const h = html({ attribution });
      expect(h).toContain("Первый переход не зафиксирован");
      expect(h).not.toMatch(/<details|прямой заход|Invalid Date/);
    }
  });

  it("различает переход без метки клика и отсутствие сведений о визите", () => {
    const h = html({ attribution: { ts: "bad", landing: "/catalog", ref: "example.org" } });
    expect(h).toContain("example.org → /catalog");
    expect(h).toContain("Метка Яндекса (yclid)</dt><dd>не сохранена");
    expect(h).not.toMatch(/Время записи|Invalid Date|utm_term/);
  });

  it("отмечает метки клика даже без UTM и скрывает их значения", () => {
    for (const key of ["yclid", "gclid"]) {
      const h = html({ attribution: { [key]: "private-click-id", landing: "/catalog" } });
      expect(h).toContain(`(${key})</dt><dd>есть`);
      expect(h).not.toMatch(/private-click-id|прямой заход/);
    }
  });

  it("не объявляет посещение прямым, если сохранился только путь", () => {
    const h = html({ attribution: { landing: "/item/probe" } });
    expect(h).toContain("источник неизвестен");
    expect(h).toContain("/item/probe");
    expect(h).not.toContain("прямой заход");
  });
});

describe("подписи типов", () => {
  it("корзина (reserve) — «Приобрести»", () => {
    expect(INQUIRY_TYPE_LABEL.reserve).toBe("Приобрести");
  });
});

describe("подтверждение заявки для Метрики", () => {
  const render = (over: Partial<AdminInquiry>, owner = true) => renderToStaticMarkup(
    createElement(InquiryCard, { q: { ...base, ...over }, owner, linkedItemsFailed: false }),
  );
  const title = "Подтверждение заявки для Метрики";

  it("доступно владельцу только для заявок из корзины", () => {
    expect(html({})).not.toContain(title);
    expect(render({}, false)).not.toContain(title);
    expect(render({ type: "offer" })).not.toContain(title);
    expect(render({ source: "make_offer" })).not.toContain(title);
    expect(render({})).toContain(title);
  });

  it("режим передачи показан только владельцу, сам токен и история не выводятся", () => {
    try {
      vi.stubEnv("METRICA_OFFLINE_TOKEN", "");
      expect(render({})).toContain("Передача через CSV вручную");
      expect(render({}, false)).not.toContain("Передача через CSV");
      vi.stubEnv("METRICA_OFFLINE_TOKEN", "private-test-value");
      expect(render({})).toContain("Проверить доступ к Метрике");
      expect(render({})).not.toContain("private-test-value");
      expect(render({}, false)).not.toContain("Проверить доступ к Метрике");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("не выдаёт старую метку за подтверждение текущего визита", () => {
    const h = render({ status: "in_progress", attribution: { yclid: "77777777" } });
    expect(h).toContain("переход из рекламы не подтверждён");
    expect(h).not.toMatch(/77777777|метка Яндекса записана|Подтвердить и/);
  });

  it("показывает владельцу время записи метки текущего визита отдельно от первой", () => {
    const q = { attribution: {
      ts: "2026-12-01T04:05:06Z", visit_at: "2026-12-07T09:58:01Z", visit_yclid: "1234567890123456789",
    } };
    vi.useFakeTimers({ now: Date.parse("2026-12-07T12:00:00Z") });
    try {
      const h = render(q);
      expect(h).toContain("07:05:06 МСК");
      expect(h).toContain("12:58:01 МСК");
      expect(h).not.toContain(q.attribution.visit_yclid);
      expect(render(q, false)).not.toContain("12:58:01 МСК");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("reservationActions — проданное этой заявкой", () => {
  it("все предметы проданы по заявке — не «резерв недоступен», а продано здесь", () => {
    const r = reservationActions([{ id: "a", slug: "v", title_ru: "Ваза", status: "sold", reserved_here: false, sold_here: true }]);
    expect(r).toEqual({ canReserve: false, canSettle: false, blocked: [], soldHere: true });
  });
});
