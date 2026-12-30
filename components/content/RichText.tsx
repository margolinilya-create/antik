import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { parseRichText, type Inline } from "@/lib/content/rich-text";

const LINK =
  "text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent";

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case "text":
        return <Fragment key={i}>{node.text}</Fragment>;
      case "strong":
        return (
          <strong key={i} className="font-semibold text-ink">
            {renderInline(node.children)}
          </strong>
        );
      case "em":
        return <em key={i}>{renderInline(node.children)}</em>;
      case "link":
        if (node.href.startsWith("/")) {
          return (
            <Link key={i} href={node.href} className={LINK}>
              {renderInline(node.children)}
            </Link>
          );
        }
        return (
          <a
            key={i}
            href={node.href}
            className={LINK}
            {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {renderInline(node.children)}
          </a>
        );
    }
  });
}

function renderLines(lines: Inline[][]): ReactNode[] {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {renderInline(line)}
    </Fragment>
  ));
}

/**
 * Редакционный текст (журнал, лендинги категорий и эпох). Разбор — lib/content/rich-text.ts;
 * здесь только React-элементы, HTML из базы в страницу не попадает.
 */
export function RichText({ text, className = "", readingId }: {
  text: string | null | undefined;
  className?: string;
  readingId?: string;
}) {
  const blocks = parseRichText(text);
  if (blocks.length === 0) return null;

  const headers = readingId ? blocks.flatMap((block, i) =>
    block.type === "heading" && block.level === 2 ? [{ i, children: block.children }] : []) : [];
  function headingText(nodes: Inline[]): string {
    return nodes.map(n => n.type === "text" ? n.text : headingText(n.children)).join("");
  }
  return (
    <>
    {readingId && (headers.length ? (
      <nav className="k-contents" aria-label="На странице">
        <p className="k-label">На странице</p>
        {headers.map(h => <a key={h.i} href={"#" + readingId + "-" + h.i}>{headingText(h.children)}</a>)}
      </nav>
    ) : <div className="k-contents" />)}
    <div id={readingId} className={`space-y-5 text-[1.02rem] leading-[1.85] text-ink/85 ${className}`}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={i} id={readingId ? readingId + "-" + i : undefined} className="pt-2 font-display text-xl font-medium tracking-tight text-ink">
                {renderInline(block.children)}
              </h2>
            ) : (
              <h3 key={i} className="pt-1 font-display text-base font-medium tracking-tight text-ink">
                {renderInline(block.children)}
              </h3>
            );
          case "paragraph":
            return <p key={i}>{renderLines(block.lines)}</p>;
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={i}
                className={`${block.ordered ? "list-decimal" : "list-disc"} space-y-2 pl-6 marker:text-accent`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote
                key={i}
                className="border-l-2 border-accent/50 pl-5 font-display text-lg leading-relaxed text-ink"
              >
                {renderLines(block.lines)}
              </blockquote>
            );
        }
      })}
    </div>
    </>
  );
}
