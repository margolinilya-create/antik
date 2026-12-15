// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminItemEdit } from "@/lib/queries/admin";
import { ItemForm } from "@/components/admin/ItemForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const actions = vi.hoisted(() => ({ saveItem: vi.fn(), addItemImage: vi.fn(), setItemMarks: vi.fn() }));
const upload = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), unstable_rethrow: vi.fn() }));
vi.mock("@/app/(admin)/admin/actions", () => actions);
vi.mock("@/app/(admin)/admin/items/marks-actions", () => actions);
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ storage: { from: () => ({ upload, remove: vi.fn() }) } }) }));
vi.mock("@/lib/images/prepare", async (orig) => ({
  ...(await orig<typeof import("@/lib/images/prepare")>()),
  prepareImage: async (file: File) => ({ blob: new Blob([file.name], { type: "image/webp" }), width: 10, height: 10 }),
}));

const options = {
  makers: [], categories: [], eras: [],
  materials: [{ name_ru: "Фарфор", slug: "porcelain", id: "p" }],
  techniques: [{ name_ru: "Роспись", slug: "paint", id: "t" }],
};
const item = {
  id: "10000000-0000-4000-8000-000000000001",
  title_ru: "Ваза", status: "draft", updated_at: "2026-12-01T10:00:00.123456Z", images: [],
  material_ids: ["p"], technique_ids: ["t"], price: 5200, price_on_request: false, mark_ids: [],
} as unknown as AdminItemEdit;
let root: Root;
let host: HTMLDivElement;
const show = (row?: AdminItemEdit) => act(() => root.render(createElement(ItemForm, {
  item: row,
  options,
  markOptions: [{ maker_name: "Фабрика", name_ru: "Марка", id: "a", status: "published" }],
})));
const control = (name: string) => host.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const click = (sel: string) => act(() => host.querySelector<HTMLButtonElement>(sel)!.click());
const submit = () => act(async () => host.querySelector("form")!.requestSubmit());
const sent = () => actions.saveItem.mock.calls.at(-1)![1] as FormData;
function enter(name: string, value: string) {
  const field = control(name);
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  window.confirm = vi.fn(() => false);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Редактор предмета", () => {
  it("новый предмет создаётся черновиком, все 28 полей на месте, фото ждут идентификатора", async () => {
    show();
    const names = new Set([...host.querySelectorAll("[name]")].map((e) => e.getAttribute("name")));
    expect(names.size).toBe(28);
    expect(host.querySelector('input[type="file"]')).toBeNull();
    enter("title_ru", "Ваза");
    actions.saveItem.mockResolvedValue({ error: "Ошибка" });
    await submit();
    expect(sent().has("expected_updated_at")).toBe(false);
    expect(sent().get("status")).toBe("draft");
    expect(sent().get("price_on_request")).toBe("on");
  });

  it("после ошибки открывает вкладку поля, оставляет текст и отправляет обе классификации", async () => {
    show(item);
    enter("description_ru", "Моя правка");
    click("#tab-specs");
    enter("year_made_to", "1799");
    click("#tab-seo");
    enter("seo_title", "Ваза 1800 года");
    actions.saveItem.mockResolvedValue({ error: "Проверьте год", fieldErrors: { year_made_to: "Проверьте год" } });
    await submit();
    expect(document.activeElement).toBe(control("year_made_to"));
    expect(host.querySelector("#panel-specs")!.hasAttribute("hidden")).toBe(false);
    expect(control("description_ru").value).toBe("Моя правка");
    expect(sent().get("seo_title")).toBe("Ваза 1800 года");
    expect(sent().getAll("material_ids")).toEqual(["p"]);
    expect(sent().getAll("technique_ids")).toEqual(["t"]);
  });

  it("чужая правка не заменяет версию под введённым текстом, конфликт и обрыв сети сохраняют ввод", async () => {
    show(item);
    enter("subtitle_ru", "Мой текст");
    const newer = { ...item, title_ru: "Чужая правка", updated_at: "2026-12-01T10:00:02Z", status: "sold" as const };
    show(newer);
    expect(control("expected_updated_at").value).toBe(item.updated_at);
    actions.saveItem.mockResolvedValueOnce({ error: "Конфликт", conflict: newer }).mockRejectedValueOnce(new Error("offline"));
    await submit();
    expect(sent().get("expected_updated_at")).toBe(item.updated_at);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("Продано");
    await submit();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("Нет ответа");
    expect(control("subtitle_ru").value).toBe("Мой текст");
    expect(control("expected_updated_at").value).toBe(item.updated_at);
  });

  it("переход на цену по запросу не отправляет ранее выставленную сумму", async () => {
    show(item);
    click('[name="price_on_request"][value="on"]');
    actions.saveItem.mockResolvedValue({ error: "Ошибка" });
    await submit();
    expect(sent().has("price")).toBe(false);
    expect(sent().get("price_on_request")).toBe("on");
    click('[name="price_on_request"][value="off"]');
    expect(control("price").value).toBe("5200");
  });

  it("обычное сохранение оставляет продажу, а явный возврат требует подтверждения", async () => {
    show({ ...item, status: "sold" });
    actions.saveItem.mockResolvedValue({ error: "Ошибка" });
    await submit();
    expect(sent().get("status")).toBe("sold");
    expect(sent().has("confirm_return")).toBe(false);
    click("#return-sale");
    expect(actions.saveItem).toHaveBeenCalledTimes(1);
    window.confirm = () => true;
    await act(async () => host.querySelector<HTMLButtonElement>("#return-sale")!.click());
    expect(sent().get("status")).toBe("in_stock");
    expect(sent().get("confirm_return")).toBe("yes");
  });

  it("несохранённая правка защищена при переходе к заявкам, обновлении страницы и выходе", () => {
    show(item);
    enter("title_ru", "Ваза и крышка");
    const link = host.querySelector(".editor-inquiries")!;
    expect(link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
    expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);
    const logout = document.createElement("form");
    host.append(logout);
    expect(logout.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))).toBe(false);
    expect(window.confirm).toHaveBeenCalledTimes(2);
  });

  it("два нажатия до ответа сервера отправляют одну команду создания", async () => {
    show();
    enter("title_ru", "Новый предмет");
    actions.saveItem.mockResolvedValue({ error: "Адрес занят" });
    await act(async () => {
      const form = host.querySelector("form")!;
      form.requestSubmit();
      form.requestSubmit();
    });
    expect(actions.saveItem).toHaveBeenCalledTimes(1);
    expect(control("title_ru").value).toBe("Новый предмет");
    await submit();
    expect(actions.saveItem).toHaveBeenCalledTimes(2);
  });

  it("несохранённая марка остаётся при сохранении полей, а ошибка марок не стирает правки", async () => {
    show(item);
    click("#tab-marks");
    const mark = host.querySelector<HTMLSelectElement>(".editor-marks select")!;
    act(() => {
      mark.value = "a";
      mark.dispatchEvent(new Event("change", { bubbles: true }));
    });
    click(".editor-marks > div:first-of-type button");
    enter("subtitle_ru", "Подзаголовок");
    actions.saveItem.mockResolvedValueOnce({ ok: true });
    await submit();
    show({ ...item, subtitle_ru: "Подзаголовок", updated_at: "2026-12-01T10:00:02Z" });
    expect(host.querySelector(".editor-marks li")?.textContent).toContain("Фабрика — Марка");
    expect(host.querySelector(".editor-actions")?.textContent).toContain("Сохраните марки");
    enter("title_ru", "Правка");
    actions.setItemMarks.mockRejectedValueOnce(new Error("offline"));
    await act(async () => host.querySelector<HTMLButtonElement>(".editor-marks .admin-primary")!.click());
    expect(actions.setItemMarks).toHaveBeenCalledWith(item.id, ["a"], []);
    expect(host.querySelector(".editor-marks [role='alert']")?.textContent).toContain("Нет ответа");
    expect(control("title_ru").value).toBe("Правка");
  });

  it("чужая новая марка не снимается при объединении двух наборов", async () => {
    show({ ...item, mark_ids: ["a"] });
    click("#tab-marks");
    click(".editor-marks li button");
    actions.setItemMarks.mockResolvedValueOnce({ error: "Конфликт", currentIds: ["a", "b"] }).mockResolvedValueOnce({ ok: true });
    const save = () => host.querySelector<HTMLButtonElement>(".editor-marks .admin-primary")!;
    await act(async () => save().click());
    expect(actions.setItemMarks).toHaveBeenCalledWith(item.id, [], ["a"]);
    expect(host.querySelector(".editor-marks [role='alert']")?.textContent).toContain("Марки изменились");
    expect(save().disabled).toBe(true);
    click(".editor-marks section button:last-child");
    expect(actions.setItemMarks).toHaveBeenCalledOnce();
    await act(async () => save().click());
    expect(actions.setItemMarks).toHaveBeenLastCalledWith(item.id, ["b"], ["a", "b"]);
  });

  it("обновление карточки не перебазирует несохранённый список марок автоматически", () => {
    show({ ...item, mark_ids: ["a"] });
    click("#tab-marks");
    click(".editor-marks li button");
    show({ ...item, mark_ids: ["a", "b"] });
    expect(host.querySelector(".editor-marks [role='alert']")?.textContent).toContain("Марки изменились");
    expect(host.querySelector<HTMLButtonElement>(".editor-marks .admin-primary")!.disabled).toBe(true);
    expect(actions.setItemMarks).not.toHaveBeenCalled();
    click(".editor-marks section button:first-child");
    expect(host.querySelectorAll(".editor-marks li")).toHaveLength(2);
    expect(host.querySelector(".editor-marks [role='alert']")).toBeNull();
  });

  it("из двух фотографий повторяет загрузку только для неудачной", async () => {
    show(item);
    enter("title_ru", "Моя ваза");
    upload.mockResolvedValue({ error: null });
    actions.addItemImage.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ error: "Ошибка" }).mockResolvedValueOnce({ ok: true });
    const picker = host.querySelector<HTMLInputElement>('[type="file"]')!;
    Object.defineProperty(picker, "files", { value: [new File(["x"], "a.png"), new File(["y"], "b.png")] });
    await act(async () => { picker.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("b.png: Ошибка");
    await act(async () => host.querySelector<HTMLButtonElement>(".editor-upload-errors button")!.click());
    expect(upload).toHaveBeenCalledTimes(3);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(control("title_ru").value).toBe("Моя ваза");
  });
});
