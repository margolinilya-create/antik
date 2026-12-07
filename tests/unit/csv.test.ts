import { describe, expect, it } from "vitest";
import { csvCell, csvFilename, csvResponse, toCsv } from "@/lib/csv";

describe("csvCell", () => {
  it("пусто для null/undefined, да/нет для boolean, десятичная запятая", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(csvCell(true)).toBe("да");
    expect(csvCell(1500.5)).toBe("1500,5");
  });

  it("кавычки, разделитель и перевод строки — в кавычках с удвоением", () => {
    expect(csvCell('Ваза «Гарднер»; "пара"')).toBe('"Ваза «Гарднер»; ""пара"""');
    expect(csvCell("строка 1\nстрока 2")).toBe('"строка 1\nстрока 2"');
  });

  it.each(["=HYPERLINK(\"http://example.com\")", "+70000000000", "-1", "@SUM(A1)", "\tx"])(
    "формула в начале строки нейтрализуется: %j",
    (v) => {
      expect(csvCell(v).replace(/^"/, "").startsWith("'")).toBe(true);
    },
  );
});

describe("toCsv", () => {
  it("BOM, ; и CRLF — Excel открывает кириллицу без мастера импорта", () => {
    const out = toCsv(["Имя", "Email"], [["Анна", "a@example.com"]]);
    expect(out.charCodeAt(0)).toBe(0xfeff);
    expect(out.slice(1)).toBe("Имя;Email\r\nАнна;a@example.com\r\n");
  });
});

describe("csvResponse / csvFilename", () => {
  it("вложение без кеша", () => {
    const r = csvResponse("x", "reliqua-zayavki-2026-12-06.csv");
    expect(r.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(r.headers.get("content-disposition")).toBe('attachment; filename="reliqua-zayavki-2026-12-06.csv"');
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
  it("имя файла — дата по Москве", () => {
    expect(csvFilename("reliqua-zayavki", new Date("2026-12-06T22:30:00Z"))).toBe("reliqua-zayavki-2026-12-07.csv");
  });
});
