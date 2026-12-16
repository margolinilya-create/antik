// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MakeOffer } from "@/components/item/MakeOffer";
import { RequestMedia } from "@/components/item/RequestMedia";
import { WaitlistForm } from "@/components/item/WaitlistForm";
import { SellForm } from "@/components/marketing/SellForm";
import { SourcingForm } from "@/components/marketing/SourcingForm";
import { Newsletter } from "@/components/marketing/Newsletter";
import { CartView } from "@/app/(storefront)/cart/CartView";
import { useCart } from "@/lib/cart/store";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * B-01, B-04…B-06: ответ сервера с ошибкой не стирает введённое (React 19 сбрасывает форму после
 * действия `<form action>`), ошибка — role="alert" и привязана к полю, успех — role="status" с фокусом.
 * Действие здесь — заглушка: отвечает тем, что задал тест, и запоминает присланные поля.
 */
const h = vi.hoisted(() => ({
  reply: {} as Record<string, unknown>,
  sent: [] as Record<string, FormDataEntryValue>[],
}));

vi.mock("@/app/(storefront)/leads", () => {
  // Каждый ответ сервера — новый объект (как у настоящего server action после разбора ответа).
  const action = async (_prev: unknown, fd: FormData) => {
    h.sent.push(Object.fromEntries(fd.entries()));
    return { ...h.reply };
  };
  return {
    makeOffer: action,
    requestInfo: action,
    waitlistRequest: action,
    sellRequest: action,
    sourcingRequest: action,
    subscribeNewsletter: action,
  };
});
vi.mock("@/app/(storefront)/cart/actions", () => ({
  submitCartInquiry: async (_prev: unknown, fd: FormData) => {
    h.sent.push(Object.fromEntries(fd.entries()));
    return { ...h.reply };
  },
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  h.sent = [];
  h.reply = {};
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  useCart.setState({ items: [] });
  localStorage.removeItem("antik-cookie-consent");
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

type Fields = Record<string, string>;
interface FormCase {
  name: string;
  Form: ComponentType<never>;
  props: object;
  toggle?: string;
  fields: Fields;
  errorField: string;
}

const CONTACT: Fields = {
  customer_name: "Аграфена Секретнова",
  phone: "abc",
  telegram: "@agrafena",
};

const FORMS: FormCase[] = [
  {
    name: "MakeOffer",
    Form: MakeOffer as ComponentType<never>,
    props: { slug: "vaza" },
    toggle: "Предложи свою цену",
    fields: { offer_amount: "65 000", ...CONTACT },
    errorField: "phone",
  },
  {
    name: "RequestMedia",
    Form: RequestMedia as ComponentType<never>,
    props: { slug: "vaza" },
    toggle: "Запросить фото / видео",
    fields: { ...CONTACT, message_ru: "Покажите клеймо" },
    errorField: "phone",
  },
  {
    name: "WaitlistForm",
    Form: WaitlistForm as ComponentType<never>,
    props: { itemSlug: "vaza" },
    toggle: "Сообщить, если освободится",
    fields: { ...CONTACT, message_ru: "Жду" },
    errorField: "phone",
  },
  {
    name: "SellForm",
    Form: SellForm as ComponentType<never>,
    props: {},
    fields: { ...CONTACT, email: "a@b.ru", message_ru: "Ваза Мейсен" },
    errorField: "phone",
  },
  {
    name: "SourcingForm",
    Form: SourcingForm as ComponentType<never>,
    props: {},
    fields: { ...CONTACT, email: "a@b.ru", message_ru: "Ищу самовар" },
    errorField: "phone",
  },
  {
    name: "Newsletter",
    Form: Newsletter as ComponentType<never>,
    props: { source: "footer" },
    fields: { email: "agrafena@example" },
    errorField: "email",
  },
  {
    name: "CartView",
    Form: CartView as ComponentType<never>,
    props: {},
    fields: { ...CONTACT, email: "a@b.ru", message_ru: "Позвоните вечером" },
    errorField: "phone",
  },
];

function render(c: FormCase): HTMLFormElement {
  if (c.name === "CartView") {
    useCart.setState({
      items: [{ slug: "vaza", title: "Ваза", price: null, currency: "RUB", price_on_request: true }],
    });
  }
  act(() => root.render(createElement(c.Form, c.props as never)));
  if (c.toggle) {
    const btn = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === c.toggle);
    act(() => btn!.click());
  }
  return host.querySelector("form")!;
}

function control(form: HTMLFormElement, name: string) {
  const el = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`);
  expect(el, name).not.toBeNull();
  return el!;
}

function fill(form: HTMLFormElement, fields: Fields) {
  for (const [name, value] of Object.entries(fields)) control(form, name).value = value;
  (form.querySelector<HTMLInputElement>('input[name="consent"]')!).checked = true;
}

async function submit(form: HTMLFormElement) {
  await act(async () => {
    form.requestSubmit();
  });
}

const expectedGoal: Record<string, string> = {
  CartView: "lead_cart",
  SellForm: "lead_sell",
  SourcingForm: "lead_sourcing",
  MakeOffer: "lead_offer",
  RequestMedia: "lead_media",
  WaitlistForm: "lead_waitlist",
  Newsletter: "subscribe",
};

describe.each(FORMS)("$name · аналитика", (c) => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123456");
    vi.stubGlobal("ym", vi.fn());
    vi.stubGlobal("gtag", vi.fn());
    localStorage.setItem("antik-cookie-consent", "all");
  });

  it("ошибка и повторная отправка дают одну цель без полей формы", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Попробуйте ещё раз" };
    await submit(form);
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();
    h.reply = { ok: true };
    await submit(form);
    act(() => root.render(createElement(c.Form, c.props as never)));
    expect(window.ym).toHaveBeenCalledExactlyOnceWith(123456, "reachGoal", expectedGoal[c.name]);
    expect(window.gtag).toHaveBeenCalledExactlyOnceWith("event", expectedGoal[c.name]);
  });

  it.each(["necessary", null])("при выборе %s заявка уходит без аналитики", async (choice) => {
    if (choice) localStorage.setItem("antik-cookie-consent", choice);
    else localStorage.removeItem("antik-cookie-consent");
    const form = render(c);
    fill(form, c.fields);
    h.reply = { ok: true };
    await submit(form);
    expect(h.sent).toHaveLength(1);
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();
  });

  it("ответ об успехе при заполненной ловушке не становится конверсией", async () => {
    const form = render(c);
    fill(form, c.fields);
    control(form, "extra_info").value = " ";
    h.reply = { ok: true };
    await submit(form);
    expect(h.sent[0].extra_info).toBe(" ");
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();
  });
});

describe.each(FORMS)("$name", (c) => {
  it("ошибка сервера: всё введённое и согласие на месте (B-01)", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = {
      error: "Телефон: только цифры, пробелы и знаки + - ( )",
      field: c.errorField,
      values: { ...c.fields, consent: true },
    };
    await submit(form);

    expect(h.sent).toHaveLength(1);
    const after = host.querySelector("form")!;
    for (const [name, value] of Object.entries(c.fields)) expect(control(after, name).value, name).toBe(value);
    expect(after.querySelector<HTMLInputElement>('input[name="consent"]')!.checked).toBe(true);
  });

  it("ответ с ошибкой без values — введённое всё равно на месте: формы не сбрасываются вовсе (B-01)", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Не удалось отправить заявку.", field: c.errorField };
    await submit(form);
    const after = host.querySelector("form")!;
    for (const [name, value] of Object.entries(c.fields)) expect(control(after, name).value, name).toBe(value);
    expect(after.querySelector<HTMLInputElement>('input[name="consent"]')!.checked).toBe(true);
  });

  it("с JS введённое не попадает в атрибуты DOM: ни value=, ни текста в textarea (Вебвизор)", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Текст ошибки", field: c.errorField, values: { ...c.fields, consent: true } };
    await submit(form);
    const after = host.querySelector("form")!;
    for (const [name, value] of Object.entries(c.fields)) {
      const el = control(after, name);
      expect(el.value, name).toBe(value);
      expect(el.getAttribute("value"), name).toBeNull();
      if (el instanceof HTMLTextAreaElement) expect(el.textContent, name).toBe("");
    }
    expect(after.querySelector('input[name="consent"]')!.hasAttribute("checked")).toBe(false);
    expect(after.outerHTML).not.toContain("Аграфена");
  });

  it("та же ошибка второй раз — новый узел role=alert: экранный диктор прочтёт её снова", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Текст ошибки", field: c.errorField };
    await submit(form);
    const first = host.querySelector('[role="alert"]');
    expect(first).not.toBeNull();
    await submit(host.querySelector("form")!);
    const second = host.querySelector('[role="alert"]');
    expect(second?.textContent).toBe("Текст ошибки");
    expect(second).not.toBe(first);
    expect(first!.isConnected).toBe(false);
  });

  it("ошибка — role=alert; поле с ошибкой — aria-invalid и aria-describedby на текст ошибки (B-04, B-05)", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Текст ошибки", field: c.errorField, values: { ...c.fields, consent: true } };
    await submit(form);

    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe("Текст ошибки");
    expect(alert?.id).not.toBe("");
    const bad = control(host.querySelector("form")!, c.errorField);
    expect(bad.getAttribute("aria-invalid")).toBe("true");
    expect(bad.getAttribute("aria-describedby")?.split(" ")).toContain(alert!.id);
    expect(document.activeElement).toBe(bad);
    // Остальные поля не помечены.
    for (const name of Object.keys(c.fields).filter((n) => n !== c.errorField)) {
      expect(control(host.querySelector("form")!, name).hasAttribute("aria-invalid"), name).toBe(false);
    }
  });

  it("нет согласия — флажок помечен и связан с ошибкой", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { error: "Подтвердите согласие", field: "consent", values: { ...c.fields, consent: false } };
    await submit(form);
    const box = host.querySelector<HTMLInputElement>('input[name="consent"]')!;
    const alert = host.querySelector('[role="alert"]')!;
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(box.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
    expect(document.activeElement).toBe(box);
  });

  it("успех — role=status, фокус на сообщении (B-04, B-06)", async () => {
    const form = render(c);
    fill(form, c.fields);
    h.reply = { ok: true };
    await submit(form);
    const status = host.querySelector<HTMLElement>('[role="status"]');
    expect(status).not.toBeNull();
    expect(document.activeElement).toBe(status);
  });

  it("поля с ПДн ограничены по длине — как схема на сервере", () => {
    const form = render(c);
    const max: Record<string, number> = { customer_name: 120, phone: 40, telegram: 80, email: 254, message_ru: 3000 };
    for (const name of Object.keys(c.fields).filter((n) => n in max)) {
      expect(control(form, name).maxLength, name).toBe(max[name]);
    }
  });
});

describe("корзина: отправка и сумма (B-03, A-02)", () => {
  const item = { slug: "vaza", title: "Ваза", price: null, currency: "RUB" as const, price_on_request: true };

  it("передаёт только slug и сохраняет все выбранные предметы при превышении лимита", async () => {
    const items = Array.from({ length: 51 }, (_, i) => ({ ...item, slug: `vaza-${i}`, image: "/photo.jpg" }));
    useCart.setState({ items });
    act(() => root.render(createElement(CartView)));
    const form = host.querySelector("form")!;
    fill(form, { customer_name: "Тест", phone: "+70000000000" });
    h.reply = { error: "В одной заявке может быть не больше 50 предметов." };
    await submit(form);
    expect(JSON.parse(String(h.sent[0].snapshot))).toEqual(items.map(({ slug }) => ({ slug })));
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("50");
    expect(useCart.getState().items).toEqual(items);
    expect(control(form, "phone").value).toBe("+70000000000");
  });

  it("все предметы «по запросу» — ни «₽», ни «Ориентировочно»", () => {
    useCart.setState({ items: [item, { ...item, slug: "lev", title: "Лев" }] });
    act(() => root.render(createElement(CartView)));
    expect(host.textContent).toContain("Ваза");
    expect(host.textContent).not.toContain("₽");
    expect(host.textContent).not.toMatch(/ориентировочно/i);
  });

  it("предмет с ценой — сумма только по нему, с пометкой, что остальное по запросу", () => {
    useCart.setState({ items: [item, { ...item, slug: "lev", title: "Лев", price: 72000, price_on_request: false }] });
    act(() => root.render(createElement(CartView)));
    expect(host.textContent).toMatch(/Ориентировочно/);
    expect(host.textContent).toMatch(/72\s000\s₽/);
    expect(host.textContent).toContain("без предметов с ценой по запросу");
  });
});
