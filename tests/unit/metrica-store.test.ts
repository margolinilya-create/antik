import fs from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canConnectMetrica, canStoreMetricaToken, metricaToken, storeMetricaToken } from "@/lib/admin/metrica-store";

const box = vi.hoisted(() => ({
  home: "/home/reliqua-tests", root: "", uid: 12001, fileUid: 12001, dirUid: 12001, failRename: false,
}));

vi.mock("node:os", async (importOriginal) => ({
  ...await importOriginal<typeof import("node:os")>(),
  homedir: () => box.home,
  userInfo: () => ({ homedir: box.home }),
}));

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  // Все пути приложения, включая запасной каталог, проверяем до обращения к диску.
  function local(path: string) {
    const sub = relative(box.home, path);
    if (!box.root || sub.startsWith("..") || !path.startsWith("/")) throw new Error("Вне тестового каталога");
    return join(box.root, sub);
  }
  return {
    ...actual,
    realpathSync: (path: string) => {
      local(path);
      return path;
    },
    lstatSync: (path: string) => Object.assign(actual.lstatSync(local(path)), {
      uid: path === box.home ? box.uid : box.dirUid,
    }),
    fstatSync: (fd: number) => Object.assign(actual.fstatSync(fd), { uid: box.fileUid }),
    mkdirSync: (path: string, options: { mode: number }) => actual.mkdirSync(local(path), options),
    openSync: (path: string, flags: string | number, mode?: number) => actual.openSync(local(path), flags, mode),
    renameSync: (from: string, to: string) => {
      if (box.failRename) throw new Error("Ошибка переименования");
      actual.renameSync(local(from), local(to));
    },
    unlinkSync: (path: string) => actual.unlinkSync(local(path)),
  };
});

const now = 1_800_000_000_000;
const value = { token: "fake_token_for_storage_tests_only", expiresAt: now + 60_000 };
const dir = () => join(box.root, ".reliqua-metrica");
const file = () => join(dir(), "offline-v1.enc");

beforeEach(() => {
  box.root = fs.mkdtempSync(join(tmpdir(), "reliqua-metrica-"));
  fs.chmodSync(box.root, 0o700);
  box.fileUid = box.dirUid = box.uid;
  box.failRename = false;
  vi.spyOn(process, "getuid").mockReturnValue(box.uid);
  vi.spyOn(Date, "now").mockReturnValue(now);
  vi.stubEnv("RELIQUA_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://reliqua.ru");
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123456");
  vi.stubEnv("RELIQUA_INTAKE_KEY", "ab".repeat(32));
  vi.stubEnv("METRICA_OFFLINE_TOKEN", undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  fs.rmSync(box.root, { recursive: true, force: true });
  box.root = "";
});

describe("Серверное хранилище Метрики", () => {
  it("проверяет запись без остаточных файлов и меняет шифротекст при каждой записи", () => {
    expect(canConnectMetrica()).toBe(true);
    expect(metricaToken()).toBeUndefined();
    expect(canStoreMetricaToken()).toBe(true);
    expect(fs.readdirSync(dir())).toEqual([]);
    expect(fs.statSync(dir()).mode & 0o777).toBe(0o700);
    expect(storeMetricaToken(value)).toBe(true);
    expect(fs.statSync(file()).mode & 0o777).toBe(0o600);
    const first = fs.readFileSync(file());
    expect(first.includes(value.token)).toBe(false);
    expect(first.includes(String(value.expiresAt))).toBe(false);
    expect(storeMetricaToken(value)).toBe(true);
    expect(fs.readFileSync(file()).equals(first)).toBe(false);
    expect(canStoreMetricaToken()).toBe(true);
    expect(fs.readdirSync(dir())).toEqual(["offline-v1.enc"]);
    expect(metricaToken()).toBe(value.token);
  });

  it("не принимает повреждение записи, подмену ключа или счётчика", () => {
    expect(storeMetricaToken(value)).toBe(true);
    const original = fs.readFileSync(file());
    for (const index of [0, 16, 28, original.length - 1]) {
      const damaged = Buffer.from(original);
      damaged[index] ^= 1;
      fs.writeFileSync(file(), damaged);
      expect(metricaToken()).toBeUndefined();
    }
    for (const invalid of [Buffer.alloc(10), Buffer.alloc(4097), Buffer.from(JSON.stringify(value))]) {
      fs.writeFileSync(file(), invalid);
      expect(metricaToken()).toBeUndefined();
    }
    fs.writeFileSync(file(), original);
    vi.stubEnv("RELIQUA_INTAKE_KEY", "cd".repeat(32));
    expect(metricaToken()).toBeUndefined();
    vi.stubEnv("RELIQUA_INTAKE_KEY", "ab".repeat(32));
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "123457");
    expect(metricaToken()).toBeUndefined();
  });

  it("отклоняет неверные данные и не выдаёт токен с момента истечения срока", () => {
    for (const invalid of [
      { token: "short" }, { token: value.token + "\n" }, { token: "x".repeat(2049) },
      { expiresAt: now }, { expiresAt: now - 1 }, { expiresAt: now + 0.1 },
    ]) expect(storeMetricaToken({ ...value, ...invalid })).toBe(false);
    expect(fs.readdirSync(box.root)).toEqual([]);
    expect(storeMetricaToken(value)).toBe(true);
    vi.mocked(Date.now).mockReturnValue(value.expiresAt - 1);
    expect(metricaToken()).toBe(value.token);
    vi.mocked(Date.now).mockReturnValue(value.expiresAt);
    expect(metricaToken()).toBeUndefined();
  });

  it.each([
    ["RELIQUA_ENV", "preview"], ["NEXT_PUBLIC_SITE_URL", "https://example.test"],
    ["NEXT_PUBLIC_YANDEX_METRICA_ID", "0"], ["RELIQUA_INTAKE_KEY", "ab".repeat(31)],
  ])("не создаёт хранилище при неверном %s", (key, setting) => {
    vi.stubEnv(key, setting);
    expect(canConnectMetrica()).toBe(false);
    expect(canStoreMetricaToken()).toBe(false);
    expect(storeMetricaToken(value)).toBe(false);
    expect(metricaToken()).toBeUndefined();
    expect(fs.readdirSync(box.root)).toEqual([]);
  });

  it("сохраняет приоритет настроенного вручную токена", () => {
    expect(storeMetricaToken(value)).toBe(true);
    vi.stubEnv("METRICA_OFFLINE_TOKEN", " manual-test-token ");
    expect(canConnectMetrica()).toBe(false);
    expect(storeMetricaToken(value)).toBe(false);
    expect(metricaToken()).toBe("manual-test-token");
  });

  it("отказывает root, при небезопасных правах каталогов и чужом владельце", () => {
    expect(storeMetricaToken(value)).toBe(true);
    function denied() {
      expect(canStoreMetricaToken()).toBe(false);
      expect(storeMetricaToken(value)).toBe(false);
      expect(metricaToken()).toBeUndefined();
    }
    vi.mocked(process.getuid!).mockReturnValue(0);
    denied();
    vi.mocked(process.getuid!).mockReturnValue(box.uid);
    fs.chmodSync(box.root, 0o770);
    denied();
    fs.chmodSync(box.root, 0o700);
    fs.chmodSync(dir(), 0o750);
    denied();
    fs.chmodSync(dir(), 0o700);
    box.dirUid = box.uid + 1;
    denied();
    box.dirUid = box.uid;
    box.fileUid = box.uid + 1;
    denied();
  });

  it("не читает файл с лишними правами, дополнительной жёсткой ссылкой или через симлинк", () => {
    expect(storeMetricaToken(value)).toBe(true);
    fs.chmodSync(file(), 0o640);
    expect(metricaToken()).toBeUndefined();
    fs.chmodSync(file(), 0o600);
    const linked = join(box.root, "linked");
    fs.linkSync(file(), linked);
    expect(metricaToken()).toBeUndefined();
    fs.unlinkSync(file());
    fs.symlinkSync(linked, file());
    expect(metricaToken()).toBeUndefined();
  });

  it("после сбоя замены удаляет временный файл и сохраняет старый токен", () => {
    expect(storeMetricaToken(value)).toBe(true);
    box.failRename = true;
    expect(storeMetricaToken({ ...value, token: value.token + "_new" })).toBe(false);
    expect(fs.readdirSync(dir())).toEqual(["offline-v1.enc"]);
    expect(metricaToken()).toBe(value.token);
  });
});
