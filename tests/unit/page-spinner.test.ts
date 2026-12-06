import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PageSpinner } from "@/components/ui/PageSpinner";
import AdminLoading from "@/app/(admin)/admin/loading";

describe("PageSpinner", () => {
  it("объявляется скринридеру как статус с текстом «Загрузка…»", () => {
    const html = renderToStaticMarkup(PageSpinner());
    expect(html).toMatch(/^<div[^>]*role="status"/);
    expect(html).toMatch(/<span class="sr-only">Загрузка…<\/span>/);
    expect(html).not.toContain("aria-label");
  });

  it("админка показывает индикатор при переходах", () => {
    expect(renderToStaticMarkup(AdminLoading())).toBe(renderToStaticMarkup(PageSpinner()));
  });
});
