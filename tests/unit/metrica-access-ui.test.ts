// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MetricaAccess } from "@/components/admin/MetricaAccess";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const mock = vi.hoisted(() => ({ begin: vi.fn(), finish: vi.fn(), check: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mock.refresh }) }));
vi.mock("@/app/(admin)/admin/inquiries/metrica-connect", () => ({
  beginMetricaConnection: mock.begin, finishMetricaConnection: mock.finish,
}));
vi.mock("@/app/(admin)/admin/inquiries/qualify", () => ({ checkQualificationAccess: mock.check }));

const clientId = "0123456789abcdef0123456789abcdef";
const url = "https://oauth.yandex.ru/authorize?response_type=code&scope=metrika%3Aoffline_data&client_id=" + clientId;
let host: HTMLDivElement;
let root: Root;
const input = () => host.querySelector("input")!;
const link = () => host.querySelector("a");
const button = () => host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
function render(auto: boolean, canConnect?: boolean) {
  act(() => root.render(createElement(MetricaAccess, { auto, canConnect })));
}
async function submit(value: string) {
  input().value = value;
  await act(async () => button().click());
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.begin.mockResolvedValue({ url });
  mock.finish.mockResolvedValue({ ok: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

it.each([true, false])("режим auto=%s сохраняет диагностику, без canConnect нет формы", async auto => {
  render(auto);
  expect(host.querySelector("form")).toBeNull();
  expect(host.textContent).toContain(auto ? "Передача через API после подтверждения" : "Передача через CSV вручную");
  render(auto, false);
  expect(input()).toBeNull();
  if (auto) {
    mock.check.mockResolvedValue("Доступ есть");
    await act(async () => host.querySelector("button")!.click());
    expect(host.textContent).toContain("Доступ есть");
  }
  expect(mock.begin).not.toHaveBeenCalled();
  expect(mock.finish).not.toHaveBeenCalled();
});

it.each([true, false])("явное подключение в режиме auto=%s и немедленная очистка кода", async auto => {
  render(auto, true);
  const details = host.querySelector("details.iq-connect")!;
  expect(details.hasAttribute("open")).toBe(false);
  expect(details.querySelector("summary")?.textContent).toBe(auto ? "Подключить Метрику заново" : "Подключить Метрику");
  act(() => details.querySelector("summary")!.click());
  expect(host.textContent).toContain("metrika:offline_data");
  expect(host.textContent).toContain("Публичный ClientID");
  expect(input().maxLength).toBe(32);
  expect(button().textContent).toBe("Начать подключение");
  expect(link()).toBeNull();
  expect(mock.begin).not.toHaveBeenCalled();
  await submit(clientId);
  expect(mock.begin).toHaveBeenCalledExactlyOnceWith(clientId);
  expect(link()?.href).toBe(url);
  expect(link()?.target).toBe("_blank");
  expect(link()?.rel).toContain("noreferrer");
  const code = input();
  expect(code.type).toBe("password");
  expect(code.hasAttribute("inputmode")).toBe(false);
  expect(code.autocomplete).toBe("off");
  expect(code.minLength).toBe(6);
  expect(code.maxLength).toBe(128);
  expect(code.value).toBe("");
  expect(button().textContent).toBe("Завершить подключение");
  const value = auto ? "Aa_0-9" : "Ab_-0123".repeat(16);
  code.value = value;
  await act(async () => {
    button().click();
    expect(code.value).toBe("");
    button().click();
  });
  expect(mock.finish).toHaveBeenCalledExactlyOnceWith(value);
  expect(mock.refresh).toHaveBeenCalledTimes(1);
  expect(host.innerHTML).not.toContain(value);
  expect(link()).toBeNull();
  expect(input()).toBeNull();
  expect(host.textContent).toContain("Метрика подключена");
});

it("отклоняет некорректный ClientID и не выводит посторонний URL", async () => {
  render(false, true);
  await submit("g".repeat(32));
  expect(mock.begin).not.toHaveBeenCalled();
  for (const invalid of [url.replace("oauth.yandex.ru", "example.org"), url + "&scope=other", url.replace(clientId, "f".repeat(32))]) {
    mock.begin.mockResolvedValueOnce({ url: invalid });
    await submit(clientId);
    expect(link()).toBeNull();
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    expect(button().textContent).toBe("Начать подключение");
  }
});

it("валидирует код без отправки и после ошибки сервера предлагает начать заново", async () => {
  render(false, true);
  await submit(clientId);
  for (const invalid of ["", "12ABc", "12abcd!", "1".repeat(129)]) {
    await submit(invalid);
    expect(input().value).toBe("");
  }
  expect(mock.finish).not.toHaveBeenCalled();
  mock.finish.mockResolvedValueOnce({ error: "Срок действия кода истёк." });
  await submit("00123456");
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("Срок действия кода истёк");
  expect(input().type).toBe("text");
  expect(input().value).toBe("");
  expect(link()).toBeNull();
  expect(mock.refresh).not.toHaveBeenCalled();
  await submit(clientId);
  expect(input().type).toBe("password");
});
