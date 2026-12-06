// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/app/(admin)/admin/journal/actions", () => ({ saveJournalPost: vi.fn(async () => ({ ok: true })) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));

import { JournalForm } from "@/components/admin/JournalForm";

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function type(el: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  setter.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("JournalForm — превью", () => {
  it("текст сразу виден как на сайте: жирный и список", () => {
    act(() => root.render(createElement(JournalForm, {})));
    const body = host.querySelector<HTMLTextAreaElement>('textarea[name="body_ru"]')!;
    act(() => type(body, "Абзац с **жирным** словом.\n\n- один\n- два"));
    const preview = host.querySelector("[data-journal-preview]")!;
    expect(preview.querySelector("strong")?.textContent).toBe("жирным");
    expect(preview.querySelectorAll("li")).toHaveLength(2);
  });

  it("статус: черновик или «на сайте с …»", () => {
    act(() =>
      root.render(
        createElement(JournalForm, {
          post: {
            id: "80000000-0000-4000-8000-000000000001", slug: "kleyma", title_ru: "Клейма",
            excerpt_ru: null, body_ru: null, cover_path: null, seo_title: null, seo_description: null,
            is_featured: false, published_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
          },
        }),
      ),
    );
    expect(host.textContent).toContain("На сайте с");
    expect(host.querySelector<HTMLInputElement>('input[name="publish"]')!.checked).toBe(true);
  });
});
