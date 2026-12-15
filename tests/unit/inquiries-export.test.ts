import { beforeEach, describe, expect, it, vi } from "vitest";

const owner = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/supabase/auth", async () => {
  const real = await vi.importActual<typeof import("@/lib/supabase/auth")>("@/lib/supabase/auth");
  return { AdminAccessError: real.AdminAccessError, ensureOwner: owner.fn };
});
const list = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock("@/lib/queries/admin", () => ({ listInquiriesForExport: list.fn }));

import { NextRequest } from "next/server";
import { AdminAccessError } from "@/lib/supabase/auth";
import { GET } from "@/app/(admin)/admin/inquiries/export/route";
import { inquiriesCsv } from "@/lib/admin/inquiry-csv";
import type { AdminInquiry } from "@/lib/queries/admin";

const inquiry = (over: Partial<AdminInquiry> = {}): AdminInquiry => ({
  id: "q1", inquiry_no: 127, item_id: null, type: "offer", status: "new", customer_name: "Анна",
  phone: "+70000000000", email: "anna@example.com", telegram: null, message_ru: "Добрый день",
  offer_amount: 1000, admin_note: null, total_estimate: 5000,
  items_snapshot: [{ item_id: null, slug: "vaza", title: "Ваза", price: 5000 }],
  source: "offer", attribution: { utm_source: "yandex" }, item: { title_ru: "Кресло", slug: "kreslo" },
  updated_at: "2026-12-10T10:00:00Z", created_at: "2026-12-06T10:00:00Z", linked_items: [],
  ...over,
});

beforeEach(() => {
  owner.fn.mockReset();
  list.fn.mockReset();
  owner.fn.mockResolvedValue({ id: "u1", role: "owner", email: null, full_name: null });
  list.fn.mockResolvedValue([inquiry()]);
});

describe("inquiriesCsv", () => {
  it("русские колонки, московское время, без цены и ориентира", () => {
    const csv = inquiriesCsv([inquiry()]);
    const [header, row] = csv.slice(1).split("\r\n");
    expect(header).toBe(
      "Дата;Тип;Статус;Имя;Телефон;Email;Telegram;Предметы;Сообщение;Предложение покупателя, ₽;Источник визита;Форма;Заметка;Номер заявки",
    );
    expect(row).toContain("06.12.2026, 13:00:00;Предложение;Новая;Анна;'+70000000000;anna@example.com");
    expect(row).toContain("Кресло, Ваза");
    expect(row).toContain(";1000;");
    expect(row.endsWith(";127")).toBe(true);
    expect(row).not.toContain("5000");
  });
});

describe("GET /admin/inquiries/export", () => {
  const req = (qs = "") => new NextRequest(`http://127.0.0.1:4187/admin/inquiries/export${qs}`);

  it("владелец получает CSV с фильтрами из URL", async () => {
    const res = await GET(req("?status=new&type=offer&evil=1"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(list.fn).toHaveBeenCalledWith({ status: "new", type: "offer" });
  });

  it("мусор в фильтрах игнорируется", async () => {
    await GET(req("?status=drop&type=__proto__"));
    expect(list.fn).toHaveBeenCalledWith({ status: undefined, type: undefined });
  });

  it("сбой сборки → 500 с коротким текстом, без частичного CSV", async () => {
    list.fn.mockRejectedValue(new Error("boom"));
    const res = await GET(req());
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(await res.text()).toBe("Не удалось собрать выгрузку. Попробуйте ещё раз.");
  });

  it.each([
    ["forbidden", 401],
    ["owner-only", 403],
  ] as const)("%s → %i, данные не читаются", async (reason, status) => {
    owner.fn.mockRejectedValue(new AdminAccessError(reason));
    const res = await GET(req());
    expect(res.status).toBe(status);
    expect(list.fn).not.toHaveBeenCalled();
  });
});
