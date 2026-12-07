import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className, "data-next-link": "" }, props.children as never),
}));

import { RichText } from "@/components/content/RichText";

const html = (text: string | null) => renderToStaticMarkup(createElement(RichText, { text }));

describe("RichText", () => {
  it("заголовок не глотает абзац", () => {
    const out = html("## На что смотреть\nКлеймо, роспись и глазурь.");
    expect(out).toContain(">На что смотреть</h2>");
    expect(out).toContain("<p>Клеймо, роспись и глазурь.</p>");
  });

  it("строки абзаца — через <br/>", () => {
    expect(html("Первая\nвторая")).toContain("<p>Первая<br/>вторая</p>");
  });

  it("списки и цитата", () => {
    const out = html("- раз\n- два\n\n1. первый\n\n> цитата");
    expect(out).toMatch(/<ul class="[^"]*list-disc[^"]*"><li>раз<\/li><li>два<\/li><\/ul>/);
    expect(out).toMatch(/<ol class="[^"]*list-decimal[^"]*"><li>первый<\/li><\/ol>/);
    expect(out).toMatch(/<blockquote class="[^"]*">цитата<\/blockquote>/);
  });

  it("внутренняя ссылка — next/link, внешняя — новая вкладка, mailto — обычная", () => {
    const out = html("[каталог](/catalog) [вики](https://example.com/w) [почта](mailto:hello@example.com)");
    expect(out).toMatch(/<a href="\/catalog"[^>]*data-next-link=""/);
    expect(out).toContain('href="https://example.com/w"');
    expect(out).toMatch(/href="https:\/\/example.com\/w"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
    expect(out).toMatch(/<a href="mailto:hello@example.com" class="[^"]*">почта<\/a>/);
  });

  it("опасные ссылки и HTML не проходят", () => {
    const out = html("[клик](javascript:alert(1)) <script>alert(1)</script> **жир**");
    expect(out).not.toContain("javascript:");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
    expect(out).toContain("<strong");
  });

  it("пустой текст — ничего", () => {
    expect(html("   ")).toBe("");
    expect(html(null)).toBe("");
  });
});
