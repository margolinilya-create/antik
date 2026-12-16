// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { ShowcaseEditor } from "@/components/admin/ShowcaseEditor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/app/(admin)/admin/showcase/actions", () => ({ saveShowcase: vi.fn() }));

it("временная недоступность сохраняет старый выбор, а замена не переносит его подписи", async () => {
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(ShowcaseEditor, {
      sections: [],
      items: [{ id: "vase", title_ru: "Ваза", category_id: null, is_featured: false, slug: "vase",
        images: [{ id: "a", is_primary: true, storage_path: "vase.jpg", sort_order: 1 }] }],
      slots: [{ slot: "home", item_id: "bowl", image_id: "b", updated_at: "2026-12-16T00:00:00Z",
        caption_ru: "Чаша с рельефом", mobile_caption_ru: "Чаша" }],
    })));
    const select = host.querySelector("select")!;
    const save = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const dirty = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    expect(select.value).toBe("bowl");
    expect(save.disabled).toBe(true);
    expect(dirty()).toBe(false);
    await act(async () => {
      select.value = "vase";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(save.disabled).toBe(false);
    expect(dirty()).toBe(true);
    expect(Array.from(host.querySelectorAll("textarea"), (field) => field.value)).toEqual(["", ""]);
    await act(async () => host.querySelector<HTMLButtonElement>('.showcase-actions [type="button"]')!.click());
    expect(save.disabled).toBe(true);
    expect(select.value).toBe("bowl");
    expect(dirty()).toBe(false);
  } finally {
    await act(async () => root.unmount());
  }
});
