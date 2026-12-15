import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { seedPublishedItems } from "./seed-items";
import type { ItemDetail } from "@/types/database";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className }, props.children as never),
}));

import { itemSpecs } from "@/components/item/item-specs";

const base = (): ItemDetail => ({ ...seedPublishedItems()[0], year_made_text: "около 1900", era: null });
const row = (item: ItemDetail, label: string) => {
  const spec = itemSpecs(item).find((s) => s.label === label);
  return spec ? renderToStaticMarkup(createElement(Fragment, null, spec.value)) : null;
};

describe("характеристики предмета: «Датировка» ведёт на лендинг эпохи (§8, внутренние ссылки)", () => {
  it("с эпохой — ссылка /era/<slug> с текстом датировки", () => {
    const html = row({ ...base(), era: { slug: "modern", name_ru: "Модерн" } }, "Датировка");
    expect(html).toBe('<a href="/era/modern" class="text-accent transition-colors hover:text-accent-soft">около 1900</a>');
  });

  it("с эпохой без текста года — датировка = название эпохи, тоже ссылкой", () => {
    const html = row({ ...base(), year_made_text: null, era: { slug: "modern", name_ru: "Модерн" } }, "Датировка");
    expect(html).toContain('href="/era/modern"');
    expect(html).toContain(">Модерн</a>");
  });

  it("без эпохи — просто текст, ссылки на /era/ нет", () => {
    const html = row(base(), "Датировка");
    expect(html).toBe("около 1900");
  });

  it("ни года, ни эпохи — строки «Датировка» нет", () => {
    expect(row({ ...base(), year_made_text: null }, "Датировка")).toBeNull();
  });

  const maker = { slug: "meissen", name_ru: "Мейсен", name_en: "Meissen", show_in_store: true, reference_status: "published" } as const;
  it("мастер с профилем и справочником — ссылка на /maker/<slug>", () => {
    const html = row({ ...base(), maker }, "Мастер / автор");
    expect(html).toContain('href="/maker/meissen"');
  });

  it("вне витрины ссылка ведёт сразу в опубликованный справочник, черновик остаётся текстом", () => {
    const ref = { ...maker, show_in_store: false };
    expect(row({ ...base(), maker: ref }, "Мастер / автор")).toContain('href="/marki/meissen"');
    expect(row({ ...base(), maker: { ...ref, reference_status: "draft" } }, "Мастер / автор")).toBe("Мейсен");
  });
});
