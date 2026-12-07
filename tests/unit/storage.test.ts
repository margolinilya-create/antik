import { describe, it, expect, vi, afterEach } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("imageUrl", () => {
  it("uses NEXT_PUBLIC_SUPABASE_STORAGE_URL when set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "https://cdn.example.test");
    const { imageUrl } = await import("@/lib/supabase/storage");
    expect(imageUrl("items/1/a.jpg")).toBe(
      "https://cdn.example.test/storage/v1/object/public/item-images/items/1/a.jpg",
    );
  });
  it("falls back to the Supabase URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "");
    const { imageUrl } = await import("@/lib/supabase/storage");
    expect(imageUrl("items/1/a.jpg")).toMatch(/^http:\/\/127\.0\.0\.1:54321\/storage\//);
  });
});

describe("publicImageUrl", () => {
  const FILE = "items/6c63a1f0-0000-4000-8000-00000000b42f/3b98aa00-0000-4000-8000-000000004720.jpg";

  async function load(env: Record<string, string>) {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "");
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    return (await import("@/lib/supabase/storage")).publicImageUrl;
  }

  it("абсолютный адрес на домене сайта, ширина 1200 по умолчанию", async () => {
    const publicImageUrl = await load({ NEXT_PUBLIC_SITE_URL: "https://example.test" });
    expect(publicImageUrl(FILE)).toBe(`https://example.test/media/w1200/${FILE}`);
    expect(publicImageUrl(FILE, 700)).toBe(`https://example.test/media/w750/${FILE}`);
  });

  it("адрес сайта со слэшем в конце", async () => {
    const publicImageUrl = await load({ NEXT_PUBLIC_SITE_URL: "https://example.test/" });
    expect(publicImageUrl(FILE)).toBe(`https://example.test/media/w1200/${FILE}`);
  });

  it("нет пути, не путь фото или Supabase не настроен — null", async () => {
    const publicImageUrl = await load({ NEXT_PUBLIC_SITE_URL: "https://example.test" });
    expect(publicImageUrl(null)).toBeNull();
    expect(publicImageUrl(undefined)).toBeNull();
    expect(publicImageUrl("")).toBeNull();
    expect(publicImageUrl("items/a/b.svg")).toBeNull();
    vi.resetModules();
    const unconfigured = await load({ NEXT_PUBLIC_SITE_URL: "https://example.test", NEXT_PUBLIC_SUPABASE_URL: "" });
    expect(unconfigured(FILE)).toBeNull();
  });
});
