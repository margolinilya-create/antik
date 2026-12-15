import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LinkedItem } from "@/lib/queries/admin";

const revalidateItems = vi.hoisted(() => vi.fn(async () => {}));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("@/lib/admin/revalidate", () => ({ revalidateItems }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { ensureAdmin: async () => admin, ensureOwner: async () => admin, getAdminUser: async () => admin };
});
const rpc = vi.hoisted(() => vi.fn());
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

import { cancelInquirySale, markInquirySold, releaseInquiryReservation, reserveFromInquiry } from "@/app/(admin)/admin/inquiries/actions";
import { reservationActions } from "@/lib/admin/reservation";
import { reservationErrorMessage } from "@/lib/admin/errors";

const VERSION = "2026-12-10T12:00:00Z";
const Q = "72000000-0000-4000-8000-000000000001";
const A = "71000000-0000-4000-8000-000000000001";
const B = "71000000-0000-4000-8000-000000000002";
const item = (over: Partial<LinkedItem>): LinkedItem => ({
  id: A, slug: "vaza", title_ru: "Ваза", status: "in_stock", reserved_here: false, sold_here: false, ...over,
});

beforeEach(() => {
  rpc.mockReset();
  revalidateItems.mockClear();
  revalidatePath.mockClear();
});

describe("reservationActions", () => {
  it("все в наличии — можно резервировать", () => {
    expect(reservationActions([item({}), item({ id: "b", slug: "b" })])).toEqual({
      canReserve: true, canSettle: false, blocked: [], soldHere: false,
    });
  });
  it("резерв этой заявки — «Продано» и «Снять резерв»", () => {
    const r = reservationActions([item({ status: "reserved", reserved_here: true })]);
    expect(r).toMatchObject({ canReserve: false, canSettle: true });
  });
  it("предмет занят другой заявкой или продан — резерв недоступен, видно какой", () => {
    const sold = item({ id: "b", title_ru: "Кресло", status: "sold" });
    const r = reservationActions([item({}), sold]);
    expect(r.canReserve).toBe(false);
    expect(r.blocked).toEqual([sold]);
  });
  it("без предметов — ничего", () => {
    expect(reservationActions([])).toEqual({ canReserve: false, canSettle: false, blocked: [], soldHere: false });
  });
});

describe("reservationErrorMessage", () => {
  it("коды RPC по-русски, занятые предметы — по именам", () => {
    expect(reservationErrorMessage("RQ002", "Ваза, Кресло")).toBe(
      "Резерв не поставлен: не в наличии — Ваза, Кресло. Остальные предметы заявки не тронуты.",
    );
    expect(reservationErrorMessage("RQ001")).toMatch(/нет предметов/);
    expect(reservationErrorMessage("RQ003")).toMatch(/закрыта/);
    expect(reservationErrorMessage("RQ004")).toMatch(/нет активного резерва/);
    expect(reservationErrorMessage("42501")).toBe("Нет доступа");
    expect(reservationErrorMessage(undefined)).toMatch(/Не удалось/);
  });
});

describe("действия резерва", () => {
  it("возврат в продажу передаёт версию и полный состав", async () => {
    expect((await cancelInquirySale(Q, VERSION, [])).error).toBeTruthy();
    expect((await reserveFromInquiry(Q, "", [A])).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: [A], error: null });
    expect(await cancelInquirySale(Q, VERSION, [A])).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("cancel_inquiry_sale", {
      p_expected_item_ids: [A], p_expected_updated_at: VERSION, p_inquiry_id: Q,
    });
  });
  it("резерв проверяет UUID всех показанных позиций", async () => {
    for (const bad of [[], [A, "slug"], [A, A]]) {
      expect((await reserveFromInquiry(Q, VERSION, bad)).error).toMatch(/состав/);
    }
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: null, error: { code: "RQ008" } });
    expect((await reserveFromInquiry(Q, VERSION, [B, A])).error).toMatch(/изменились/);
    expect(rpc).toHaveBeenCalledWith("change_inquiry_reservation", {
      p_expected_item_ids: [B, A], p_expected_updated_at: VERSION, p_inquiry_id: Q, p_action: "reserve",
    });
    expect(revalidateItems).not.toHaveBeenCalled();
  });

  it("чужой id — без RPC", async () => {
    expect((await reserveFromInquiry("1 or 1=1", VERSION, [A])).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    [reserveFromInquiry, "reserve"],
    [markInquirySold, "sold"],
    [releaseInquiryReservation, "released"],
  ] as const)("%o → RPC %s и ревалидация затронутых предметов", async (action, fn) => {
    rpc.mockResolvedValue({ data: [A], error: null });
    expect(await action(Q, VERSION, [A])).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("change_inquiry_reservation", { p_inquiry_id: Q, p_action: fn, p_expected_updated_at: VERSION, p_expected_item_ids: [A] });
    expect(revalidateItems).toHaveBeenCalledWith(expect.anything(), [A]);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/inquiries");
  });

  it.each(["RQ001", "RQ002", "RQ003", "RQ004", "RQ008", "RQ010", "P0002", "42501"])("ожидаемый отказ %s — не в журнал", async (code) => {
    logError.mockClear();
    rpc.mockResolvedValue({ data: null, error: { code, message: "x", details: "Ваза" } });
    expect((await markInquirySold(Q, VERSION, [A])).error).toBeTruthy();
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    [reserveFromInquiry, "reserveFromInquiry"],
    [markInquirySold, "markInquirySold"],
    [releaseInquiryReservation, "releaseInquiryReservation"],
  ] as const)("сбой %o — прежний текст, в журнал только scope и code", async (action, scope) => {
    logError.mockClear();
    rpc.mockResolvedValue({ data: null, error: { code: "42883", message: "function does not exist", details: "x" } });
    expect(await action(Q, VERSION, [A])).toEqual({ error: "Не удалось изменить резерв. Попробуйте ещё раз." });
    expect(logError).toHaveBeenCalledTimes(1);
    const [, ctx] = logError.mock.calls[0];
    expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
    expect(ctx).toEqual({ scope, code: "42883" });
  });

  it("отказ RPC — понятный текст, без ревалидации", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "RQ002", message: "items not available", details: "Ваза" } });
    expect((await reserveFromInquiry(Q, VERSION, [A])).error).toMatch(/не в наличии — Ваза/);
    expect(revalidateItems).not.toHaveBeenCalled();
  });
});
