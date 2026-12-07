import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Выгрузки CSV (D10): сбой не глотается молча. QueryError уже записан там, где возник (`must` /
 * `fetchAllRows`), — второй записи нет; любое другое исключение — одна запись `{ scope, code }`.
 * Ответ в обоих случаях — короткий 500 без частичного CSV.
 */
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/auth", async () => {
  const real = await vi.importActual<typeof import("@/lib/supabase/auth")>("@/lib/supabase/auth");
  return {
    AdminAccessError: real.AdminAccessError,
    ensureOwner: async () => ({ id: "u1", role: "owner", email: null, full_name: null }),
  };
});
const lists = vi.hoisted(() => ({ inquiries: vi.fn(), subscribers: vi.fn() }));
vi.mock("@/lib/queries/admin", () => ({ listInquiriesForExport: lists.inquiries }));
vi.mock("@/lib/queries/admin-subscribers", () => ({ listSubscribersForExport: lists.subscribers }));

import { NextRequest } from "next/server";
import { QueryError } from "@/lib/queries/result";
import { GET as inquiriesExport } from "@/app/(admin)/admin/inquiries/export/route";
import { GET as subscribersExport } from "@/app/(admin)/admin/subscribers/export/route";

const routes = [
  ["inquiriesExport", lists.inquiries, () => inquiriesExport(new NextRequest("http://127.0.0.1:4187/admin/inquiries/export"))],
  ["subscribersExport", lists.subscribers, () => subscribersExport()],
] as const;

beforeEach(() => {
  logError.mockClear();
  lists.inquiries.mockReset();
  lists.subscribers.mockReset();
});

describe.each(routes)("%s: сбой выгрузки", (scope, list, run) => {
  it("не QueryError — одна запись в лог (scope, код), ответ 500", async () => {
    list.mockRejectedValue(Object.assign(new TypeError("Анна, +70000000000"), { code: "ECONNRESET" }));
    const res = await run();
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = logError.mock.calls[0];
    expect(message).toBe(`${scope} failed`);
    expect(ctx).toEqual({ scope, code: "ECONNRESET" });
  });

  it("QueryError — уже записан в месте сбоя, второй записи нет; ответ 500", async () => {
    list.mockRejectedValue(new QueryError("listForExport", "57014"));
    const res = await run();
    expect(res.status).toBe(500);
    expect(await res.text()).toBe("Не удалось собрать выгрузку. Попробуйте ещё раз.");
    expect(logError).not.toHaveBeenCalled();
  });
});
