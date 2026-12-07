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

/**
 * Белый список: первый аргумент — статический текст; дальше либо ничего, либо объектный литерал
 * ровно с ключами `scope` (строка или `log.scope`) и `code` (`null`, `errorCode(<имя>)` или
 * `failedStatus` — число из ответа HTTP). Любое другое имя, даже целый объект ошибки, не проходит.
 */
function violation(args: string): string | null {
  const m = args.trimStart().match(/^"[^"$\\]*"([\s\S]*)$/);
  if (!m) return "первый аргумент не статический текст";
  const rest = m[1].trim().replace(/^,\s*/, "");
  if (rest === "") return null;
  const obj = rest.match(/^\{([\s\S]*)\}$/);
  if (!obj) return "второй аргумент не объектный литерал";
  const fields = obj[1].split(",").map((f) => f.trim()).filter(Boolean);
  const seen: Record<string, string> = {};
  for (const f of fields) {
    if (f === "scope") {
      seen.scope = "scope"; // сокращённая запись: параметр-имя действия
      continue;
    }
    const kv = f.match(/^(\w+):\s*([\s\S]+)$/);
    if (!kv) return `поле без явного ключа: ${f}`;
    seen[kv[1]] = kv[2].trim();
  }
  if (Object.keys(seen).sort().join() !== "code,scope") return "ключи не scope и code";
  if (!/^("[\w-]+"|log\.scope|scope)$/.test(seen.scope)) return `scope: ${seen.scope}`;
  if (!/^(null|failedStatus|errorCode\(\s*[\w.]+\s*\))$/.test(seen.code)) return `code: ${seen.code}`;
  return null;
}

describe("журнал заявок: без данных посетителя", () => {
  it("находит вызовы журнала (защита от пустой проверки)", () => {
    const total = FILES.flatMap((f) => logCalls(readFileSync(path.join(process.cwd(), f), "utf8")));
    expect(total.length).toBeGreaterThanOrEqual(10);
  });

  it.each(FILES)("%s", (file) => {
    const src = readFileSync(path.join(process.cwd(), file), "utf8");
    for (const args of logCalls(src)) expect(violation(args), `${file}: ${args}`).toBeNull();
  });

  it("проверка пропускает допустимые вызовы (самопроверка)", () => {
    for (const ok of [
      'logError("x", { scope: "a", code: null })',
      'logError("x", { scope: log.scope, code: errorCode(result.error) })',
      'logError("x", {\n scope: "a",\n code: failedStatus,\n })',
      'console.info("[inquiry] без текста")',
    ]) {
      expect(logCalls(ok).map(violation)).toEqual([null]);
    }
  });

  it("проверка ловит нарушения, в том числе целый объект ошибки (самопроверка)", () => {
    const bad = [
      'logError("x", { scope: "a", name: parsed.data.customer_name })',
      'console.info("[inquiry]", text)',
      'logError(error, { scope: "a" })',
      'logError("x", { scope: "a", code: error.message })',
      'logError("x", { scope: "a", code: lookupError })',
      'logError("x", { extra: first })',
      'logError("x", { scope: "a", code: null, extra: retry })',
      'logError("x", { ctx: retry })',
      'logError("x", { scope: itemSlug, code: null })',
      'logError("x", err)',
    ].flatMap(logCalls);
    expect(bad).toHaveLength(10);
    expect(bad.map(violation).every((v) => v !== null)).toBe(true);
  });
});
