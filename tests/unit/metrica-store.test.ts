import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canConnectMetrica, canStoreMetricaToken, metricaToken, storeMetricaToken } from "@/lib/admin/metrica-store";

const mock = vi.hoisted(() => ({
  owner: vi.fn(), client: vi.fn(), getUser: vi.fn(), updateUser: vi.fn(), fetch: vi.fn(),
}));
vi.mock("@/lib/supabase/auth", () => ({ ensureOwner: mock.owner }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mock.client }));

const now = 1_800_000_000_000;
const value = { token: "fake_token_for_storage_tests_only", expiresAt: now + 60_000 };
const ownerId = "a0000000-0000-4000-8000-000000000001";
const otherId = "a0000000-0000-4000-8000-000000000002";
const field = "reliqua_metrica_v1";
let metadata: Record<string, unknown>;

function user(id = ownerId) {
  return { id, user_metadata: { ...metadata } };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mock.fetch);
  vi.spyOn(Date, "now").mockReturnValue(now);
  vi.stubEnv("RELIQUA_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://reliqua.ru");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://reliqua.ru");
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123456");
  vi.stubEnv("RELIQUA_INTAKE_KEY", "ab".repeat(32));
  vi.stubEnv("METRICA_OFFLINE_TOKEN", undefined);
  metadata = { language: "ru" };
  mock.owner.mockResolvedValue({ id: ownerId, role: "owner" });
  mock.client.mockResolvedValue({ auth: { getUser: mock.getUser, updateUser: mock.updateUser } });
  mock.getUser.mockImplementation(async () => ({ data: { user: user() }, error: null }));
  mock.updateUser.mockImplementation(async ({ data }) => {
    metadata = { ...metadata, ...data };
    return { data: { user: user() }, error: null };
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  expect(mock.fetch).not.toHaveBeenCalled();
});

describe("Хранилище Метрики в Auth владельца", () => {
  it("обновляет только зашифрованное поле, перепроверяет чтением и меняет шифротекст при каждой записи", async () => {
    expect(canConnectMetrica()).toBe(true);
    expect(await metricaToken()).toBeUndefined();
    expect(await canStoreMetricaToken()).toBe(true);
    expect(mock.updateUser).not.toHaveBeenCalled();
    mock.getUser.mockClear();
    expect(await storeMetricaToken(value)).toBe(true);
    expect(mock.getUser).toHaveBeenCalledBefore(mock.updateUser);
    expect(mock.getUser.mock.invocationCallOrder.at(-1)).toBeGreaterThan(mock.updateUser.mock.invocationCallOrder[0]);
    const first = metadata[field];
    expect(first).toEqual(expect.any(String));
    expect(mock.updateUser).toHaveBeenCalledExactlyOnceWith({ data: { [field]: first } });
    expect(metadata.language).toBe("ru");
    expect(first).not.toContain(value.token);
    expect(first).not.toContain(String(value.expiresAt));
    expect(Buffer.from(String(first), "base64url").includes(value.token)).toBe(false);
    expect(await storeMetricaToken(value)).toBe(true);
    expect(metadata[field]).not.toEqual(first);
    expect(await metricaToken()).toBe(value.token);
  });

  it("не выдаёт токен при переносе записи в другой аккаунт, смене ключа или счётчика", async () => {
    expect(await storeMetricaToken(value)).toBe(true);
    mock.owner.mockResolvedValueOnce({ id: otherId, role: "owner" });
    mock.getUser.mockResolvedValueOnce({ data: { user: user(otherId) }, error: null });
    expect(await metricaToken()).toBeUndefined();
    vi.stubEnv("RELIQUA_INTAKE_KEY", "cd".repeat(32));
    expect(await metricaToken()).toBeUndefined();
    vi.stubEnv("RELIQUA_INTAKE_KEY", "ab".repeat(32));
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123457");
    expect(await metricaToken()).toBeUndefined();
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123456");
    expect(await metricaToken()).toBe(value.token);
  });

  it("отвергает повреждённый контейнер и открытые данные в метаданных", async () => {
    expect(await storeMetricaToken(value)).toBe(true);
    const original = String(metadata[field]);
    for (const index of [0, Math.floor(original.length / 2), original.length - 4]) {
      metadata[field] = original.slice(0, index) + (original[index] === "A" ? "B" : "A") + original.slice(index + 1);
      expect(await metricaToken()).toBeUndefined();
    }
    for (const invalid of ["", null, value, JSON.stringify(value), value.token, "a".repeat(10_000)]) {
      metadata[field] = invalid;
      expect(await metricaToken()).toBeUndefined();
    }
    expect(mock.updateUser).toHaveBeenCalledTimes(1);
  });

  it("отклоняет неверные данные и не выдаёт токен с момента истечения срока", async () => {
    for (const invalid of [
      { token: "short" }, { token: value.token + "\n" }, { token: "x".repeat(2049) },
      { expiresAt: now }, { expiresAt: now - 1 }, { expiresAt: now + 0.1 },
    ]) expect(await storeMetricaToken({ ...value, ...invalid })).toBe(false);
    expect(mock.updateUser).not.toHaveBeenCalled();
    expect(await storeMetricaToken(value)).toBe(true);
    vi.mocked(Date.now).mockReturnValue(value.expiresAt - 1);
    expect(await metricaToken()).toBe(value.token);
    vi.mocked(Date.now).mockReturnValue(value.expiresAt);
    expect(await metricaToken()).toBeUndefined();
  });

  it.each([
    ["RELIQUA_ENV", "preview"], ["NEXT_PUBLIC_SITE_URL", "https://example.test"],
    ["NEXT_PUBLIC_SUPABASE_URL", "https://reliqua.ru.example.test"],
    ["NEXT_PUBLIC_YANDEX_METRICA_ID", "0"], ["RELIQUA_INTAKE_KEY", "ab".repeat(31)],
  ])("не обращается к Auth при неверном %s", async (key, setting) => {
    vi.stubEnv(key, setting);
    expect(canConnectMetrica()).toBe(false);
    expect(await canStoreMetricaToken()).toBe(false);
    expect(await storeMetricaToken(value)).toBe(false);
    expect(await metricaToken()).toBeUndefined();
    expect(mock.client).not.toHaveBeenCalled();
    expect(mock.owner).not.toHaveBeenCalled();
  });

  it("использует настроенный вручную токен без доступа к Auth", async () => {
    expect(await storeMetricaToken(value)).toBe(true);
    vi.clearAllMocks();
    vi.stubEnv("METRICA_OFFLINE_TOKEN", " manual-test-token ");
    expect(canConnectMetrica()).toBe(false);
    expect(await canStoreMetricaToken()).toBe(false);
    expect(await storeMetricaToken(value)).toBe(false);
    expect(await metricaToken()).toBe("manual-test-token");
    expect(mock.client).not.toHaveBeenCalled();
    expect(mock.owner).not.toHaveBeenCalled();
  });

  it.each(["owner", "manager", "client", "getUser", "signed-out", "error", "mismatch"])(
    "не читает и не перезаписывает при отказе доступа или сбое %s", async (failure) => {
      expect(await storeMetricaToken(value)).toBe(true);
      mock.updateUser.mockClear();
      if (failure === "owner") mock.owner.mockRejectedValue(new Error("Нет прав"));
      if (failure === "manager") mock.owner.mockResolvedValue({ id: ownerId, role: "manager" });
      if (failure === "client") mock.client.mockRejectedValue(new Error("Недоступно"));
      if (failure === "getUser") mock.getUser.mockRejectedValue(new Error("Нет соединения"));
      if (failure === "signed-out") mock.getUser.mockResolvedValue({ data: { user: null }, error: null });
      if (failure === "error") mock.getUser.mockResolvedValue({ data: { user: user() }, error: new Error() });
      if (failure === "mismatch") mock.getUser.mockResolvedValue({ data: { user: user(otherId) }, error: null });
      expect(await canStoreMetricaToken()).toBe(false);
      expect(await metricaToken()).toBeUndefined();
      expect(await storeMetricaToken(value)).toBe(false);
      expect(mock.updateUser).not.toHaveBeenCalled();
    },
  );

  it("не подтверждает отказ Auth, сетевой сбой или запись, отсутствующую при повторном чтении", async () => {
    mock.updateUser.mockResolvedValueOnce({ data: { user: null }, error: new Error("Отказ") });
    expect(await storeMetricaToken(value)).toBe(false);
    mock.updateUser.mockRejectedValueOnce(new Error("Сбой"));
    expect(await storeMetricaToken(value)).toBe(false);
    mock.updateUser.mockImplementationOnce(async ({ data }) => ({
      data: { user: { ...user(), user_metadata: data } }, error: null,
    }));
    expect(await storeMetricaToken(value)).toBe(false);
    expect(mock.updateUser).toHaveBeenCalledTimes(3);
    expect(await metricaToken()).toBeUndefined();
  });
});
