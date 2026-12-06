import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Текст ошибок форм витрины и входа — не светлее red-700: red-600 на кремовом фоне
 * даёт 4,2:1, меньше нужных 4,5:1 (WCAG 1.4.3); red-700 — 5,7:1.
 */
const ROOTS = ["components/item", "components/marketing", "components/layout", "app/(storefront)", "app/(auth)"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });
}

describe("контраст текста ошибок", () => {
  it.each(ROOTS)("%s: нет text-red-500/600", (root) => {
    const bad = files(join(process.cwd(), root)).filter((f) => /\btext-red-(500|600)\b/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});
