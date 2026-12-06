import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PageSpinner } from "@/components/ui/PageSpinner";

describe("PageSpinner", () => {
  it("объявляется скринридеру как статус с текстом «Загрузка…»", () => {
    const html = renderToStaticMarkup(PageSpinner());
    expect(html).toMatch(/^<div[^>]*role="status"/);
    expect(html).toMatch(/<span class="sr-only">Загрузка…<\/span>/);
    expect(html).not.toContain("aria-label");
  });

  it("у админки нет loading.tsx: Suspense над страницами вешает обновление после server action", () => {
    // React 19.2 теряет «пинг» перехода, приостановленного внутри уже показанной
    // Suspense-границы: после server action / router.refresh() страница админки
    // не обновлялась до следующего клика (CLAUDE.md §8, §10).
    const admin = path.join(process.cwd(), "app/(admin)");
    expect(existsSync(admin)).toBe(true);
    const loading = readdirSync(admin, { recursive: true, encoding: "utf8" }).filter((f) =>
      /(^|[\\/])loading\.(tsx|jsx|ts|js)$/.test(f),
    );
    expect(loading).toEqual([]);
  });
});
