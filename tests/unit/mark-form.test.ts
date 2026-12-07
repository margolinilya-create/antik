// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const saveMark = vi.hoisted(() => vi.fn());
vi.mock("@/app/(admin)/admin/marks/actions", () => ({ saveMark }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { MarkForm } from "@/components/admin/reference/MarkForm";

const FACTORIES = [
  { id: "a1000000-0000-4000-8000-000000000001", slug: "meissen", name_ru: "Майсен", country_code: "DE", reference_status: "published" as const },
];

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  saveMark.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

async function submit() {
  await act(async () => {
    host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

describe("MarkForm", () => {
  it("ошибка поля: aria-invalid, текст под полем, фокус на первом поле с ошибкой", async () => {
    saveMark.mockResolvedValue({
      error: "Проверьте отмеченные поля (2).",
      fieldErrors: { name_ru: "Укажите название", year_to: "«Год до» не может быть раньше «Год от»" },
    });
    act(() => root.render(createElement(MarkForm, { factories: FACTORIES })));
    await submit();
    const name = host.querySelector<HTMLInputElement>('[name="name_ru"]')!;
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(name.getAttribute("aria-describedby")).toBe("name_ru-error");
    expect(host.querySelector("#name_ru-error")?.textContent).toBe("Укажите название");
    expect(host.querySelector("#year_to-error")?.textContent).toBe("«Год до» не может быть раньше «Год от»");
    expect(document.activeElement).toBe(name);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("Проверьте отмеченные поля (2).");
  });

  it("цвета и мотивы — флажки из словарей; отправляются все отмеченные", async () => {
    saveMark.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(MarkForm, { factories: FACTORIES })));
    act(() => {
      host.querySelector<HTMLInputElement>('input[name="colors"][value="blue"]')!.click();
      host.querySelector<HTMLInputElement>('input[name="motifs"][value="crossed_swords"]')!.click();
    });
    await submit();
    const fd = saveMark.mock.calls[0][1] as FormData;
    expect(fd.getAll("colors")).toEqual(["blue"]);
    expect(fd.getAll("motifs")).toEqual(["crossed_swords"]);
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Сохранено");
  });
});
