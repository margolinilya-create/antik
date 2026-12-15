import { describe, expect, it } from "vitest";
import { contactKind, contactLink, moscowDay } from "@/lib/admin/interests";
import { interestInput } from "@/lib/validation/interests";

describe("интерес к предмету", () => {
  const values = {
    item_id: "71000000-0000-4000-8000-000000000040",
    inquiry_id: null, contact: "  +7 900 000 00 01  ", customer_name: " Елена ",
    note: " позвонить ", state: "interested", follow_up_on: "2026-12-15",
  };
  it("нужны имя, предмет и реальный способ связи", () => {
    expect(interestInput.parse(values)).toMatchObject({ customer_name: "Елена", note: "позвонить", contact: "+7 900 000 00 01" });
    for (const patch of [{ customer_name: " " }, { item_id: "no" }, { contact: " " }, { follow_up_on: "2026-02-31" }]) {
      expect(interestInput.safeParse({ ...values, ...patch }).success).toBe(false);
    }
  });
  it("закрытие убирает напоминание", () => {
    expect(interestInput.parse({ ...values, state: "closed" }).follow_up_on).toBeNull();
  });
  it("ссылки используют только телефон, почту и имя Telegram", () => {
    expect(contactKind("@anna_test")).toBe("telegram");
    expect(contactLink("@anna_test")).toBe("https://t.me/anna_test");
    expect(contactLink("+7 (900) 000-00-01")).toBe("tel:+79000000001");
    expect(contactLink("a@b.test")).toBe("mailto:a@b.test");
    expect(contactLink("javascript:alert(1)")).toBeUndefined();
  });
  it("день следующего контакта считается по Москве", () => {
    expect(moscowDay(new Date("2026-12-14T21:15:00Z"))).toBe("2026-12-15");
  });
});
