import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  BLUR_EDGE as SCRIPT_EDGE,
  MAX_BLUR_BYTES as SCRIPT_MAX,
  blurRenderUrl,
  isLocalHost,
  parseArgs,
  toBlurDataUrl,
} from "../../scripts/blur-lib.mjs";
import { BLUR_EDGE, MAX_BLUR_BYTES, isBlurDataUrl } from "@/lib/images/blur";

const SCRIPT = path.resolve(__dirname, "../../scripts/backfill-blur.mjs");

describe("blur-lib", () => {
  it("константы скрипта и приложения совпадают", () => {
    expect(SCRIPT_EDGE).toBe(BLUR_EDGE);
    expect(SCRIPT_MAX).toBe(MAX_BLUR_BYTES);
  });

  it("blurRenderUrl: render endpoint, contain, путь экранирован по сегментам", () => {
    expect(blurRenderUrl("http://127.0.0.1:54321/", "items/i1/фото 1.webp")).toBe(
      "http://127.0.0.1:54321/storage/v1/render/image/public/item-images/items/i1/%D1%84%D0%BE%D1%82%D0%BE%201.webp?width=24&height=24&resize=contain&quality=40",
    );
  });

  it("toBlurDataUrl: только картинки, до 4 КБ, проходит проверку приложения", () => {
    const ok = toBlurDataUrl(new Uint8Array([82, 73, 70, 70]), "image/webp; charset=binary");
    expect(ok).toBe("data:image/webp;base64,UklGRg==");
    expect(isBlurDataUrl(ok)).toBe(true);
    expect(toBlurDataUrl(new Uint8Array([1]), "text/html")).toBeNull();
    expect(toBlurDataUrl(new Uint8Array(4000), "image/png")).toBeNull();
  });

  it("parseArgs и isLocalHost", () => {
    expect(parseArgs(["--dry-run", "--limit=5"])).toEqual({ dryRun: true, limit: 5, confirmHost: null });
    expect(parseArgs(["--confirm-host=abc.supabase.co"])).toEqual({
      dryRun: false,
      limit: Infinity,
      confirmHost: "abc.supabase.co",
    });
    expect(isLocalHost("http://127.0.0.1:54321")).toBe(true);
    expect(isLocalHost("https://abc.supabase.co")).toBe(false);
  });
});

describe("backfill-blur.mjs", () => {
  const run = (env: Record<string, string>, args: string[] = []) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      env: { PATH: process.env.PATH ?? "", ...env } as unknown as NodeJS.ProcessEnv,
      encoding: "utf8",
    });

  it("без ключей не стартует", () => {
    const r = run({});
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("удалённая база без --confirm-host — отказ до любых запросов", () => {
    const r = run({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "x" });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("--confirm-host=abc.supabase.co");
  });
});
