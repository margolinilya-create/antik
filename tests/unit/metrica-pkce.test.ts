import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMetricaAuthorization, exchangeMetricaCode } from "@/lib/admin/metrica-pkce";

const request = vi.fn<typeof fetch>();
const clientId = "0123456789abcdef".repeat(2);
const verifier = "v".repeat(43);
const code = "unit7test9codeab";
const scope = "metrika:offline_data";
const response = {
  access_token: "unit_test_access_token_0123456789", token_type: "bearer",
  expires_in: 3600, refresh_token: "discard-this-value",
};

beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Авторизация Метрики через PKCE", () => {
  it("каждый раз создаёт новые state и verifier, в ссылку включает только challenge", () => {
    const first = createMetricaAuthorization(clientId);
    const second = createMetricaAuthorization(clientId);
    const url = new URL(first.url);
    const state = url.searchParams.get("state");
    expect(first.verifier).toMatch(/^[a-zA-Z0-9_-]{43}$/);
    expect(state).toMatch(/^[a-zA-Z0-9_-]{43}$/);
    expect(state).not.toEqual(new URL(second.url).searchParams.get("state"));
    expect(first.verifier).not.toBe(second.verifier);
    expect(first.url).not.toContain(first.verifier);
    expect(url.origin + url.pathname).toBe("https://oauth.yandex.ru/authorize");
    expect(url.hash).toBe("");
    expect(url.searchParams.size).toBe(8);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: clientId, response_type: "code", scope, force_confirm: "yes", state,
      redirect_uri: "https://oauth.yandex.ru/verification_code",
      code_challenge_method: "S256",
      code_challenge: createHash("sha256").update(first.verifier).digest("base64url"),
    });
    expect(request).not.toHaveBeenCalled();
  });

  it("отвергает неверный client_id до создания ссылки и до любого запроса", async () => {
    for (const id of ["", clientId.slice(1), clientId + "f", "g".repeat(32), clientId + "&scope=other"]) {
      expect(() => createMetricaAuthorization(id)).toThrow();
      expect(await exchangeMetricaCode(id, verifier, code)).toBeNull();
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("проверяет verifier и код подтверждения до отправки", async () => {
    for (const invalid of ["", verifier.slice(1), "v".repeat(129), verifier + "=", verifier + "\n"]) {
      expect(await exchangeMetricaCode(clientId, invalid, code)).toBeNull();
    }
    for (const invalid of ["", "a", "❌".repeat(10), "a".repeat(129), code + "\r", code + "&x", " " + code]) {
      expect(await exchangeMetricaCode(clientId, verifier, invalid)).toBeNull();
    }
    expect(request).not.toHaveBeenCalled();
  });

  it.each([response, { ...response, scope }])("возвращает только токен и срок в миллисекундах", async (payload) => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const now = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now);
    request.mockResolvedValueOnce(Response.json(payload));
    const auth = createMetricaAuthorization(clientId);
    expect(await exchangeMetricaCode(clientId, auth.verifier, code)).toEqual({
      token: response.access_token, expiresAt: now + 3_600_000,
    });
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(request).toHaveBeenCalledTimes(1);
    const [[url, options]] = request.mock.calls;
    expect(url).toBe("https://oauth.yandex.ru/token");
    expect(options).toMatchObject({
      method: "POST", cache: "no-store", redirect: "error", signal: expect.any(AbortSignal),
    });
    expect(Object.fromEntries(new Headers(options?.headers))).toEqual({
      "content-type": "application/x-www-form-urlencoded",
    });
    const form = new URLSearchParams(String(options?.body));
    expect(form.size).toBe(4);
    expect(Object.fromEntries(form)).toEqual({
      client_id: clientId, grant_type: "authorization_code", code, code_verifier: auth.verifier,
    });
  });

  it.each([
    { scope: null }, { scope: "" }, { scope: [scope] }, { scope: "metrika:write" },
    { scope: scope + " metrika:read" }, { scope: scope + " " }, { error: "invalid_grant" },
    { token_type: "basic" }, { token_type: null }, { access_token: null }, { access_token: "x" },
    { access_token: "value with spaces 123456789" }, { access_token: response.access_token + "\n" },
    { expires_in: "3600" }, { expires_in: -1 }, { expires_in: 0 }, { expires_in: 1.5 },
    { expires_in: Number.MAX_SAFE_INTEGER },
  ])("не принимает некорректный ответ %o", async (override) => {
    request.mockResolvedValueOnce(Response.json({ ...response, ...override }));
    expect(await exchangeMetricaCode(clientId, verifier, code)).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("не раскрывает ответы или ошибки и не повторяет обмен", async () => {
    for (const body of [
      Response.json(response, { status: 400 }), Response.json(response, { status: 302 }),
      Response.json({}), new Response("html"),
    ]) {
      request.mockClear().mockResolvedValueOnce(body);
      expect(await exchangeMetricaCode(clientId, verifier, code)).toBeNull();
      expect(request).toHaveBeenCalledTimes(1);
    }
    request.mockClear().mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
    expect(await exchangeMetricaCode(clientId, verifier, code)).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
