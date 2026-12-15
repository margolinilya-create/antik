import { beforeEach, describe, expect, it, vi } from "vitest";
import { inquiryParams, inboxHref, inquiryRange } from "@/lib/admin/inquiry-filters";
import { inquiryQuery, saveInquirySearch } from "@/lib/admin/inquiry-search";

const jar = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));

beforeEach(() => {
  jar.set.mockClear();
  jar.get.mockReset();
});

describe("фильтры заявок", () => {
  it("при переходах переносится только идентификатор поиска", () => {
    const id = crypto.randomUUID();
    const params = inquiryParams({ type: "offer", status: "new", search: "user@example.com", item: "нет", query: "79001111111" });
    expect(inboxHref(params, 2, id)).toBe("/admin/inquiries?status=new&type=offer&id=" + id + "&page=2");
  });

  it("начало и конец периода включают оба дня по Москве", () => {
    expect(inquiryRange(inquiryParams({ from: "2026-12-01", to: "2026-12-31" }))).toEqual({
      start: "2026-12-01T00:00:00+03:00", end: "2026-12-31T21:00:00.000Z",
    });
    expect(inquiryParams({ from: "2026-02-29", to: "01.03.2026" })).toMatchObject({ from: undefined, to: undefined });
  });

  it("поиск привязан к пользователю, истечение срока не снимает фильтр молча", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    try {
      const search = await saveInquirySearch("owner", "  user@example.com ");
      const params = inquiryParams({ search, type: "offer" });
      expect(inboxHref(params)).not.toContain("example.com");
      expect(jar.set).toHaveBeenCalledWith(expect.any(String), expect.any(String),
        expect.objectContaining({ httpOnly: true, sameSite: "strict", path: "/admin/inquiries" }));
      jar.get.mockReturnValue({ value: jar.set.mock.calls[0][1] });
      expect(await inquiryQuery("owner", params)).toMatchObject({ query: "user@example.com", type: "offer" });
      expect(await inquiryQuery("manager", params)).toBeNull();
      now.mockReturnValue(1_000 + 15 * 60 * 1000 - 1);
      expect(await inquiryQuery("owner", params)).toMatchObject({ query: "user@example.com" });
      now.mockReturnValue(1_000 + 15 * 60 * 1000);
      expect(await inquiryQuery("owner", params)).toBeNull();
    } finally { now.mockRestore(); }
  });
});
