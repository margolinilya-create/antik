// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
const signInWithPassword = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams("next=/admin/items"),
}));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: {} }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signInWithPassword } }) }));

import { LoginForm } from "@/app/(auth)/login/LoginForm";

let root: Root;
let host: HTMLDivElement;

async function submit() {
  act(() => root.render(createElement(LoginForm)));
  host.querySelector<HTMLInputElement>('input[name="email"]')!.value = "owner@reliqua.test";
  host.querySelector<HTMLInputElement>('input[name="password"]')!.value = "secret";
  await act(async () => {
    host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}
const alertText = () => host.querySelector('[role="alert"]')?.textContent ?? null;
const buttonText = () => host.querySelector('button[type="submit"]')?.textContent;

/** Формы ошибок @supabase/auth-js 2.108: AuthApiError(status, code), AuthRetryableFetchError(status 0 / 5xx). */
const apiError = (status: number, code?: string) => ({ __isAuthError: true, name: "AuthApiError", status, code, message: "x" });

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  router.push.mockReset();
  router.refresh.mockReset();
  signInWithPassword.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

it("показ пароля не отправляет форму, а при отправке пароль снова скрыт", async () => {
  act(() => root.render(createElement(LoginForm)));
  const password = host.querySelector<HTMLInputElement>("#login-password")!;
  const toggle = host.querySelector<HTMLButtonElement>('[aria-controls="login-password"]')!;
  expect(password.type).toBe("password");
  expect(password.autocomplete).toBe("current-password");
  expect(toggle.getAttribute("aria-label")).toBe("Показать пароль");
  password.value = "secret";
  act(() => toggle.click());
  expect(password.type).toBe("text");
  expect(password.value).toBe("secret");
  expect(toggle.getAttribute("aria-label")).toBe("Скрыть пароль");
  expect(signInWithPassword).not.toHaveBeenCalled();

  signInWithPassword.mockResolvedValue({ error: apiError(400, "invalid_credentials") });
  await submit();
  expect(password.type).toBe("password");
  expect(signInWithPassword).toHaveBeenCalledWith({ email: "owner@reliqua.test", password: "secret" });
});

describe("LoginForm — настоящая причина отказа", () => {
  it("неверные email или пароль (400 invalid_credentials)", async () => {
    signInWithPassword.mockResolvedValue({ data: {}, error: apiError(400, "invalid_credentials") });
    await submit();
    expect(alertText()).toBe("Неверный email или пароль.");
    expect(buttonText()).toBe("Войти");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("слишком много попыток (429)", async () => {
    signInWithPassword.mockResolvedValue({ data: {}, error: apiError(429, "over_request_rate_limit") });
    await submit();
    expect(alertText()).toBe("Слишком много попыток входа. Подождите минуту и попробуйте снова.");
    expect(buttonText()).toBe("Войти");
  });

  it.each([
    ["сеть (status 0)", { __isAuthError: true, name: "AuthRetryableFetchError", status: 0, message: "fetch failed" }],
    ["Auth недоступен (503)", { __isAuthError: true, name: "AuthRetryableFetchError", status: 503, message: "x" }],
    ["500 с кодом", apiError(500, "unexpected_failure")],
  ])("%s — «сервер недоступен», не «неверный пароль»", async (_n, error) => {
    signInWithPassword.mockResolvedValue({ data: {}, error });
    await submit();
    expect(alertText()).toBe("Не удалось войти: сервер недоступен. Попробуйте ещё раз чуть позже.");
    expect(buttonText()).toBe("Войти");
  });

  it("вызов бросил исключение — «сервер недоступен», кнопка снова активна", async () => {
    signInWithPassword.mockRejectedValue(new TypeError("Failed to fetch"));
    await submit();
    expect(alertText()).toBe("Не удалось войти: сервер недоступен. Попробуйте ещё раз чуть позже.");
    expect(buttonText()).toBe("Войти");
    expect(host.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it("успех — переход по next, без сообщения", async () => {
    signInWithPassword.mockResolvedValue({ data: { session: {} }, error: null });
    await submit();
    expect(alertText()).toBeNull();
    expect(router.push).toHaveBeenCalledWith("/admin/items");
  });
});
