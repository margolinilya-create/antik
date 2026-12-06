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
