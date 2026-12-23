// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DIAGRAM_ALT_MAX, MAX_DIAGRAM_BYTES } from "@/lib/reference/diagram";
import type { AdminMark } from "@/lib/queries/admin-reference";
import { MarkDiagramUpload, MarkImages } from "@/components/admin/reference/MarkPanels";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { addMarkDiagram, updateMarkImage, refresh } = vi.hoisted(() => ({ addMarkDiagram: vi.fn(), updateMarkImage: vi.fn(), refresh: vi.fn() }));
vi.mock("@/app/(admin)/admin/marks/actions", () => ({ addMarkDiagram, updateMarkImage }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/storage", () => ({ imageUrl: (path: string) => path }));

let host: HTMLDivElement;
let root: Root;
const markId = "a1000000-0000-4000-8000-000000000001";
const source = (source_id: string, url: string | null) => ({
  source_id, url, title: source_id, author: null, year: null, locator: null, supports: [],
});
const museum = source("museum", "https://museum.example/1");
const invalid = [source("book", null), source("http", "http://museum.example"), source("login", "https://user:pw@example.org")];
const input = (name: string) => host.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const render = (sources = [museum]) => act(() => root.render(createElement(MarkDiagramUpload, { markId, sources })));
function change(name: string, value: string) {
  input(name).value = value;
  act(() => { input(name).dispatchEvent(new Event("change", { bubbles: true })); });
}
function choose(file: File) {
  Object.defineProperty(input("file"), "files", { configurable: true, value: [file] });
  act(() => { input("file").dispatchEvent(new Event("change", { bubbles: true })); });
}
async function submit() {
  await act(async () => {
    host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn(() => "blob:local-preview");
    static revokeObjectURL = vi.fn();
  });
  // jsdom не переносит файлы, заданные через defineProperty, в FormData.
  vi.stubGlobal("FormData", class extends FormData {
    constructor(form?: HTMLFormElement) {
      super(form);
      const file = form?.querySelector<HTMLInputElement>('[name="file"]')?.files?.[0];
      if (file) this.set("file", file);
    }
  });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("Схема клейма RELIQUA", () => {
  it("у сохранённой схемы редактируется только описание без подписи, форма обычного фото остаётся", async () => {
    const mark = {
      id: markId,
      images: [{
        id: "image", source: "own_upload", storage_path: `marks/${markId}/reliqua-reading-abcdef123456.png`,
        alt_ru: "По описанию · RELIQUA — Две розы", source_page_url: museum.url,
        author: "RELIQUA", license: null, license_url: null, sort_order: 0,
      }],
    } as AdminMark;
    act(() => root.render(createElement(MarkImages, { mark })));
    expect(host.querySelector('li select[name="source"]')).toBeNull();
    expect(host.querySelector('li input[name="source_page_url"]')).toBeNull();
    expect(host.querySelector("li a")?.getAttribute("href")).toBe(museum.url);
    expect(input("alt_ru").value).toBe("Две розы");
    expect(host.querySelector('input[type="file"]')?.getAttribute("accept")).toBe("image/*");
    input("alt_ru").value = "Две розы и корона";
    updateMarkImage.mockResolvedValueOnce({ ok: true });
    await submit();
    expect(updateMarkImage).toHaveBeenCalledWith("image", expect.objectContaining({ source: "own_upload", alt_ru: "Две розы и корона" }));
  });

  it("предлагает только связанные источники с открытой HTTPS-ссылкой", () => {
    render(invalid);
    expect(host.querySelector("form")).toBeNull();
    expect(host.textContent).toContain("привяжите");
    render([...invalid, museum, source("factory", "https://factory.example/2")]);
    expect([...host.querySelectorAll<HTMLOptionElement>('[name="source_id"] option')].map((o) => o.value))
      .toEqual(["", "museum", "factory"]);
    change("source_id", "factory");
    expect(host.querySelector("a")?.href).toBe("https://factory.example/2");
  });

  it("показывает подпись и файл и снимает подтверждение при смене вида или источника", () => {
    render([museum, source("factory", "https://factory.example/2")]);
    expect(input("file").accept).toBe("image/png");
    expect(input("confirmed").required).toBe(true);
    expect(input("alt_ru").maxLength).toBe(DIAGRAM_ALT_MAX);
    expect(host.textContent).toContain("«Схема клейма»");
    input("confirmed").checked = true;
    change("kind", "reading");
    expect(input("confirmed").checked).toBe(false);
    expect(host.textContent).toContain("«По описанию»");
    input("confirmed").checked = true;
    change("source_id", "museum");
    expect(input("confirmed").checked).toBe(false);
    input("confirmed").checked = true;
    choose(new File(["x"], "scheme.png", { type: "image/png" }));
    expect(host.querySelector("img")?.src).toBe("blob:local-preview");
    expect(input("confirmed").checked).toBe(false);
  });

  it("не отправляет JPEG или слишком большой файл", async () => {
    render();
    for (const file of [
      new File(["x"], "photo.jpg", { type: "image/jpeg" }),
      new File([new Uint8Array(MAX_DIAGRAM_BYTES + 1)], "large.png", { type: "image/png" }),
    ]) {
      choose(file);
      await submit();
      expect(document.activeElement).toBe(input("file"));
      expect(host.querySelector('[role="alert"]')?.textContent).toContain("PNG");
    }
    expect(addMarkDiagram).not.toHaveBeenCalled();
  });

  it("отправляет только файл, вид, id, описание и подтверждение, сбрасывает ввод только после успеха", async () => {
    render();
    const file = new File(["test"], "scheme.png", { type: "image/png" });
    choose(file);
    change("kind", "reading");
    input("alt_ru").value = "Скрещённые жезлы";
    input("confirmed").checked = true;
    addMarkDiagram.mockResolvedValueOnce({ error: "Ошибка", fieldErrors: { alt_ru: "Уточните описание" } });
    await submit();
    expect(addMarkDiagram).toHaveBeenCalledWith(markId, expect.any(FormData));
    expect(Object.fromEntries(addMarkDiagram.mock.calls[0][1])).toEqual({
      file, kind: "reading", source_id: "museum", alt_ru: "Скрещённые жезлы", confirmed: "on",
    });
    expect(document.activeElement).toBe(input("alt_ru"));
    expect(input("alt_ru").value).toBe("Скрещённые жезлы");
    expect(input("file").files?.[0]).toBe(file);
    expect(refresh).not.toHaveBeenCalled();
    addMarkDiagram.mockResolvedValueOnce({ ok: true });
    await submit();
    expect(refresh).toHaveBeenCalledOnce();
    expect(input("alt_ru").value).toBe("");
    expect(input("confirmed").checked).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local-preview");
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Сохранено");
  });
});
