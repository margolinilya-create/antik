import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { beginMetricaConnection, finishMetricaConnection } from "@/app/(admin)/admin/inquiries/metrica-connect";

const mock = vi.hoisted(() => ({
  owner: vi.fn(), cookies: vi.fn(), refresh: vi.fn(), available: vi.fn(), store: vi.fn(),
  create: vi.fn(), exchange: vi.fn(), probe: vi.fn(), fetch: vi.fn(),
}));
vi.mock("@/lib/supabase/auth", () => ({ ensureOwner: mock.owner }));
vi.mock("next/headers", () => ({ cookies: mock.cookies }));
vi.mock("next/cache", () => ({ revalidatePath: mock.refresh }));
vi.mock("@/lib/admin/metrica-store", () => ({ canStoreMetricaToken: mock.available, storeMetricaToken: mock.store }));
vi.mock("@/lib/admin/metrica-pkce", () => ({ createMetricaAuthorization: mock.create, exchangeMetricaCode: mock.exchange }));
vi.mock("@/lib/admin/metrica-upload", () => ({ probeMetricaHistory: mock.probe }));

const clientId = "ab12".repeat(8);
const code = "once_Abc-123";
const verifier = "mock-verifier";
const url = "https://example.test/authorize";
const now = Date.parse("2026-12-27T09:00:00Z");
const credentials = { token: "mock-private-token", expiresAt: now + 3600000 };
const cookie = "__Host-reliqua-metrica";
const browser = new Map<string, string>();
const jar = {
  set: vi.fn((name: string, value: string) => browser.set(name, value)),
  get: (name: string) => browser.has(name) ? { value: browser.get(name) } : undefined,
  delete: (name: string) => browser.delete(name),
};
const begin = () => beginMetricaConnection(clientId);
const finish = () => finishMetricaConnection(code);

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  vi.stubGlobal("fetch", mock.fetch);
  browser.clear();
  mock.owner.mockResolvedValue({ id: "owner-a" });
  mock.cookies.mockResolvedValue(jar);
  mock.available.mockResolvedValue(true);
  mock.create.mockReturnValue({ url, verifier });
  mock.exchange.mockResolvedValue(credentials);
  mock.probe.mockResolvedValue({ ok: true });
  mock.store.mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  expect(mock.fetch).not.toHaveBeenCalled();
});

it("выдаёт только ссылку и защищённую cookie, сохраняет токен после успешной проверки GET", async () => {
  expect(await begin()).toEqual({ url });
  expect(mock.create).toHaveBeenCalledWith(clientId);
  expect(jar.set).toHaveBeenCalledWith(cookie, expect.stringMatching(/^[a-f0-9]{64}$/), {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 600,
  });
  expect(mock.exchange).not.toHaveBeenCalled();
  expect(await finish()).toEqual({ ok: true });
  expect(browser.has(cookie)).toBe(false);
  expect(mock.exchange).toHaveBeenCalledWith(clientId, verifier, code);
  expect(mock.probe).toHaveBeenCalledWith(credentials.token);
  expect(mock.probe).toHaveBeenCalledBefore(mock.store);
  expect(mock.store).toHaveBeenCalledWith(credentials);
  expect(mock.refresh).toHaveBeenCalledWith("/admin/inquiries");
});

it("отказывает без прав владельца на обоих этапах, не раскрывает детали отказа", async () => {
  mock.owner.mockRejectedValue(new Error(credentials.token));
  for (const result of [await begin(), await finish()]) {
    expect(result).toEqual({ error: expect.stringContaining("владелец") });
    expect(result.error).not.toContain(credentials.token);
  }
  expect(mock.available).not.toHaveBeenCalled();
  expect(mock.cookies).not.toHaveBeenCalled();
  expect(mock.exchange).not.toHaveBeenCalled();
});

it("отсекает неверный ClientID и недоступное хранилище до начала авторизации", async () => {
  for (const id of [clientId.slice(1), clientId + "a", "z".repeat(32)]) {
    expect((await beginMetricaConnection(id)).error).toContain("ClientID");
  }
  expect(mock.available).not.toHaveBeenCalled();
  mock.available.mockResolvedValue(false);
  expect(await begin()).toEqual({ error: "Серверу недоступно защищённое хранилище для токена. Авторизация не начата." });
  mock.available.mockRejectedValueOnce(new Error(credentials.token));
  const failure = await begin();
  expect(failure.error).toBeTruthy();
  expect(failure.error).not.toContain(credentials.token);
  expect(mock.create).not.toHaveBeenCalled();
  expect(mock.cookies).not.toHaveBeenCalled();
  expect(mock.store).not.toHaveBeenCalled();
});

it("другой владелец, другая cookie и браузер без cookie не расходуют исходный запрос", async () => {
  await begin();
  const challenge = browser.get(cookie)!;
  mock.owner.mockResolvedValueOnce({ id: "owner-b" });
  expect((await finish()).error).toBeTruthy();
  browser.clear();
  expect((await finish()).error).toBeTruthy();
  browser.set(cookie, "wrong-browser");
  expect((await finish()).error).toBeTruthy();
  expect(mock.exchange).not.toHaveBeenCalled();
  browser.set(cookie, challenge);
  expect(await finish()).toEqual({ ok: true });
});

it("начиная с 600-й секунды запрос истёк, обмен не происходит", async () => {
  await begin();
  vi.setSystemTime(now + 600_000);
  expect((await finish()).error).toBeTruthy();
  expect(browser.has(cookie)).toBe(false);
  expect(mock.exchange).not.toHaveBeenCalled();
});

it("недопустимый код завершает попытку без обмена", async () => {
  for (const invalid of ["12345", "a".repeat(129), "abc def"]) {
    await begin();
    expect((await finishMetricaConnection(invalid)).error).toBeTruthy();
    expect(browser.has(cookie)).toBe(false);
  }
  expect(mock.exchange).not.toHaveBeenCalled();
});

it("одновременные нажатия и повтор с той же cookie дают только один обмен", async () => {
  await begin();
  const challenge = browser.get(cookie)!;
  const results = await Promise.all([finish(), finish()]);
  expect(results.filter(result => result.ok)).toHaveLength(1);
  browser.set(cookie, challenge);
  expect((await finish()).error).toBeTruthy();
  expect(mock.exchange).toHaveBeenCalledTimes(1);
  expect(mock.store).toHaveBeenCalledTimes(1);
});

it("после неуспешного GET токен не сохраняет, код повторно использовать нельзя", async () => {
  await begin();
  const challenge = browser.get(cookie)!;
  mock.probe.mockResolvedValue({ ok: false, message: "Нет доступа." });
  expect(await finish()).toEqual({ error: "Нет доступа. Новый токен не сохранён." });
  browser.set(cookie, challenge);
  expect((await finish()).error).toBeTruthy();
  expect(mock.exchange).toHaveBeenCalledTimes(1);
  expect(mock.store).not.toHaveBeenCalled();
  expect(mock.refresh).not.toHaveBeenCalled();
});

it("при отказе обмена или записи не сообщает об успехе", async () => {
  await begin();
  mock.exchange.mockResolvedValueOnce(null);
  expect((await finish()).error).toBeTruthy();
  expect(mock.probe).not.toHaveBeenCalled();
  expect(mock.store).not.toHaveBeenCalled();
  await begin();
  mock.store.mockResolvedValue(false);
  expect(await finish()).toEqual({ error: expect.stringMatching(/сохранить/) });
  expect(mock.refresh).not.toHaveBeenCalled();
});

it("исключения обмена, GET и записи не раскрывают код, verifier или токен", async () => {
  for (const step of [mock.exchange, mock.probe, mock.store]) {
    await begin();
    step.mockRejectedValueOnce(new Error([code, verifier, credentials.token].join(" ")));
    const result = await finish();
    expect(result).toEqual({ error: expect.any(String) });
    for (const value of [code, verifier, credentials.token]) expect(result.error).not.toContain(value);
    if (step !== mock.store) expect(mock.store).not.toHaveBeenCalled();
  }
  expect(mock.refresh).not.toHaveBeenCalled();
});
