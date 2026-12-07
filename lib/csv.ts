export type CsvCell = string | number | boolean | null | undefined;

const BOM = "﻿";
/** Начало строки, которое Excel / LibreOffice считают формулой (CSV injection, OWASP). */
const FORMULA = /^[=+\-@\t\r]/;

export function csvCell(v: CsvCell): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "да" : "нет";
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  // Апостроф: таблица покажет текст как есть и не выполнит его. Телефон «+7…» тоже
  // попадает сюда — иначе Excel превратил бы его в число и потерял «+».
  const s = FORMULA.test(v) ? `'${v}` : v;
  return /[";\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

/** BOM + «;» + CRLF: русский Excel открывает двойным щелчком без мастера импорта. */
export function toCsv(header: string[], rows: CsvCell[][]): string {
  return BOM + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

export function csvResponse(body: string, filename: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Выгрузка не собралась: короткий текст, без частичного CSV. */
export function csvFailedResponse(): Response {
  return new Response("Не удалось собрать выгрузку. Попробуйте ещё раз.", {
    status: 500,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** reliqua-zayavki-2026-12-06.csv — дата по Москве, только ASCII в имени. */
export function csvFilename(prefix: string, now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(now);
  return `${prefix}-${day}.csv`;
}

/** Дата и время по Москве для ячейки: 06.12.2026, 13:00:00. */
export function csvDate(iso: string): string {
  return new Date(iso).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });
}
