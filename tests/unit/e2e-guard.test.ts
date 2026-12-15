import { describe, it, expect } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  assertSafeE2eTarget,
  findRemoteSupabaseInBuild,
  isLocalSupabaseUrl,
  resolveNextEnv,
} from "@/tests/e2e/env-guard";

const tmp = () => mkdtempSync(path.join(tmpdir(), "e2e-guard-"));

describe("isLocalSupabaseUrl", () => {
  it("accepts the local stack only", () => {
    expect(isLocalSupabaseUrl("http://127.0.0.1:54321")).toBe(true);
    expect(isLocalSupabaseUrl("http://localhost:54321")).toBe(true);
    expect(isLocalSupabaseUrl("https://abc.supabase.co")).toBe(false);
    expect(isLocalSupabaseUrl("not a url")).toBe(false);
  });
});

describe("resolveNextEnv", () => {
  it("follows next start priority: process env, .env.local, .env.production", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, ".env.production"), "NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co\n");
    expect(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, { NODE_ENV: "test" })).toBe("https://abc.supabase.co");
    writeFileSync(path.join(dir, ".env.local"), 'NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"\n');
    expect(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, { NODE_ENV: "test" })).toBe("http://127.0.0.1:54321");
    expect(
      resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, { NODE_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: "http://x" }),
    ).toBe("http://x");
  });
});

describe("findRemoteSupabaseInBuild", () => {
  it("проверяет адрес API рабочего домена независимо от исключения для картинок", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, "BUILD_ID"), "1");
    expect(() => findRemoteSupabaseInBuild(dir)).toThrow(/отметки адреса/);
    const setApi = (api: string) => writeFileSync(path.join(dir, "required-server-files.json"),
      JSON.stringify({ config: { env: { RELIQUA_BUILD_API: api } } }));
    const live = "https://reliqua.ru";
    setApi(live);
    expect(findRemoteSupabaseInBuild(dir, [live])).toBe(live);
    expect(() => assertSafeE2eTarget({ url: "http://localhost", buildHit: live, allowRemote: true })).toThrow(/рабочая база/);
    expect(() => assertSafeE2eTarget({ url: live, buildHit: null, allowRemote: true })).toThrow(/рабочая база/);
    setApi("http://127.0.0.1:54321");
    expect(findRemoteSupabaseInBuild(dir)).toBeNull();
  });
  it("finds a remote Supabase URL baked into server or client chunks", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "server", "chunks"), { recursive: true });
    writeFileSync(path.join(dir, "server", "chunks", "a.js"), 'const u="https://abc.supabase.co";');
    expect(findRemoteSupabaseInBuild(dir)).toBe("https://abc.supabase.co");
  });
  it("ignores allowed origins (read-only storage override) and clean builds", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "static", "chunks"), { recursive: true });
    writeFileSync(path.join(dir, "static", "chunks", "b.js"), 'const s="https://abc.supabase.co";');
    expect(findRemoteSupabaseInBuild(dir, ["https://abc.supabase.co"])).toBeNull();
    expect(findRemoteSupabaseInBuild(tmp())).toBeNull();
  });
});

describe("assertSafeE2eTarget", () => {
  it("blocks a remote database unless explicitly allowed", () => {
    expect(() =>
      assertSafeE2eTarget({ url: "https://abc.supabase.co", buildHit: null, allowRemote: false }),
    ).toThrow(/E2E остановлены/);
    expect(() =>
      assertSafeE2eTarget({ url: "http://127.0.0.1:54321", buildHit: "https://abc.supabase.co", allowRemote: false }),
    ).toThrow(/сборке/);
    expect(() =>
      assertSafeE2eTarget({ url: "https://abc.supabase.co", buildHit: null, allowRemote: true }),
    ).not.toThrow();
    expect(() =>
      assertSafeE2eTarget({ url: "http://127.0.0.1:54321", buildHit: null, allowRemote: false }),
    ).not.toThrow();
  });
});
