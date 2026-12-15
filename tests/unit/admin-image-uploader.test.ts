// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const refresh = vi.hoisted(() => vi.fn());
const actions = vi.hoisted(() => ({
  addItemImage: vi.fn(),
  deleteItemImage: vi.fn(),
  setPrimaryImage: vi.fn(),
  updateItemImageAlt: vi.fn(),
  moveItemImage: vi.fn(),
}));
const setJournalCover = vi.hoisted(() => vi.fn());
const storage = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) =>
    createElement("img", { src: props.src, alt: props.alt, className: props.className }),
}));
vi.mock("@/app/(admin)/admin/actions", () => actions);
vi.mock("@/app/(admin)/admin/journal/actions", () => ({ setJournalCover }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ storage: { from: () => storage } }) }));
vi.mock("@/lib/images/prepare", async (orig) => ({
  ...(await orig<typeof import("@/lib/images/prepare")>()),
  prepareImage: async () => ({ blob: new Blob(["x"], { type: "image/webp" }), width: 10, height: 10, blurDataUrl: null }),
}));

import { ImageUploader } from "@/components/admin/ImageUploader";
import { JournalCoverUploader } from "@/components/admin/JournalCoverUploader";

const ITEM = "90000000-0000-4000-8000-000000000001";
const images = [
  { id: "a", storage_path: `items/${ITEM}/a.webp`, alt_ru: null, width: 10, height: 10, is_primary: true },
  { id: "b", storage_path: `items/${ITEM}/b.webp`, alt_ru: null, width: 10, height: 10, is_primary: false },
];

let root: Root;
let host: HTMLDivElement;
const button = (text: string) => [...host.querySelectorAll("button")].filter((b) => b.textContent?.trim() === text);
const byTitle = (title: string) => [...host.querySelectorAll<HTMLButtonElement>(`button[title="${title}"]`)];

async function chooseFile() {
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { value: [new File(["x"], "vaza.jpg", { type: "image/jpeg" })] });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

beforeEach(() => {
  // Удаление фото спрашивает подтверждение (C-10): здесь владелец отвечает «ОК».
  window.confirm = () => true;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  vi.clearAllMocks();
  storage.upload.mockResolvedValue({ error: null });
  storage.remove.mockResolvedValue({ data: [{}], error: null });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ImageUploader — удаление фото", () => {
  it("ответ действия «файл не удалён» показывается рядом с фото (role=alert)", async () => {
    const notice = "Фото снято с предмета, но файл не удалось удалить из хранилища.";
    actions.deleteItemImage.mockResolvedValue({ error: notice });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await act(async () => button("Удалить")[1].click());
    expect(actions.deleteItemImage).toHaveBeenCalledWith("b");
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(notice);
    expect(refresh).toHaveBeenCalled();
  });

  it("успешное удаление — без сообщения", async () => {
    actions.deleteItemImage.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await act(async () => button("Удалить")[0].click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });
});

describe("ImageUploader — alt-текст", () => {
  const field = () => host.querySelectorAll<HTMLInputElement>('input[placeholder="alt-текст"]')[0];
  async function type(text: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      setter.call(field(), text);
      field().dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  async function leave() {
    await act(async () => {
      field().focus();
      field().blur();
    });
  }
  const altAlert = () => field().parentElement?.querySelector('[role="alert"]') ?? null;

  function renderAlt(alt: string | null) {
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images: [{ ...images[0], alt_ru: alt }] })));
  }

  it("обновление чужого описания меняет чистое поле, простой уход с поля ничего не отправляет", async () => {
    renderAlt("Первый текст");
    renderAlt("Описание коллеги");
    expect(field().value).toBe("Описание коллеги");
    await leave();
    expect(actions.updateItemImageAlt).not.toHaveBeenCalled();
  });

  it("чистое поле после своего сохранения также следует за новыми данными", async () => {
    actions.updateItemImageAlt.mockResolvedValue({ ok: true });
    renderAlt(null);
    await type("Своё описание");
    await leave();
    renderAlt("Своё описание");
    renderAlt("Другой ракурс");
    expect(field().value).toBe("Другой ракурс");
    await leave();
    expect(actions.updateItemImageAlt).toHaveBeenCalledOnce();
  });

  it("при правке сохраняет текст и требует явного выбора после смены исходного описания", async () => {
    renderAlt(null);
    await type("Мой вариант");
    renderAlt("Чужая правка");
    await leave();
    expect(actions.updateItemImageAlt).not.toHaveBeenCalled();
    expect(field().value).toBe("Мой вариант");
    expect(altAlert()?.textContent).toContain("изменилось");
    actions.updateItemImageAlt.mockResolvedValue({ ok: true });
    await act(async () => button("Сохранить мой текст")[0].click());
    expect(actions.updateItemImageAlt).toHaveBeenCalledWith("a", "Мой вариант", "Чужая правка");
    expect(altAlert()).toBeNull();
  });

  it("отказ сервера при удалённом в другой вкладке описании оставляет выбор пользователю", async () => {
    actions.updateItemImageAlt.mockResolvedValue({ error: "Конфликт", currentAlt: null });
    renderAlt("Было");
    await type("Стало");
    await leave();
    await leave();
    expect(actions.updateItemImageAlt).toHaveBeenCalledOnce();
    expect(field().value).toBe("Стало");
    act(() => button("Принять сохранённое")[0].click());
    expect(field().value).toBe("");
    expect(altAlert()).toBeNull();
  });

  it("ошибка — без зелёной рамки: aria-invalid, красная рамка и своё сообщение; текст остаётся", async () => {
    actions.updateItemImageAlt.mockResolvedValue({ error: "Фото не найдено — обновите страницу." });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await type("Ваза, вид сбоку");
    await leave();
    expect(actions.updateItemImageAlt).toHaveBeenCalledWith("a", "Ваза, вид сбоку", null);
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().className).toContain("border-red-700");
    expect(field().className).not.toContain("border-green-400");
    expect(altAlert()?.textContent).toBe("Фото не найдено — обновите страницу.");
    expect(altAlert()?.className).toContain("text-[11px]");
    expect(altAlert()?.className).toContain("text-red-700");
    expect(field().value).toBe("Ваза, вид сбоку");
  });

  it("ввод убирает ошибку, повторный уход с поля сохраняет снова", async () => {
    actions.updateItemImageAlt
      .mockResolvedValueOnce({ error: "Не удалось сохранить alt-текст" })
      .mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await type("Ваза");
    await leave();
    expect(altAlert()).not.toBeNull();
    await type("Ваза, клеймо");
    expect(altAlert()).toBeNull();
    expect(field().hasAttribute("aria-invalid")).toBe(false);
    await leave();
    expect(actions.updateItemImageAlt).toHaveBeenCalledTimes(2);
    expect(field().className).toContain("border-green-400");
  });

  it("ошибка и повтор без ввода — уход с поля снова сохраняет; успех убирает ошибку", async () => {
    actions.updateItemImageAlt
      .mockResolvedValueOnce({ error: "Не удалось сохранить alt-текст" })
      .mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await type("Ваза");
    await leave();
    await leave();
    expect(actions.updateItemImageAlt).toHaveBeenCalledTimes(2);
    expect(altAlert()).toBeNull();
    expect(field().hasAttribute("aria-invalid")).toBe(false);
  });

  it("успех — зелёная рамка, без ошибки", async () => {
    actions.updateItemImageAlt.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    await type("Ваза");
    await leave();
    expect(field().className).toContain("border-green-400");
    expect(altAlert()).toBeNull();
  });
});

describe("ImageUploader — вид (ADM-3, §2.3)", () => {
  it("стрелки — поле касания не меньше 24×24, «Удалить» — red-700, превью без обрезки", () => {
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images })));
    for (const b of [...byTitle("Левее"), ...byTitle("Правее")]) {
      expect(b.className).toMatch(/\bsize-(6|7|8)\b/);
    }
    for (const b of button("Удалить")) {
      expect(b.className).toMatch(/\btext-red-700\b/);
      expect(b.className).not.toMatch(/\btext-red-(500|600)\b/);
    }
    for (const img of host.querySelectorAll("img")) {
      expect(img.className).toContain("object-contain");
      expect(img.className).not.toContain("object-cover");
    }
  });
});

describe("загрузка: регистрация не удалась — файл не остаётся сиротой", () => {
  it("ImageUploader: addItemImage вернул ошибку — загруженный файл удаляется, ошибка видна", async () => {
    actions.addItemImage.mockResolvedValue({ error: "Не удалось сохранить изображение" });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images: [] })));
    await chooseFile();
    const uploaded = storage.upload.mock.calls[0][0] as string;
    expect(uploaded).toMatch(new RegExp(`^items/${ITEM}/`));
    expect(storage.remove).toHaveBeenCalledWith([uploaded]);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("vaza.jpg: Не удалось сохранить изображение");
  });

  it("ImageUploader: успех — файл не удаляется", async () => {
    actions.addItemImage.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ImageUploader, { itemId: ITEM, images: [] })));
    await chooseFile();
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it("JournalCoverUploader: setJournalCover вернул ошибку — загруженный файл удаляется", async () => {
    const POST = "80000000-0000-4000-8000-000000000001";
    setJournalCover.mockResolvedValue({ error: "Не удалось сохранить обложку" });
    act(() => root.render(createElement(JournalCoverUploader, { postId: POST, coverPath: null })));
    await chooseFile();
    const uploaded = storage.upload.mock.calls[0][0] as string;
    expect(uploaded).toMatch(new RegExp(`^journal/${POST}/`));
    expect(storage.remove).toHaveBeenCalledWith([uploaded]);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("Не удалось сохранить обложку");
  });
});
