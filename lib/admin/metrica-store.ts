import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { closeSync, constants, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { z } from "zod";

const credentials = z.object({
  token: z.string().regex(/^[a-zA-Z0-9._~+/-]+=*$/).min(20).max(2048),
  expiresAt: z.int().positive(),
});
type Credentials = z.infer<typeof credentials>;
const name = "offline-v1.enc";
const label = "reliqua.ru:metrica-offline:v1:";

export function canConnectMetrica(): boolean {
  return process.env.RELIQUA_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL === "https://reliqua.ru" &&
    /^[1-9]\d*$/.test(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "") &&
    /^[0-9a-f]{64}$/.test(process.env.RELIQUA_INTAKE_KEY ?? "") && !process.env.METRICA_OFFLINE_TOKEN?.trim();
}

// Не используем каталог конкретного выпуска: он сменится при следующей публикации.
function privateDirs(create: boolean): string[] {
  const uid = process.getuid?.();
  if (!canConnectMetrica() || uid === undefined || uid === 0) return [];
  const found: string[] = [];
  for (const root of new Set([userInfo().homedir, homedir(), "/srv/reliqua"])) {
    try {
      if (!isAbsolute(root) || root === "/" || root !== resolve(root) || realpathSync(root) !== root ||
          root === process.cwd() || root.startsWith(process.cwd() + "/") ||
          /^\/(?:tmp|var\/tmp|run|root|srv\/reliqua\/rel-[^/]+)(?:\/|$)/.test(root)) continue;
      const parent = lstatSync(root);
      if (!parent.isDirectory() || ![0, uid].includes(parent.uid) || (parent.mode & 0o022)) continue;
      const dir = join(root, ".reliqua-metrica");
      if (create) {
        try {
          mkdirSync(dir, { mode: 0o700 });
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== "EEXIST") continue;
        }
      }
      const st = lstatSync(dir);
      if (!st.isDirectory() || st.uid !== uid || (st.mode & 0o777) !== 0o700) continue;
      found.push(dir);
      if (create) break;
    } catch { /* Нет доступного постоянного каталога. */ }
  }
  return found;
}

function readPrivate(file: string): Buffer {
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || st.nlink !== 1 || st.size > 4096 || st.uid !== process.getuid?.() ||
        (st.mode & 0o777) !== 0o600) throw new Error("Недоступное хранилище");
    return readFileSync(fd);
  } finally { closeSync(fd); }
}

function targetDir(): string {
  const dir = privateDirs(false)[0] ?? privateDirs(true)[0];
  if (!dir) throw new Error("Нет закрытого каталога");
  return dir;
}

function writePrivate(data: Buffer, commit: boolean) {
  const dir = targetDir();
  const temp = join(dir, "." + randomBytes(16).toString("hex"));
  const fd = openSync(temp, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, data);
      fsyncSync(fd);
    } finally { closeSync(fd); }
    if (!readPrivate(temp).equals(data)) throw new Error("Ошибка проверки записи");
    if (commit) renameSync(temp, join(dir, name));
  } finally {
    try { unlinkSync(temp); } catch { /* Атомарно переименован. */ }
  }
}

export function canStoreMetricaToken() {
  try {
    if (!canConnectMetrica()) return false;
    writePrivate(randomBytes(16), false);
    return true;
  } catch { return false; }
}

// Отдельный ключ шифрования на запись и счётчик. Исходный секрет сервера остаётся вне файла.
function derive(salt: Buffer) {
  const key = Buffer.from(process.env.RELIQUA_INTAKE_KEY ?? "", "hex");
  if (key.length !== 32) throw new Error("Не настроена защита хранилища");
  return Buffer.from(hkdfSync("sha256", key, salt, label + process.env.NEXT_PUBLIC_YANDEX_METRICA_ID, 32));
}

function decrypt(data: Buffer): Credentials {
  if (data.length < 45) throw new Error("Неверная запись");
  const cipher = createDecipheriv("aes-256-gcm", derive(data.subarray(0, 16)), data.subarray(16, 28));
  cipher.setAuthTag(data.subarray(28, 44));
  const decoded = Buffer.concat([cipher.update(data.subarray(44)), cipher.final()]);
  return credentials.parse(JSON.parse(decoded.toString("utf8")));
}

export function storeMetricaToken(value: Credentials): boolean {
  if (!canConnectMetrica() || !credentials.safeParse(value).success || value.expiresAt <= Date.now()) return false;
  try {
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", derive(salt), iv);
    const body = Buffer.concat([cipher.update(JSON.stringify(credentials.parse(value))), cipher.final()]);
    const sealed = Buffer.concat([salt, iv, cipher.getAuthTag(), body]);
    if (decrypt(sealed).token !== value.token) return false;
    writePrivate(sealed, true);
    return metricaToken() === value.token;
  } catch { return false; }
}

export function metricaToken(): string | undefined {
  const configured = process.env.METRICA_OFFLINE_TOKEN?.trim();
  if (configured) return configured;
  if (!canConnectMetrica()) return;
  try {
    const dir = privateDirs(false)[0];
    if (!dir) return;
    const value = decrypt(readPrivate(join(dir, name)));
    if (value.expiresAt > Date.now()) return value.token;
  } catch { /* Не печатаем ни путь, ни содержимое файла. */ }
}
