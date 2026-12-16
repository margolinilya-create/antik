import { afterEach, describe, it, expect, vi } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { assertSafeE2eTarget, isLocalSupabaseUrl, resolveNextEnv } from "@/tests/e2e/env-guard";
import { anonClient, localStorageObjectUrl } from "@/tests/e2e/helpers";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

const local = "http://127.0.0.1:54321";
const runtime = { NODE_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: local, NEXT_PUBLIC_SUPABASE_STORAGE_URL: "" } as const;
const roots: string[] = [];

function tmp() {
  const root = mkdtempSync(path.join(tmpdir(), "e2e-guard-"));
  roots.push(root);
  return root;
}

function build(api = local, storage = api) {
  const root = tmp();
  const next = path.join(root, ".next");
  mkdirSync(next);
  writeFileSync(path.join(next, "BUILD_ID"), "1");
  const env = { RELIQUA_BUILD_API: api, RELIQUA_BUILD_STORAGE: storage };
  writeFileSync(path.join(next, "required-server-files.json"), JSON.stringify({ config: { env } }));
  return root;
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

describe("isLocalSupabaseUrl", () => {
  it.each([local, "http://localhost:54321", "https://[::1]:54321"])("принимает %s", (url) => {
    expect(isLocalSupabaseUrl(url)).toBe(true);
  });
  it.each(["https://abc.supabase.co", "https://localhost.example", "ftp://localhost", "http://localhost/$HOST", "not a url"])(
    "отклоняет %s", (url) => expect(isLocalSupabaseUrl(url)).toBe(false),
  );
});

describe("resolveNextEnv", () => {
  it("приоритет next start, включая явное пустое значение процесса", () => {
    const dir = tmp();
    const key = "NEXT_PUBLIC_SUPABASE_URL";
    writeFileSync(path.join(dir, ".env.production"), key + "=https://abc.supabase.co\n");
    expect(resolveNextEnv(key, dir, { NODE_ENV: "test" })).toBe("https://abc.supabase.co");
    writeFileSync(path.join(dir, ".env.local"), key + '="http://127.0.0.1:54321" # local\n');
    expect(resolveNextEnv(key, dir, { NODE_ENV: "test" })).toBe(local);
    writeFileSync(path.join(dir, ".env.production.local"), key + "=http://localhost\n");
    expect(resolveNextEnv(key, dir, { NODE_ENV: "test" })).toBe("http://localhost");
    expect(resolveNextEnv(key, dir, { NODE_ENV: "test", [key]: "" })).toBe("");
  });

  it("пустая переменная не захватывает значение из следующей строки", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, ".env.local"), "NEXT_PUBLIC_SUPABASE_STORAGE_URL=\nANOTHER_KEY=sample\n");
    expect(resolveNextEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", dir, { NODE_ENV: "test" })).toBe("");
  });
});

describe("проверка Playwright до запуска тестов", () => {
  it("пропускает локальный стенд и пустое окружение без базы", () => {
    expect(() => assertSafeE2eTarget(build(), runtime)).not.toThrow();
    expect(() => assertSafeE2eTarget(build(""), { ...runtime, NEXT_PUBLIC_SUPABASE_URL: "" })).not.toThrow();
  });

  it.each(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_STORAGE_URL"])(
    "останавливает удалённый %s даже со старым флагом и не печатает адрес", (key) => {
      const env = { ...runtime, [key]: "https://abc.supabase.co/?private=example", E2E_ALLOW_REMOTE: "1" };
      const root = build();
      expect(() => assertSafeE2eTarget(root, env)).toThrow(key);
      expect(() => assertSafeE2eTarget(root, env)).not.toThrow(/abc\.supabase\.co|private/);
    },
  );

  it.each([
    ["https://reliqua.ru", local],
    [local, "https://reliqua.ru"],
    [local, "https://cdn.example.test"],
  ])("не допускает внешний API или Storage в сборке (%s, %s)", (api, storage) => {
    const root = build(api, storage);
    expect(() => assertSafeE2eTarget(root, { ...runtime, E2E_ALLOW_REMOTE: "1" })).toThrow(/сборк/);
  });

  it("требует обе отметки сборки, скрывает содержимое повреждённого манифеста", () => {
    const root = build();
    const file = path.join(root, ".next", "required-server-files.json");
    for (const env of [{ RELIQUA_BUILD_API: local }, { RELIQUA_BUILD_STORAGE: local }]) {
      writeFileSync(file, JSON.stringify({ config: { env } }));
      expect(() => assertSafeE2eTarget(root, runtime)).toThrow(/отмет/);
    }
    writeFileSync(file, "private data");
    expect(() => assertSafeE2eTarget(root, runtime)).toThrow(/манифест/);
    expect(() => assertSafeE2eTarget(root, runtime)).not.toThrow(/private/);
    rmSync(file);
    expect(() => assertSafeE2eTarget(root, runtime)).toThrow(/манифест/);
  });

  it.each(["server", "static"])("проверяет и старые ссылки Supabase Cloud в %s", (folder) => {
    const root = build();
    const dir = path.join(root, ".next", folder, "chunks");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "a.js"), 'const u="https://abc.supabase.co";');
    expect(() => assertSafeE2eTarget(root, runtime)).toThrow(/сборк/);
  });

  it("сборка отмечает публичные адреса API и Storage раздельно", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", local);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "http://localhost:54321");
    const { default: config } = await import("@/next.config");
    expect(config.env).toEqual({ RELIQUA_BUILD_API: local, RELIQUA_BUILD_STORAGE: "http://localhost:54321" });
  });

  it("клиент заявок и прямой адрес файла требуют локальную БД независимо от старого флага", () => {
    vi.stubEnv("E2E_ALLOW_REMOTE", "1");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "fake");
    expect(() => anonClient()).toThrow(/локальн/);
    expect(() => localStorageObjectUrl("sample.jpg")).toThrow(/локальн/);
  });
});
