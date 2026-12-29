import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { freshVisit, paidVisit, withVisit } from "@/lib/attribution";
import { qualificationState, sameReceipts, receiptLine } from "@/lib/admin/qualified-lead";
import { checkQualificationAccess, qualifyInquiry } from "@/app/(admin)/admin/inquiries/qualify";

const mock = vi.hoisted(() => ({ owner: vi.fn(), get: vi.fn(), edit: vi.fn(), upload: vi.fn(), check: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/auth", () => ({ ensureOwner: mock.owner }));
vi.mock("@/lib/queries/admin", () => ({ getInquiry: mock.get }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mock.edit }) }));
vi.mock("@/lib/admin/metrica-upload", () => ({ uploadQualification: mock.upload, checkMetricaHistory: mock.check }));

const start = Date.parse("2026-10-10T10:00:00Z");
const now = start + 900_000;
const click = "12345678901234567890";
const ad = "https://example.test/?utm_source=yandex&utm_medium=cpc&utm_campaign=search_items&yclid=" + click;
const visit = { visit_yclid: click, visit_at: new Date(start).toISOString() };
const base = {
  id: "00000000-0000-4000-8000-000000000001",
  source: "cart", type: "reserve", status: "in_progress", attribution: visit,
  created_at: new Date(start + 300_000).toISOString(),
  updated_at: new Date(start + 450_000).toISOString(),
  admin_note: "Оставить заметку",
};
let inquiry = { ...base };
const csv = `Yclid,Target,DateTime\r\n${click},lead_cart_qualified,${now / 1000}\r\n`;
const run = (mode: "csv" | "send") => qualifyInquiry(base.id, inquiry.updated_at, mode);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "");
  vi.resetAllMocks();
  inquiry = { ...base };
  mock.get.mockImplementation(async () => ({ inquiry: { ...inquiry } }));
  mock.edit.mockImplementation(async (_, args) => {
    if (args.p_expected_updated_at !== inquiry.updated_at) return { data: false };
    inquiry.admin_note = args.p_note;
    inquiry.updated_at = new Date(Date.parse(inquiry.updated_at) + 1).toISOString();
    return { data: true };
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("отдельный клик текущего документа не меняет первое касание", () => {
  expect(paidVisit(new URL(ad), start, now)).toEqual(visit);
  const form = new FormData();
  for (const [k, v] of Object.entries(visit)) form.set(k, v);
  const first = { ref: "example.test", yclid: "999" };
  expect(withVisit(first, form, now)).toEqual({ ...first, ...visit });
  expect(withVisit(null, form, now)).toBeNull();
  expect(withVisit(first, form, start + 1800_000)).toEqual(first);
  form.set("visit_yclid", "=1+2");
  expect(withVisit(first, form, now)).toEqual(first);
});

it("не переносит другой канал, конфликтующие метки или несвежий клик", () => {
  for (const url of [ad + "&gclid=321", ad + "&yclid=321", ad.replace("cpc", "organic"), ad + "&ysclid=12"]) {
    expect(paidVisit(new URL(url), start, now)).toBeNull();
  }
  expect(freshVisit(click, start, start - 1)).toBe(false);
  expect(freshVisit(click, start, start + 1800_000)).toBe(false);
  expect(qualificationState({ ...base, attribution: { yclid: click } }, now)).toBe("unverified");
  expect(qualificationState({ ...base, source: "other" }, now)).toBe("unverified");
  expect(qualificationState(base, start + 20 * 86400_000)).toBe("expired");
});

it("сначала владелец, затем актуальная заявка, состояние и режим", async () => {
  mock.owner.mockRejectedValueOnce(new Error());
  expect((await run("csv")).error).toBeTruthy();
  expect(mock.get).not.toHaveBeenCalled();
  expect((await run("send")).error).toBeTruthy();
  expect((await qualifyInquiry(base.id, "old", "csv")).error).toBeTruthy();
  for (const status of ["new", "lost"]) {
    inquiry.status = status;
    expect((await run("csv")).error).toBeTruthy();
  }
  expect(mock.edit).not.toHaveBeenCalled();
  expect(mock.upload).not.toHaveBeenCalled();
});

it("CSV содержит только метку, отдельную цель и время подтверждения. Копия неизменна", async () => {
  expect(await run("csv")).toEqual({ csv });
  expect(inquiry.admin_note).toBe(base.admin_note + "\n" + receiptLine("prepared", now / 1000));
  vi.setSystemTime(now + 600_000);
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "mock");
  expect(await run("csv")).toEqual({ csv });
  expect((await run("send")).error).toBeTruthy();
  expect(mock.edit).toHaveBeenCalledTimes(1);
  expect(mock.upload).not.toHaveBeenCalled();
  expect(sameReceipts(inquiry.admin_note, "Другая заметка")).toBe(false);
  expect(sameReceipts(inquiry.admin_note, inquiry.admin_note + "\nКомментарий")).toBe(true);
});

it("двойное нажатие или две вкладки дают только одну передачу", async () => {
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "mock");
  mock.upload.mockResolvedValue(true);
  const results = await Promise.all([run("send"), run("send")]);
  expect(results.filter((r) => r.sent)).toHaveLength(1);
  expect(mock.upload).toHaveBeenCalledExactlyOnceWith(csv, base.id);
  expect(qualificationState(inquiry, now)).toBe("sent");
  expect((await run("send")).error).toBeTruthy();
  expect(mock.upload).toHaveBeenCalledTimes(1);
});

it("при неизвестном ответе блокирует и повторную отправку, и CSV", async () => {
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "mock");
  mock.upload.mockRejectedValueOnce(new Error());
  expect((await run("send")).error).toBeTruthy();
  expect(qualificationState(inquiry, now)).toBe("pending");
  expect((await run("send")).error).toBeTruthy();
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "");
  expect((await run("csv")).error).toBeTruthy();
  expect(mock.upload).toHaveBeenCalledTimes(1);
});

it("проверка доступа не читает заявку и не вызывает отправку", async () => {
  mock.owner.mockRejectedValueOnce(new Error());
  expect(await checkQualificationAccess()).toContain("только владельцу");
  expect(mock.check).not.toHaveBeenCalled();
  mock.check.mockResolvedValueOnce("Доступ есть");
  expect(await checkQualificationAccess()).toBe("Доступ есть");
  expect(mock.check).toHaveBeenCalledTimes(1);
  expect(mock.get).not.toHaveBeenCalled();
  expect(mock.edit).not.toHaveBeenCalled();
  expect(mock.upload).not.toHaveBeenCalled();
});
