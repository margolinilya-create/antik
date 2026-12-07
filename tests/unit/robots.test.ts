import { describe, expect, it } from "vitest";
import { buildRobotsTxt, vercelNoindexHeaders } from "@/lib/seo/robots";

describe("buildRobotsTxt", () => {
  const txt = buildRobotsTxt("https://reliqua.ru/");

  it("закрывает служебные разделы", () => {
    for (const p of ["/admin", "/api", "/login"]) {
      expect(txt).toContain(`Disallow: ${p}\n`);
    }
  });

  it("корзину не закрывает: робот должен увидеть её noindex (иначе URL попадёт в индекс без содержимого)", () => {
    expect(txt).not.toContain("/cart");
  });

  it("склеивает метки рекламы и сортировку каталога для Яндекса", () => {
    expect(txt).toContain(
      "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&utm_referrer&yclid&ysclid&gclid&fbclid&_openstat&from\n",
    );
    expect(txt).toContain("Clean-param: sort /catalog\n");
  });

  it("указывает sitemap без двойного слэша", () => {
    expect(txt).toContain("Sitemap: https://reliqua.ru/sitemap.xml\n");
  });
});

describe("vercelNoindexHeaders", () => {
  it("свой домен → noindex для *.vercel.app", () => {
    const rules = vercelNoindexHeaders("https://reliqua.ru");
    expect(rules).toHaveLength(1);
    expect(rules[0].has[0].value).toBe(".*\\.vercel\\.app");
    expect(rules[0].headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
  });

  it("сайт ещё на vercel.app или локально → без правила", () => {
    expect(vercelNoindexHeaders("https://antik-one.vercel.app")).toEqual([]);
    expect(vercelNoindexHeaders("http://localhost:3000")).toEqual([]);
  });
});
