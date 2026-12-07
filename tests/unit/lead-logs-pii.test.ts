import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Журнал сервера не должен получать данные заявки (152-ФЗ, публичный репозиторий и логи Vercel).
 * В `logError(...)` / `console.*(...)` этих файлов первым аргументом идёт статическая строка, а
 * в остальных — только `scope` и `code`: ни полей формы, ни строки заявки, ни текста ошибки БД
 * (`message` / `details` / `hint`: в `details` бывает вся отвергнутая строка).
 */
const FILES = [
  "app/(storefront)/leads.ts",
  "app/(storefront)/cart/actions.ts",
  "lib/notify.ts",
  "lib/attribution-server.ts",
  "lib/lead-guard.ts",
  "lib/ratelimit.ts",
  "lib/redirects.ts",
];

/** Идентификаторы, через которые в этих модулях ходят данные заявки или текст ошибки. */
const FORBIDDEN =
  /\b(name|customer_name|phone|email|telegram|message|message_ru|details|hint|contact|slug|itemSlug|title|title_ru|text|lead|formData|parsed|row|snapshot|attribution|amount|item|items|body|url|token|error|e|err)\b/;

/** Аргументы вызова от открывающей скобки до парной (строки и шаблоны учитываются). */
function callArgs(src: string, open: number): string {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")" && --depth === 0) return src.slice(open + 1, i);
  }
  throw new Error("непарная скобка");
}

function logCalls(src: string): string[] {
  const calls: string[] = [];
  for (const m of src.matchAll(/\b(logError|console\.(?:log|info|warn|error|debug))\s*\(/g)) {
    calls.push(callArgs(src, m.index! + m[0].length - 1));
  }
  return calls;
}

describe("журнал заявок: без данных посетителя", () => {
  it("находит вызовы журнала (защита от пустой проверки)", () => {
    const total = FILES.flatMap((f) => logCalls(readFileSync(path.join(process.cwd(), f), "utf8")));
    expect(total.length).toBeGreaterThanOrEqual(10);
  });

  it.each(FILES)("%s", (file) => {
    const src = readFileSync(path.join(process.cwd(), file), "utf8");
    for (const args of logCalls(src)) {
      // Первый аргумент — статический текст.
      expect(args.trimStart(), args).toMatch(/^"[^"$]*"/);
      // Без строковых литералов в остальном остаются только имена: ни одного из запрещённых,
      // кроме errorCode(error) — единственного допустимого способа взять код из ошибки.
      const names = args
        .replace(/"(?:[^"\\]|\\.)*"/g, '""')
        .replace(/errorCode\(\s*[\w.]+\s*\)/g, "errorCode()");
      expect(FORBIDDEN.test(names), `${file}: ${args}`).toBe(false);
    }
  });

  it("проверка ловит нарушения (самопроверка)", () => {
    const bad = [
      'logError("x", { scope: "a", name: parsed.data.customer_name })',
      'console.info("[inquiry]", text)',
      'logError(error, { scope: "a" })',
      'logError("x", { scope: "a", code: error.message })',
    ].flatMap(logCalls);
    expect(bad).toHaveLength(4);
    const flagged = bad.filter((args) => {
      const names = args.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/errorCode\(\s*[\w.]+\s*\)/g, "errorCode()");
      return !/^"[^"$]*"/.test(args.trimStart()) || FORBIDDEN.test(names);
    });
    expect(flagged).toHaveLength(4);
  });
});
