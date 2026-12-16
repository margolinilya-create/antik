import { describe, expect, it } from "vitest";
import { shouldServeStreamingMetadata } from "next/dist/server/lib/streaming-metadata";
import nextConfig from "@/next.config";
import { buildRobotsTxt, vercelNoindexHeaders } from "@/lib/seo/robots";

describe("метаданные в исходном head для поисковых роботов", () => {
  const pattern = nextConfig.htmlLimitedBots?.source;

  it.each(["Googlebot/2.1", "Google-InspectionTool/1.0", "YandexBot/3.0", "bingbot/2.0", "Twitterbot/1.0"])(
    "%s получает метаданные до начала потока",
    (bot) => {
      expect(shouldServeStreamingMetadata(`Mozilla/5.0 (compatible; ${bot})`, pattern)).toBe(false);
    },
  );

  it("обычный браузер сохраняет потоковую загрузку", () => {
    expect(shouldServeStreamingMetadata("Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36", pattern)).toBe(true);
  });
});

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
