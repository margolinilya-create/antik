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

import { markInquirySold, releaseInquiryReservation, reserveFromInquiry } from "@/app/(admin)/admin/inquiries/actions";
import { reservationActions } from "@/lib/admin/reservation";
import { reservationErrorMessage } from "@/lib/admin/errors";

const Q = "72000000-0000-4000-8000-000000000001";
const A = "71000000-0000-4000-8000-000000000001";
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
  it("чужой id — без RPC", async () => {
    expect((await reserveFromInquiry("1 or 1=1")).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    [reserveFromInquiry, "reserve_from_inquiry"],
    [markInquirySold, "mark_inquiry_sold"],
    [releaseInquiryReservation, "release_inquiry_reservation"],
  ] as const)("%o → RPC %s и ревалидация затронутых предметов", async (action, fn) => {
    rpc.mockResolvedValue({ data: [A], error: null });
    expect(await action(Q)).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith(fn, { p_inquiry_id: Q });
    expect(revalidateItems).toHaveBeenCalledWith(expect.anything(), [A]);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/inquiries");
  });

  it.each(["RQ001", "RQ002", "RQ003", "RQ004", "P0002", "42501"])("ожидаемый отказ %s — не в журнал", async (code) => {
    logError.mockClear();
    rpc.mockResolvedValue({ data: null, error: { code, message: "x", details: "Ваза" } });
    expect((await markInquirySold(Q)).error).toBeTruthy();
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    [reserveFromInquiry, "reserveFromInquiry"],
    [markInquirySold, "markInquirySold"],
    [releaseInquiryReservation, "releaseInquiryReservation"],
  ] as const)("сбой %o — прежний текст, в журнал только scope и code", async (action, scope) => {
    logError.mockClear();
    rpc.mockResolvedValue({ data: null, error: { code: "42883", message: "function does not exist", details: "x" } });
    expect(await action(Q)).toEqual({ error: "Не удалось изменить резерв. Попробуйте ещё раз." });
    expect(logError).toHaveBeenCalledTimes(1);
    const [, ctx] = logError.mock.calls[0];
    expect(Object.keys(ctx as object).sort()).toEqual(["code", "scope"]);
    expect(ctx).toEqual({ scope, code: "42883" });
  });

  it("отказ RPC — понятный текст, без ревалидации", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "RQ002", message: "items not available", details: "Ваза" } });
    expect((await reserveFromInquiry(Q)).error).toMatch(/не в наличии — Ваза/);
    expect(revalidateItems).not.toHaveBeenCalled();
  });
});
