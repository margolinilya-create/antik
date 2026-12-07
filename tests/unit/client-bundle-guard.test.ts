import { describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Клиентские модули не тянут zod и lib/validation/* (тяжёлый бандл, серверные
 * схемы). Обход транзитивный: от файла с "use client" по относительным и @/
 * импортам. Файлы с "use server" не обходим — в клиент уходит только ссылка на action.
 */
const ROOT = path.resolve(__dirname, "../..");
const DIRECTIVE = (name: string) =>
  new RegExp(`^(?:\\s*(?://[^\\n]*|/\\*[\\s\\S]*?\\*/))*\\s*["']${name}["']`);
const CLIENT = DIRECTIVE("use client");
const SERVER = DIRECTIVE("use server");
const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^;'"]*?\sfrom\s+)?["']([^"']+)["']/gm;
const VALIDATION = `${path.sep}lib${path.sep}validation${path.sep}`;

const rel = (f: string) => path.relative(ROOT, f);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

function resolveImport(spec: string, from: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

export function violations(entry: string): string[] {
  const seen = new Set<string>();
  const bad: string[] = [];
  const stack: [string, string[]][] = [[entry, [rel(entry)]]];
  while (stack.length > 0) {
    const [file, chain] = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    if (file !== entry && SERVER.test(src)) continue;
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[1];
      const target = resolveImport(spec, file);
      if (spec === "zod" || spec.startsWith("zod/") || (target !== null && target.includes(VALIDATION))) {
        bad.push([...chain, spec].join(" → "));
        continue;
      }
      if (target) stack.push([target, [...chain, rel(target)]]);
    }
  }
  return bad;
}

const clientFiles = ["app", "components", "lib"]
  .flatMap((d) => walk(path.join(ROOT, d)))
  .filter((f) => CLIENT.test(readFileSync(f, "utf8")));

describe("клиентский бандл без zod и lib/validation", () => {
  it("сторож видит клиентские файлы", () => {
    expect(clientFiles.length).toBeGreaterThan(30);
  });

  it("сторож ловит транзитивный импорт zod", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "client-guard-"));
    writeFileSync(path.join(dir, "Bad.tsx"), `"use client";\nimport { x } from "./helper";\nexport const y = x;\n`);
    writeFileSync(path.join(dir, "helper.ts"), `import { z } from "zod";\nexport const x = z.string();\n`);
    expect(violations(path.join(dir, "Bad.tsx"))).toHaveLength(1);
  });

  it.each(clientFiles.map((f) => [rel(f), f]))("%s", (_name, file) => {
    expect(violations(file)).toEqual([]);
  });
});
