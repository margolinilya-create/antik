import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCustomRoute } from "next/dist/lib/build-custom-route";

type Rule = { source: string; has?: unknown[]; headers: { key: string; value: string }[] };

async function rules(siteUrl?: string): Promise<Rule[]> {
  vi.resetModules();
  if (siteUrl) vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
  const { default: config } = await import("@/next.config");
  return (await config.headers!()) as Rule[];
}

/** Заголовки ответа на путь — source компилирует тот же код, что и Next. Правила по хосту — отдельно. */
function headersFor(list: Rule[], path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of list) {
    if (r.has) continue;
    const { regex } = buildCustomRoute("header", r as never) as unknown as { regex: string };
    if (new RegExp(regex).test(path)) for (const h of r.headers) out[h.key] = h.value;
  }
  return out;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("next.config headers() — заголовки безопасности", () => {
  it.each(["/", "/catalog", "/item/vaza", "/admin", "/login", "/api/revalidate", "/robots.txt"])(
    "%s — X-Content-Type-Options: nosniff",
    async (path) => {
      expect(headersFor(await rules(), path)["X-Content-Type-Options"]).toBe("nosniff");
    },
  );

  it.each(["/admin", "/admin/inquiries", "/admin/items/1/edit", "/login"])(
    "%s — во фрейме не открывается",
    async (path) => {
      const h = headersFor(await rules(), path);
      expect(h["X-Frame-Options"]).toBe("DENY");
      expect(h["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
    },
  );

  it.each(["/", "/catalog", "/item/vaza", "/journal/kak", "/administrator", "/login-help"])(
    "%s — витрину не закрываем: карта кликов и Вебвизор Метрики открывают её во фрейме",
    async (path) => {
      const h = headersFor(await rules(), path);
      expect(h["X-Frame-Options"]).toBeUndefined();
      expect(h["Content-Security-Policy"]).toBeUndefined();
    },
  );

  it("noindex для копий на *.vercel.app сохранён", async () => {
    const noindex = (await rules("https://reliqua.ru")).find((r) => r.has);
    expect(noindex?.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
  });
});
