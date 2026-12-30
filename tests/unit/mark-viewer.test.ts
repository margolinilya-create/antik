// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MarkTimeline } from "@/components/reference/MarkTimeline";
import { MarkGallery } from "@/components/reference/MarkGallery";
import { mapMarkImages, toMarkSummary } from "@/lib/reference/map";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }),
}));
vi.mock("next/link", () => ({
  default: (props: { children: ReactNode; href: string; "data-match"?: boolean; onNavigate: () => void }) =>
    createElement("a", {
      href: props.href,
      "data-match": props["data-match"],
      onClick: (e: MouseEvent) => { e.preventDefault(); props.onNavigate(); },
    }, props.children),
}));

let root: Root;
let host: HTMLDivElement;
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  window.history.replaceState(null, "");
});

const mark = (slug: string, from: number | null, to: number | null) => toMarkSummary({
  slug, maker: { slug: "factory" }, year_from: from, year_to: to, is_approximate: slug === "early",
})!;
const click = (selector: string) => act(() => host.querySelector<HTMLElement>(selector)!.click());
const typeYear = (value: string) => act(() => {
  const input = host.querySelector<HTMLInputElement>('[aria-label="Введите год"]')!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

describe("Хронология марок", () => {
  it("на шкале учитывает годы фабрики без изменения подписей", () => {
    const marks = [mark("old", 1751, 1757), mark("until", null, 1894), mark("since", 1894, null), mark("new", 2014, 2016)];
    act(() => root.render(createElement(MarkTimeline, { marks, factory: { active_from: 1802, active_to: 2010 } })));
    expect(host.querySelector('ol a[href$="/until"]')?.textContent).toContain("до 1894");
    expect(host.querySelector('ol a[href$="/since"]')?.textContent).toContain("с 1894");
    for (const [year, count] of [[1757, 1], [1801, 0], [1802, 1], [1894, 2], [2010, 1], [2011, 0], [2015, 1]]) {
      typeYear(String(year));
      expect(host.querySelectorAll("[data-match]")).toHaveLength(count);
    }
  });

  it("отличает прорисовку из внешнего источника от фотографии во всех видах", () => {
    const image = { source: "commons", storage_path: "marks/demo/outline.png", alt_ru: "Прорисовка клейма со звездой", author: "Автор" };
    const summary = toMarkSummary({ slug: "star", maker: { slug: "test" }, year_from: 1864, year_to: 1872, images: [image] })!;
    act(() => root.render(createElement(MarkTimeline, { marks: [summary] })));
    expect(host.querySelector("ol li")?.textContent).toContain("Рисунок");
    expect(host.querySelector("#compare-marks")?.textContent).toContain("Рисунок");
    act(() => root.render(createElement(MarkGallery, { images: mapMarkImages([image], []), title: "Знак" })));
    expect(host.querySelector("figcaption")?.textContent).toContain("Рисунок · Автор");
  });

  it("оставляет ссылки на датированные клейма и выделяет оба периода в пограничный год", () => {
    const marks = [mark("early", 1864, 1889), mark("late", 1889, 1917), mark("unknown", null, null)];
    act(() => root.render(createElement(MarkTimeline, { marks })));
    expect(host.querySelectorAll("ol a")).toHaveLength(2);
    expect(host.querySelector('a[href="/marki/factory/early"]')?.textContent).toContain("ок. 1864–1889");
    expect(host.textContent).toContain("вне шкалы");
    typeYear("1889");
    expect(host.querySelectorAll("[data-match]")).toHaveLength(2);
    expect(host.querySelector('[role="status"]')?.textContent).toContain("1889 год · 2 из 2");
    click('[type="checkbox"]');
    click('[aria-label="На год позже"]');
    expect(host.querySelectorAll("li:not([hidden])")).toHaveLength(1);
    expect(host.querySelector("li:not([hidden]) a")?.getAttribute("href")).toBe("/marki/factory/late");
    click('[aria-label="На год раньше"]');
    expect(host.querySelectorAll("li:not([hidden])")).toHaveLength(2);
    click('[aria-label="На год раньше"]');
    act(() => Array.from(host.querySelectorAll("button")).find(b => b.textContent === "Все годы")!.click());
    expect(host.querySelectorAll("[data-match], [hidden], [type=checkbox]")).toHaveLength(0);
  });

  it("учитывает границы веков и возвращает все годы", () => {
    const marks = [mark("first", 1799, 1800), mark("both", 1800, 1801), mark("last", 1801, 1802)];
    act(() => root.render(createElement(MarkTimeline, { marks })));
    const choose = (label: string) => act(() => {
      Array.from(host.querySelectorAll("button")).find(b => b.textContent === label)!.click();
    });
    const shown = () => Array.from(host.querySelectorAll("li:not([hidden]) a")).map(a => a.getAttribute("href")?.split("/").pop());
    choose("XVIII век");
    expect(shown()).toEqual(["first", "both"]);
    choose("XIX век");
    expect(shown()).toEqual(["both", "last"]);
    choose("Все годы");
    expect(shown()).toHaveLength(3);
  });

  it("отличает ошибку ввода от промежутка без совпадений", () => {
    const marks = [mark("early", 1872, 1889), mark("late", 1894, 1917)];
    act(() => root.render(createElement(MarkTimeline, { marks })));
    typeYear("1900");
    click('[type="checkbox"]');
    typeYear("1891");
    expect(host.querySelectorAll("li:not([hidden])")).toHaveLength(0);
    expect(host.textContent).toContain("Выберите другой год");
    typeYear("2000");
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("1872 до 1917");
    expect(host.querySelector<HTMLInputElement>('[type="range"]')?.value).toBe("1891");
    typeYear("");
    expect(host.querySelectorAll("li[hidden]")).toHaveLength(0);
  });

  it("шкала и сравнение показывают один набор и подписывают вид иллюстрации", () => {
    const marks = [
      { ...mark("early", 1750, 1800), image_source: "book", image_path: "marks/early.jpg" },
      mark("late", 1801, 1910), mark("unknown", null, null),
    ];
    act(() => root.render(createElement(MarkTimeline, { marks })));
    const grid = () => Array.from(host.querySelectorAll("#compare-marks a")).map(a => a.getAttribute("href"));
    expect(host.querySelector("ol li")?.textContent).toContain("Рисунок");
    expect(grid()).toHaveLength(3);
    typeYear("1800");
    expect(host.querySelectorAll(".k-coincidence")).toHaveLength(1);
    click('[type="checkbox"]');
    expect(grid()).toEqual(["/marki/factory/early"]);
    typeYear("1801");
    expect(grid()).toEqual(["/marki/factory/late"]);
    act(() => Array.from(host.querySelectorAll("button")).find(b => b.textContent === "XVIII век")!.click());
    expect(grid()).toEqual(["/marki/factory/early"]);
    act(() => Array.from(host.querySelectorAll("button")).find(b => b.textContent === "Все годы")!.click());
    expect(grid()).toHaveLength(3);
  });

  it("нет ползунка для одного года, нет шкалы без дат", () => {
    act(() => root.render(createElement(MarkTimeline, { marks: [mark("only", 1937, 1937)] })));
    expect(host.querySelector("ol a")?.textContent).toContain("1937");
    expect(host.querySelector("input")).toBeNull();
    act(() => root.render(createElement(MarkTimeline, { marks: [mark("unknown", null, null)] })));
    expect(host.querySelector("figure")).toBeNull();
  });

  it("при возврате восстанавливает год и фильтр только для той же фабрики, сохраняя адрес", () => {
    const marks = [mark("early", 1864, 1889), mark("late", 1889, 1917)];
    const url = window.location.href;
    window.history.replaceState({ existing: "ok" }, "");
    act(() => root.render(createElement(MarkTimeline, { marks })));
    typeYear("1900");
    click('[type="checkbox"]');
    click('li:not([hidden]) a');
    expect(window.location.href).toBe(url);
    expect(window.history.state.existing).toBe("ok");
    const other = marks.map(m => ({ ...m, maker_slug: "other" }));
    act(() => root.render(createElement(MarkTimeline, { marks: other })));
    expect(host.querySelectorAll("li[hidden]")).toHaveLength(0);
    act(() => root.render(createElement(MarkTimeline, { marks })));
    expect(host.querySelector<HTMLInputElement>('[aria-label="Введите год"]')?.value).toBe("1900");
    expect(host.querySelectorAll("li[hidden]")).toHaveLength(1);
  });
});

describe("Просмотр клейма", () => {
  it("автор, права и ссылка на экспонат сохраняются под фото и при увеличении", () => {
    const source = "https://museum.example/collection/12";
    const images = mapMarkImages([{
      storage_path: "marks/demo/museum.png", source: "museum", author: "Музей керамики",
      license: "CC BY 4.0", source_page_url: source,
    }], []);
    act(() => root.render(createElement(MarkGallery, { images, title: "Знак" })));
    click("figure img");
    for (const selector of ["figcaption", "dialog[open]"]) {
      const caption = host.querySelector(selector)!;
      expect(caption.textContent).toContain("Музей керамики");
      expect(caption.textContent).toContain("CC BY 4.0");
      expect(caption.querySelector('a[href="' + source + '"]')?.textContent).toBe("страница музея");
      expect(caption.textContent).not.toContain("Фото из собрания RELIQUA");
    }
  });

  it("миниатюра меняет изображение, ссылку и подпись одновременно", () => {
    const images = mapMarkImages([
      { storage_path: "marks/demo/first.png", source: "book", author: "Автор А" },
      { storage_path: "marks/demo/next.png", source: "book", author: "Автор Б" },
    ], []);
    act(() => root.render(createElement(MarkGallery, { images, title: "Знак" })));
    click("figcaption a:nth-child(2)");
    expect(host.querySelector("figure > a")?.getAttribute("href")).toBe("/media/w1200/marks/demo/next.png");
    expect(host.querySelector("figcaption")?.textContent).toContain("Автор Б");
    expect(host.querySelector("figcaption")?.textContent).not.toContain("Автор А");
  });

  it("ссылки работают без скриптов, в диалоге меняются подписи, зум и фокус", () => {
    const images = mapMarkImages([
      { storage_path: "marks/demo/one.png", source: "book", author: "Автор А" },
      { storage_path: "marks/demo/two.png", source: "book", author: "Автор Б" },
    ], []);
    act(() => root.render(createElement(MarkGallery, { images, title: "Знак" })));
    const link = host.querySelector<HTMLAnchorElement>("figure a")!;
    expect(link.getAttribute("href")).toBe("/media/w1200/marks/demo/one.png");
    click("figure img");
    const dialog = host.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain("Автор А");
    act(() => { dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); });
    expect(dialog.textContent).toContain("Автор Б");
    click("[data-stage]");
    expect(dialog.querySelector('[aria-label="Уменьшить изображение"]')).not.toBeNull();
    click('[aria-label="Закрыть просмотр"]');
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(link);
  });
});
