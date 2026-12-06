import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { firstItemPath } from "./helpers";

// Automated WCAG 2 A/AA scan of key pages. Fails on serious/critical issues.
// The item page is resolved from the catalog — slugs are live data.
const PAGES = ["/", "/catalog", "item", "/sell", "/faq"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

for (const path of PAGES) {
  test(`a11y: ${path}`, async ({ page }) => {
    await page.goto(path === "item" ? await firstItemPath(page) : path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(
      serious,
      JSON.stringify(
        serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
        null,
        2,
      ),
    ).toEqual([]);
  });
}
