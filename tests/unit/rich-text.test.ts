import { describe, expect, it } from "vitest";
import { parseInline, parseRichText, safeHref } from "@/lib/content/rich-text";

const t = (text: string) => ({ type: "text", text });

describe("parseRichText — блоки", () => {
  it("заголовок и абзац под ним без пустой строки — два блока (баг seed «Фарфор»)", () => {
    expect(parseRichText("## На что смотреть\nКлеймо, роспись и глазурь.")).toEqual([
      { type: "heading", level: 2, children: [t("На что смотреть")] },
      { type: "paragraph", lines: [[t("Клеймо, роспись и глазурь.")]] },
    ]);
  });

  it("### — заголовок третьего уровня", () => {
    expect(parseRichText("### Клейма")).toEqual([{ type: "heading", level: 3, children: [t("Клейма")] }]);
  });

  it("строки абзаца сохраняются, пустая строка начинает новый абзац; CRLF не мешает", () => {
    expect(parseRichText("Первая\r\nвторая\r\n\r\nТретья")).toEqual([
      { type: "paragraph", lines: [[t("Первая")], [t("вторая")]] },
      { type: "paragraph", lines: [[t("Третья")]] },
    ]);
  });

  it("маркированный и нумерованный списки", () => {
    expect(parseRichText("- Клеймо\n* Роспись\n• Глазурь\n\n1. Осмотр\n2) Атрибуция")).toEqual([
      { type: "list", ordered: false, items: [[t("Клеймо")], [t("Роспись")], [t("Глазурь")]] },
      { type: "list", ordered: true, items: [[t("Осмотр")], [t("Атрибуция")]] },
    ]);
  });

  it("цитата из нескольких строк; пустая строка цитаты пропускается", () => {
    expect(parseRichText("> Вещь живёт,\n>\n> пока её помнят")).toEqual([
      { type: "quote", lines: [[t("Вещь живёт,")], [t("пока её помнят")]] },
    ]);
  });

  it("год в начале строки — не список", () => {
    expect(parseRichText("1812. Пожар Москвы")).toEqual([{ type: "paragraph", lines: [[t("1812. Пожар Москвы")]] }]);
  });

  it("пусто — пустой массив", () => {
    expect(parseRichText(null)).toEqual([]);
    expect(parseRichText("  \n\n ")).toEqual([]);
  });
});

describe("parseInline", () => {
  it("жирный и курсив", () => {
    expect(parseInline("**Кузнецов** и *Гарднер*")).toEqual([
      { type: "strong", children: [t("Кузнецов")] },
      t(" и "),
      { type: "em", children: [t("Гарднер")] },
    ]);
  });

  it("звёздочки с пробелами — не курсив", () => {
    expect(parseInline("2 * 3 * 4")).toEqual([t("2 * 3 * 4")]);
  });

  it("внутренняя ссылка", () => {
    expect(parseInline("см. [каталог](/catalog?category=farfor)")).toEqual([
      t("см. "),
      { type: "link", href: "/catalog?category=farfor", external: false, children: [t("каталог")] },
    ]);
  });

  it("внешняя ссылка со скобками в адресе", () => {
    const raw = "https://ru.wikipedia.org/wiki/Гжель_(посёлок)";
    expect(parseInline(`[Гжель](${raw}).`)).toEqual([
      { type: "link", href: new URL(raw).href, external: true, children: [t("Гжель")] },
      t("."),
    ]);
  });

  it.each([
    "[клик](javascript:alert(1))",
    "[клик](//evil.example)",
    "[клик](data:text/html,x)",
  ])("опасный адрес — остаётся текст подписи: %s", (src) => {
    expect(parseInline(src)).toEqual([t("клик")]);
  });

  it("подпись со скобкой [ — не ссылка", () => {
    expect(parseInline("[[x]](/a)")).toEqual([t("[[x]](/a)")]);
  });
});

describe("safeHref", () => {
  it.each([
    ["/catalog", { href: "/catalog", external: false }],
    ["#provenance", { href: "#provenance", external: false }],
    ["mailto:hello@example.com", { href: "mailto:hello@example.com", external: false }],
    ["tel:+70000000000", { href: "tel:+70000000000", external: false }],
    ["https://example.com/a", { href: "https://example.com/a", external: true }],
  ])("пропускает %s", (raw, expected) => {
    expect(safeHref(raw)).toEqual(expected);
  });

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "vbscript:x",
    "data:text/html,x",
    "//evil.example",
    "/\\evil.example",
    "/a b",
    "/a\u0000b",
    "https://example.com/\"onmouseover=x",
    "catalog",
    "",
  ])("отклоняет %j", (raw) => {
    expect(safeHref(raw)).toBeNull();
  });
});
