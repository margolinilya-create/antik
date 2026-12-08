import { describe, expect, it } from "vitest";
import { isUuid } from "@/lib/admin/ids";
import { likePattern, orIlike } from "@/lib/admin/search";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  INQUIRY_STATUS_LABEL,
  INQUIRY_TYPE_LABEL,
  parseInquiryStatus,
  parseInquiryType,
} from "@/lib/admin/labels";
import { accessDeniedResponse } from "@/lib/admin/access";
import { AdminAccessError } from "@/lib/supabase/auth";

describe("isUuid", () => {
  it("принимает uuid в любом регистре и отвергает остальное", () => {
    expect(isUuid("00000000-0000-4000-8000-0000000000A1")).toBe(true);
    expect(isUuid("1; drop table")).toBe(false);
    expect(isUuid(42)).toBe(false);
  });
});

describe("likePattern", () => {
  it("экранирует спецсимволы LIKE и обрезает пробелы", () => {
    expect(likePattern("  100%_ваза\\ ")).toBe("%100\\%\\_ваза\\\\%");
  });
  it("пустой запрос → null", () => {
    expect(likePattern("   ")).toBeNull();
    expect(likePattern(undefined)).toBeNull();
  });
  it("длинный запрос режется до 100 символов", () => {
    expect(likePattern("а".repeat(300))).toBe(`%${"а".repeat(100)}%`);
  });
});

describe("orIlike", () => {
  it("значение в кавычках: запятая и скобки не ломают фильтр .or()", () => {
    expect(orIlike(["a", "b"], "Kister, (Scheibe)")).toBe('a.ilike."%Kister, (Scheibe)%",b.ilike."%Kister, (Scheibe)%"');
  });
  it("кавычка и обратный слэш внутри кавычек экранируются", () => {
    expect(orIlike(["a"], 'x"y\\')).toBe('a.ilike."%x\\"y\\\\\\\\%"');
  });
  it("пустой запрос → null", () => {
    expect(orIlike(["a"], "  ")).toBeNull();
  });
  it("поиск справочника марок строит .or() только через orIlike", () => {
    const src = readFileSync(path.resolve(__dirname, "../../lib/queries/admin-reference.ts"), "utf8");
    expect(src).not.toMatch(/\.ilike\.\$\{/);
  });
});

describe("подписи заявок", () => {
  it("тип и статус из URL: только известные значения", () => {
    expect(parseInquiryType("waitlist")).toBe("waitlist");
    expect(parseInquiryType("constructor")).toBeUndefined();
    expect(parseInquiryStatus("won")).toBe("won");
    expect(parseInquiryStatus(["new"])).toBeUndefined();
  });
  it("у каждого типа и статуса есть русская подпись", () => {
    expect(INQUIRY_TYPE_LABEL.sourcing).toBe("Подбор");
    expect(INQUIRY_STATUS_LABEL.in_progress).toBe("В работе");
  });
});

describe("accessDeniedResponse", () => {
  it("нет сессии / не админ → 401, не владелец → 403, без кеша", () => {
    const r401 = accessDeniedResponse(new AdminAccessError("forbidden"));
    const r403 = accessDeniedResponse(new AdminAccessError("owner-only"));
    expect(r401.status).toBe(401);
    expect(r403.status).toBe(403);
    expect(r403.headers.get("cache-control")).toBe("no-store");
  });
  it("чужая ошибка пробрасывается", () => {
    expect(() => accessDeniedResponse(new Error("сеть"))).toThrow("сеть");
  });
});
