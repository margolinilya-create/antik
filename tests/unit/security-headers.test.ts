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

  it.each(["/admin", "/admin/inquiries", "/admin/items/1/edit", "/login", "/login/verify"])(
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

  it.each(["/", "/login/verify", "/admin/security"])("локальные отчёты CSP для %s", async (path) => {
    const headers = headersFor(await rules(), path);
    expect(headers["Content-Security-Policy-Report-Only"]).toContain("report-uri /api/csp-report");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("отчёт CSP не записывает адрес и содержимое запроса", async () => {
    const { POST } = await import("@/app/api/csp-report/route");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const body = "private@example.test";
      const post = (type: string) => POST(new Request("https://example.test/api/csp-report", {
        method: "POST", headers: { "Content-Type": type }, body,
      }));
      expect((await post("text/plain")).status).toBe(415);
      expect((await post("application/csp-report")).status).toBe(204);
      expect((await post("application/csp-report")).status).toBe(204);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(warn.mock.calls)).not.toContain(body);
    } finally {
      warn.mockRestore();
    }
  });

  it("noindex для копий на *.vercel.app сохранён", async () => {
    const noindex = (await rules("https://reliqua.ru")).find((r) => r.has);
    expect(noindex?.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
  });
});
