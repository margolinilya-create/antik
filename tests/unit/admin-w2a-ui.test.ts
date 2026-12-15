// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const router = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
const actions = vi.hoisted(() => ({
  setItemStatus: vi.fn(),
  addItemImage: vi.fn(),
  deleteItemImage: vi.fn(),
  setPrimaryImage: vi.fn(),
  updateItemImageAlt: vi.fn(),
  moveItemImage: vi.fn(),
  saveItem: vi.fn(),
  updateTaxonomyTerm: vi.fn(),
  deleteTaxonomyTerm: vi.fn(),
  createTaxonomyTerm: vi.fn(),
  createTestimonial: vi.fn(),
  updateInquiryStatus: vi.fn(),
}));
const saveJournalPost = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("next/image", () => ({
  default: (p: { src: string; alt: string }) => createElement("img", { src: p.src, alt: p.alt }),
}));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));
vi.mock("@/app/(admin)/admin/actions", () => actions);
vi.mock("@/app/(admin)/admin/journal/actions", () => ({ saveJournalPost, setJournalCover: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: {} }));

import { ItemStatusQuickSelect } from "@/components/admin/ItemStatusQuickSelect";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { ItemForm } from "@/components/admin/ItemForm";
import { JournalForm } from "@/components/admin/JournalForm";
import { TaxonomyEditor } from "@/components/admin/TaxonomyEditor";
import { AddTermForm } from "@/components/admin/AddTermForm";
import { AddTestimonialForm } from "@/components/admin/AddTestimonialForm";
import { InquiryStatusSelect } from "@/components/admin/InquiryStatusSelect";
import { LoginForm } from "@/app/(auth)/login/LoginForm";
import type { AdminItemEdit, TaxonomyFullRow } from "@/lib/queries/admin";
import type { AdminJournalEdit } from "@/lib/queries/admin-journal";

const VERSION = "2026-12-15T12:30:01.123456+00:00";
const ID = "90000000-0000-4000-8000-000000000001";
let root: Root;
let host: HTMLDivElement;
const confirmSpy = vi.fn();

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  for (const f of Object.values(actions)) f.mockReset();
  saveJournalPost.mockReset();
  router.refresh.mockReset();
  confirmSpy.mockReset();
  window.confirm = confirmSpy;
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = (el: React.ReactElement) => act(() => root.render(el));
async function choose(select: HTMLSelectElement, value: string) {
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

/** Все поля формы с доступным именем: <label for>, обёртка <label> или aria-label. */
function unnamedControls(): string[] {
  return [...host.querySelectorAll<HTMLInputElement>("input:not([type=hidden]), select, textarea")]
    .filter((el) => !(el.labels && el.labels.length > 0) && !el.getAttribute("aria-label"))
    .map((el) => el.outerHTML.slice(0, 80));
}

describe("быстрый статус в списке (C-10, C-08)", () => {
  it.each(["archived", "draft"])("«%s»: спрашивает; «Отмена» — без действия, прежний статус", async (to) => {
    confirmSpy.mockReturnValue(false);
    render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "in_stock" }));
    const select = host.querySelector("select")!;
    await choose(select, to);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(actions.setItemStatus).not.toHaveBeenCalled();
    expect(select.value).toBe("in_stock");
  });

  it("«ОК» — статус меняется", async () => {
    confirmSpy.mockReturnValue(true);
    actions.setItemStatus.mockResolvedValue({ ok: true });
    render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "in_stock" }));
    await choose(host.querySelector("select")!, "archived");
    expect(actions.setItemStatus).toHaveBeenCalledWith(ID, "vaza", "archived", VERSION, false);
  });

  it.each(["in_stock", "reserved", "sold"])("публикация из черновика со статусом «%s» требует подтверждения", async (to) => {
    confirmSpy.mockReturnValue(false);
    render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "draft" }));
    await choose(host.querySelector("select")!, to);
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Опубликовать"));
    expect(actions.setItemStatus).not.toHaveBeenCalled();
    expect(host.querySelector("select")!.value).toBe("draft");
  });

  it.each(["in_stock", "reserved", "sold"])("«%s» у опубликованного предмета — без вопроса", async (to) => {
    actions.setItemStatus.mockResolvedValue({ ok: true });
    const status = to === "in_stock" ? "reserved" : "in_stock";
    render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status }));
    await choose(host.querySelector("select")!, to);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(actions.setItemStatus).toHaveBeenCalledWith(ID, "vaza", to, VERSION, false);
  });

  it("у списка есть имя: «Статус: <название>»", () => {
    render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "draft" }));
    expect(host.querySelector("select")!.getAttribute("aria-label")).toBe("Статус: Ваза");
  });
});

const IMAGES = [
  { id: "a", storage_path: `items/${ID}/a.webp`, alt_ru: null, width: 10, height: 10, is_primary: true },
  { id: "b", storage_path: `items/${ID}/b.webp`, alt_ru: null, width: 10, height: 10, is_primary: false },
];

describe("фото предмета (C-10, C-09, C-08)", () => {
  const deleteButtons = () => [...host.querySelectorAll<HTMLButtonElement>("button")].filter((b) => /^Удалить фото/.test(b.getAttribute("aria-label") ?? ""));

  it("«Удалить» спрашивает; «Отмена» — фото на месте", async () => {
    confirmSpy.mockReturnValue(false);
    render(createElement(ImageUploader, { itemId: ID, images: IMAGES }));
    expect(deleteButtons().map((b) => b.getAttribute("aria-label"))).toEqual(["Удалить фото 1", "Удалить фото 2"]);
    await act(async () => deleteButtons()[1].click());
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(actions.deleteItemImage).not.toHaveBeenCalled();
  });

  it("«ОК» — удаляет", async () => {
    confirmSpy.mockReturnValue(true);
    actions.deleteItemImage.mockResolvedValue({ ok: true });
    render(createElement(ImageUploader, { itemId: ID, images: IMAGES }));
    await act(async () => deleteButtons()[0].click());
    expect(actions.deleteItemImage).toHaveBeenCalledWith("a");
  });

  it("поле загрузки не display:none — до него доходит Tab; alt-поля подписаны", () => {
    render(createElement(ImageUploader, { itemId: ID, images: IMAGES }));
    const file = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(file.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(file.className).toMatch(/sr-only/);
    expect(file.closest("label")!.className).toMatch(/focus-within:/);
    expect(unnamedControls()).toEqual([]);
  });
});

const TAX: Record<string, unknown>[] = [];
const OPTIONS = { categories: TAX, eras: TAX, makers: TAX, materials: [{ id: "m1", slug: "bronza", name_ru: "Бронза" }], techniques: TAX } as never;
const ITEM = {
  id: ID, slug: "vaza", title_ru: "Ваза", subtitle_ru: null, description_ru: null, provenance_ru: null,
  category_id: null, era_id: null, maker_id: null, material_ids: [], technique_ids: [], condition: null,
  condition_note_ru: null, year_made_text: null, year_made_from: null, year_made_to: null, length_mm: null,
  height_mm: null, width_mm: null, depth_mm: null, diameter_mm: null, weight_g: null, price: null, currency: "RUB",
  price_on_request: true, status: "draft", is_featured: false, seo_title: null, seo_description: null,
  published_at: null, images: [], updated_at: "2026-12-07T10:00:00Z",
} as unknown as AdminItemEdit;

describe("форма предмета: подписи полей (C-08)", () => {
  it("каждое поле — с доступным именем", () => {
    render(createElement(ItemForm, { item: ITEM, options: OPTIONS }));
    expect(unnamedControls()).toEqual([]);
    expect(host.querySelector<HTMLInputElement>("#title_ru")!.labels![0].textContent).toBe("Название *");
  });
});

describe("форма предмета: «Сохранено» только с сохранённой строкой (п. 12)", () => {
  it("до прихода обновлённой строки форма закрыта для ввода и «Сохранено» нет; после — открыта", async () => {
    actions.saveItem.mockResolvedValue({ ok: true });
    render(createElement(ItemForm, { item: ITEM, options: OPTIONS }));
    await act(async () => {
      host.querySelector("form")!.requestSubmit();
    });
    // Ответ «ok» пришёл, строка ещё старая (updated_at тот же): ввод был бы стёрт перемонтированием.
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(true);
    const typedBefore = host.querySelector<HTMLInputElement>('[name="subtitle_ru"]')!;
    render(createElement(ItemForm, { item: { ...ITEM, subtitle_ru: "с сервера", updated_at: "2026-12-07T10:00:05Z" }, options: OPTIONS }));
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Сохранено.");
    expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(false);
    const subtitle = host.querySelector<HTMLInputElement>('[name="subtitle_ru"]')!;
    expect(subtitle).not.toBe(typedBefore); // форма смонтирована из сохранённой строки
    expect(subtitle.value).toBe("с сервера");
  });

  it("после прихода строки фокус — на «Сохранено.»", async () => {
    actions.saveItem.mockResolvedValue({ ok: true });
    render(createElement(ItemForm, { item: ITEM, options: OPTIONS }));
    await act(async () => {
      host.querySelector("form")!.requestSubmit();
    });
    render(createElement(ItemForm, { item: { ...ITEM, updated_at: "2026-12-07T10:00:05Z" }, options: OPTIONS }));
    expect(document.activeElement).toBe(host.querySelector('[role="status"]'));
  });

  it("строка так и не пришла — через 8 с форма открыта, сообщение просит обновить страницу (фикс 1, п. 5)", async () => {
    vi.useFakeTimers();
    try {
      actions.saveItem.mockResolvedValue({ ok: true });
      render(createElement(ItemForm, { item: ITEM, options: OPTIONS }));
      await act(async () => {
        host.querySelector("form")!.requestSubmit();
      });
      expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(true);
      await act(async () => {
        vi.advanceTimersByTime(8000);
      });
      expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(false);
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Сохранено. Обновите страницу, чтобы увидеть данные из базы.",
      );
      expect(document.activeElement).toBe(host.querySelector('[role="status"]'));
    } finally {
      vi.useRealTimers();
    }
  });

  it("ошибка — форма открыта сразу, «Сохранено» нет", async () => {
    actions.saveItem.mockResolvedValue({ error: "Сбой" });
    render(createElement(ItemForm, { item: ITEM, options: OPTIONS }));
    await act(async () => {
      host.querySelector("form")!.requestSubmit();
    });
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(false);
  });
});

const POST: AdminJournalEdit = {
  id: "80000000-0000-4000-8000-000000000001", slug: "kleyma", title_ru: "Клейма", excerpt_ru: null, body_ru: null,
  cover_path: null, seo_title: null, seo_description: null, is_featured: false, published_at: null,
  updated_at: "2026-12-07T10:00:00Z",
};

describe("форма статьи: удачное сохранение всегда показывает сохранённое (п. 13)", () => {
  it("очищенный адрес: в БД остался прежний — после сохранения поле снова его показывает", async () => {
    saveJournalPost.mockResolvedValue({ ok: true });
    render(createElement(JournalForm, { post: POST }));
    const slug = host.querySelector<HTMLInputElement>('[name="slug"]')!;
    slug.value = "";
    await act(async () => {
      host.querySelector("form")!.requestSubmit();
    });
    // Пришла сохранённая строка: поля те же, что были (адрес не сменился), updated_at новый.
    render(createElement(JournalForm, { post: { ...POST, updated_at: "2026-12-07T10:00:09Z" } }));
    expect(host.querySelector<HTMLInputElement>('[name="slug"]')!.value).toBe("kleyma");
    expect(host.textContent).toContain("Сохранено");
  });

  it("строка не пришла — через 8 с форма статьи открыта, «Обновите страницу»", async () => {
    vi.useFakeTimers();
    try {
      saveJournalPost.mockResolvedValue({ ok: true });
      render(createElement(JournalForm, { post: POST }));
      await act(async () => {
        host.querySelector("form")!.requestSubmit();
      });
      expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(true);
      await act(async () => {
        vi.advanceTimersByTime(8000);
      });
      expect(host.querySelector<HTMLFieldSetElement>("fieldset[data-form-body]")!.disabled).toBe(false);
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Сохранено. Обновите страницу, чтобы увидеть данные из базы.",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("смена обложки (updated_at без сохранения формы) несохранённый ввод не трогает", () => {
    render(createElement(JournalForm, { post: POST }));
    host.querySelector<HTMLInputElement>('[name="title_ru"]')!.value = "Набираю";
    render(createElement(JournalForm, { post: { ...POST, cover_path: "journal/x/c.webp", updated_at: "2026-12-07T10:01:00Z" } }));
    expect(host.querySelector<HTMLInputElement>('[name="title_ru"]')!.value).toBe("Набираю");
  });
});

const TERM: TaxonomyFullRow = {
  id: "60000000-0000-4000-8000-000000000001", slug: "chasy", name_ru: "Часы", sort_order: 3, seo_title: null,
  seo_description: null, intro_ru: null, body_ru: null, name_en: null, country: null, founded: null,
  tagline_ru: null, bio_ru: null, is_featured: false, is_visible: false,
};

describe("справочники (C-08, C-11, C-12, C-20)", () => {
  it("поля и кнопки записи названы; развёрнутая запись — тоже", async () => {
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM], hasSeo: true, hasBody: true }));
    expect(unnamedControls()).toEqual([]);
    const more = host.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
    expect(more.getAttribute("aria-label")).toBe("Подробнее: Часы");
    expect(host.querySelector('button[title="Удалить"]')!.getAttribute("aria-label")).toBe("Удалить «Часы»");
    await act(async () => more.click());
    expect(unnamedControls()).toEqual([]);
    expect(host.querySelector<HTMLInputElement>('input[type="checkbox"][name="is_visible"]')!.checked).toBe(false);
  });

  it("у поля названия записи — своё имя «Название: <запись>» (фикс 1, п. 7)", () => {
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM, { ...TERM, id: "x2", slug: "lampy", name_ru: "Лампы" }], hasSeo: true, hasBody: true }));
    const names = [...host.querySelectorAll<HTMLInputElement>("li > fieldset > div > input")].map((i) => i.getAttribute("aria-label"));
    expect(names).toEqual(["Название: Часы", "Название: Лампы"]);
  });

  it("раскрытая запись остаётся раскрытой, когда после сохранения строка монтируется заново (фикс 1, п. 3)", async () => {
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM], hasSeo: true, hasBody: true }));
    await act(async () => host.querySelector<HTMLButtonElement>("button[aria-expanded]")!.click());
    const before = host.querySelector('input[name="is_visible"]');
    expect(before).not.toBeNull();
    // Пришла сохранённая строка: ключ (вся строка) новый — строка смонтирована заново.
    render(createElement(TaxonomyEditor, { table: "categories", rows: [{ ...TERM, is_visible: true }], hasSeo: true, hasBody: true }));
    const after = host.querySelector<HTMLInputElement>('input[name="is_visible"]');
    expect(after).not.toBeNull();
    expect(after).not.toBe(before);
    expect(after!.checked).toBe(true);
  });

  it("пока идёт сохранение, «Подробнее» и «Удалить» недоступны (панель не захлопнется под рукой)", async () => {
    let finish: (v: unknown) => void = () => {};
    actions.updateTaxonomyTerm.mockReturnValue(new Promise((r) => (finish = r)));
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM], hasSeo: true, hasBody: true }));
    await act(async () => host.querySelector<HTMLButtonElement>("button[aria-expanded]")!.click());
    const save = [...host.querySelectorAll("button")].find((b) => b.textContent === "Сохранить")!;
    await act(async () => save.click());
    expect(host.querySelector<HTMLFieldSetElement>("li > fieldset")!.disabled).toBe(true);
    await act(async () => finish({ ok: true }));
    expect(host.querySelector<HTMLFieldSetElement>("li > fieldset")!.disabled).toBe(false);
  });

  it("видимость раздела уходит в сохранение", async () => {
    actions.updateTaxonomyTerm.mockResolvedValue({ ok: true });
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM], hasSeo: true, hasBody: true }));
    await act(async () => host.querySelector<HTMLButtonElement>("button[aria-expanded]")!.click());
    await act(async () => host.querySelector<HTMLInputElement>('input[name="is_visible"]')!.click());
    const save = [...host.querySelectorAll("button")].find((b) => b.textContent === "Сохранить")!;
    await act(async () => save.click());
    expect(actions.updateTaxonomyTerm.mock.calls[0][2]).toMatchObject({ is_visible: true });
  });

  it("отказ удаления: предметы — ссылками внутри сообщения", async () => {
    confirmSpy.mockReturnValue(true);
    actions.deleteTaxonomyTerm.mockResolvedValue({
      error: "Нельзя удалить: запись используется (2 предмета).",
      links: [{ href: `/admin/items/${ID}/edit`, label: "Ваза" }],
    });
    render(createElement(TaxonomyEditor, { table: "categories", rows: [TERM], hasSeo: true, hasBody: true }));
    await act(async () => host.querySelector<HTMLButtonElement>('button[title="Удалить"]')!.click());
    const alert = host.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain("Нельзя удалить");
    expect(alert.querySelector(`a[href="/admin/items/${ID}/edit"]`)?.textContent).toBe("Ваза");
  });

  it("добавление: поле подписано, у категории — «Показывать на витрине» (по умолчанию нет)", async () => {
    actions.createTaxonomyTerm.mockResolvedValue({ ok: true });
    render(createElement(AddTermForm, { table: "categories", groupTitle: "Категории" }));
    expect(unnamedControls()).toEqual([]);
    // Видимая подпись, а не aria-label и placeholder (фикс 1, п. 7).
    const field = host.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
    expect(field.labels![0].textContent).toBe("Новое значение: Категории");
    expect(field.getAttribute("aria-label")).toBeNull();
    expect(field.getAttribute("placeholder")).toBeNull();
    const name = host.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(name, "Часы");
      name.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => host.querySelector("form")!.requestSubmit());
    expect(actions.createTaxonomyTerm).toHaveBeenCalledWith("categories", { name_ru: "Часы", is_visible: false });
    expect(host.querySelector("button[type=submit]")!.getAttribute("aria-label")).toBe("Добавить");
  });
});

describe("отзывы: «Добавлено» после удачного добавления (C-20)", () => {
  it("после ok — role=status «Добавлено», форма пуста; после ошибки — нет", async () => {
    actions.createTestimonial.mockResolvedValue({ ok: true });
    render(createElement(AddTestimonialForm));
    const fill = () => {
      host.querySelector<HTMLInputElement>('[name="author_name"]')!.value = "Анна";
      host.querySelector<HTMLTextAreaElement>('[name="text_ru"]')!.value = "Текст отзыва";
    };
    fill();
    await act(async () => host.querySelector("form")!.requestSubmit());
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Добавлено");
    actions.createTestimonial.mockResolvedValue({ error: "Укажите источник" });
    fill();
    await act(async () => host.querySelector("form")!.requestSubmit());
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("Укажите источник");
  });
});

describe("заявка: статус (C-08, C-18)", () => {
  it("список назван; после продажи по заявке — только «Сделка»", () => {
    render(createElement(InquiryStatusSelect, { updatedAt: "2026-12-10T12:00:00Z", id: ID, status: "won", soldHere: true }));
    const select = host.querySelector("select")!;
    expect(select.getAttribute("aria-label")).toBe("Статус заявки");
    const enabled = [...select.options].filter((o) => !o.disabled).map((o) => o.value);
    expect(enabled).toEqual(["won"]);
  });
  it("без продажи — все статусы", () => {
    render(createElement(InquiryStatusSelect, { updatedAt: "2026-12-10T12:00:00Z", id: ID, status: "new" }));
    expect([...host.querySelector("select")!.options].every((o) => !o.disabled)).toBe(true);
  });
});

describe("вход: подписи полей (C-08)", () => {
  it("email и пароль связаны с подписями", () => {
    render(createElement(LoginForm));
    expect(unnamedControls()).toEqual([]);
  });
});
