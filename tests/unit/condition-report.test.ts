import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConditionReport } from "@/components/item/ConditionReport";

const html = (props: Parameters<typeof ConditionReport>[0]) => renderToStaticMarkup(createElement(ConditionReport, props));

describe("ConditionReport", () => {
  it("нет ни оценки, ни описания — блока нет", () => {
    expect(html({ grade: null, note: null, status: "in_stock" })).toBe("");
    expect(html({ grade: null, note: "   ", status: "in_stock" })).toBe("");
  });

  it("оценка, описание с переносами и ссылка на запрос фото", () => {
    const out = html({ grade: "good", note: "Скол на ножке.\nРеставрации нет.", status: "in_stock" });
    expect(out).toMatch(/<section aria-labelledby="sostoyanie"/);
    expect(out).toContain(">Состояние</h2>");
    expect(out).toContain("Скол на ножке.\nРеставрации нет.");
    expect(out).toContain("whitespace-pre-line");
    expect(out).toMatch(/<a href="#zapros-media"[^>]*>Запросить фото и отчёт о состоянии<\/a>/);
  });

  it("у проданного предмета ссылки на запрос нет", () => {
    expect(html({ grade: "good", note: null, status: "sold" })).not.toContain("zapros-media");
  });
});
