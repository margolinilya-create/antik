import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ErrorPage from "@/app/error";

/**
 * /catalog и /search стримятся (loading.tsx) и начинаются с 200: при сбое БД ответ — страница
 * ошибки со статусом 200. Индексировать её нельзя (CLAUDE.md §8).
 */
describe("app/error.tsx", () => {
  it("страница ошибки закрыта от индексации", () => {
    const html = renderToStaticMarkup(createElement(ErrorPage, { error: new Error("x"), reset: () => {} }));
    expect(html).toContain('<meta name="robots" content="noindex"/>');
    expect(html.match(/name="robots"/g)).toHaveLength(1);
    expect(html).toContain("Что-то пошло не так");
  });
});
