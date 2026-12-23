/**
 * Разбор редакционного текста (журнал, лендинги) в дерево. Рендер — только
 * React-элементами (components/content/RichText.tsx), без HTML-строк.
 * Синтаксис — подмножество Markdown, см. docs/plans/2026-12-06-faza-3-vitrina.md, Task 4.
 */
export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; external: boolean; children: Inline[] };

export type Block =
  | { type: "heading"; level: 2 | 3; children: Inline[] }
  | { type: "paragraph"; lines: Inline[][] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "quote"; lines: Inline[][] };

const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^[-*•]\s+(.+)$/;
const ORDERED = /^\d{1,3}[.)]\s+(.+)$/;
const QUOTE = /^>\s?(.*)$/;

export function parseRichText(text: string | null | undefined): Block[] {
  if (!text) return [];
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/)) {
    let open: Block | null = null;
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;

      const heading = HEADING.exec(line);
      if (heading) {
        blocks.push({
          type: "heading",
          level: heading[1].length === 2 ? 2 : 3,
          children: parseInline(heading[2].trim()),
        });
        open = null;
        continue;
      }

      const bullet = BULLET.exec(line);
      const numbered = bullet ? null : ORDERED.exec(line);
      const listMatch = bullet ?? numbered;
      if (listMatch) {
        const ordered = !bullet;
        const item = parseInline(listMatch[1].trim());
        if (open && open.type === "list" && open.ordered === ordered) {
          open.items.push(item);
        } else {
          open = { type: "list", ordered, items: [item] };
          blocks.push(open);
        }
        continue;
      }

      const quote = QUOTE.exec(line);
      if (quote) {
        const body = quote[1].trim();
        if (!body) continue;
        if (open && open.type === "quote") {
          open.lines.push(parseInline(body));
        } else {
          open = { type: "quote", lines: [parseInline(body)] };
          blocks.push(open);
        }
        continue;
      }

      if (open && open.type === "paragraph") {
        open.lines.push(parseInline(line));
      } else {
        open = { type: "paragraph", lines: [parseInline(line)] };
        blocks.push(open);
      }
    }
  }
  return blocks;
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ type: "text", text: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ type: "strong", children: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    } else if (ch === "*") {
      const end = findEmEnd(src, i + 1);
      if (end > 0) {
        flush();
        out.push({ type: "em", children: parseInline(src.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    } else if (ch === "[") {
      const link = readLink(src, i);
      if (link) {
        flush();
        const children = parseInline(link.label);
        const safe = safeHref(link.href);
        if (safe) out.push({ type: "link", href: safe.href, external: safe.external, children });
        else out.push(...children); // опасный адрес — остаётся подпись
        i = link.end;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return mergeText(out);
}

/** Закрывающая * курсива: не после пробела и не часть **. Открывающая — не перед пробелом. */
function findEmEnd(src: string, from: number): number {
  if (from >= src.length || /\s/.test(src[from])) return -1;
  for (let j = from + 1; j < src.length; j++) {
    if (src[j] === "*" && src[j + 1] !== "*" && !/\s/.test(src[j - 1])) return j;
  }
  return -1;
}

/** [подпись](адрес); скобки в адресе считаются по глубине (адреса Википедии). */
function readLink(src: string, start: number): { label: string; href: string; end: number } | null {
  const close = src.indexOf("]", start + 1);
  if (close < 0 || src[close + 1] !== "(") return null;
  const label = src.slice(start + 1, close);
  if (!label.trim() || label.includes("[")) return null;
  let depth = 0;
  for (let j = close + 1; j < src.length; j++) {
    if (src[j] === "(") depth++;
    else if (src[j] === ")" && --depth === 0) {
      return { label, href: src.slice(close + 2, j).trim(), end: j + 1 };
    }
  }
  return null;
}

function mergeText(nodes: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const node of nodes) {
    const last = out[out.length - 1];
    if (node.type === "text" && last && last.type === "text") last.text += node.text;
    else out.push(node);
  }
  return out;
}

/**
 * Белый список адресов: внутренний путь (не //host и не /\host), якорь,
 * http(s), mailto, tel. Пробелы, кавычки, < > \ и управляющие символы — отказ.
 */
export function safeHref(raw: string): { href: string; external: boolean } | null {
  const href = raw.trim();
  if (!href) return null;
  for (let k = 0; k < href.length; k++) {
    const code = href.charCodeAt(k);
    if (code < 0x20 || code === 0x7f) return null;
  }
  if (/[\s\\<>"']/.test(href)) return null;
  if (/^\/(?![/\\])/.test(href)) return { href, external: false };
  if (/^#[\w-]+$/.test(href)) return { href, external: false };
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol === "https:" || url.protocol === "http:") return { href: url.href, external: true };
  if (url.protocol === "mailto:" || url.protocol === "tel:") return { href, external: false };
  return null;
}

function inlineText(nodes: Inline[]): string {
  return nodes.map((node) => node.type === "text" ? node.text : inlineText(node.children)).join("");
}

/** Тот же текст, что в RichText, без служебной разметки и адресов ссылок. */
export function richTextToPlainText(text: string | null): string {
  return parseRichText(text).map((block) => {
    if (block.type === "heading") return inlineText(block.children);
    const lines = block.type === "list" ? block.items : block.lines;
    return lines.map(inlineText).join("\n");
  }).join("\n\n").trim();
}
