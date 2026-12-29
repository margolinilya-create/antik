import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { z } from "zod";
import { ensureOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const field = "reliqua_metrica_v1";
const credentials = z.object({
  token: z.string().regex(/^[a-zA-Z0-9._~+/-]+=*$/).min(20).max(2048),
  expiresAt: z.int().positive(),
});
type Credentials = z.infer<typeof credentials>;

export function canConnectMetrica(): boolean {
  return process.env.RELIQUA_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL === "https://reliqua.ru" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === "https://reliqua.ru" &&
    /^[1-9]\d*$/.test(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "") &&
    /^[0-9a-f]{64}$/.test(process.env.RELIQUA_INTAKE_KEY ?? "") && !process.env.METRICA_OFFLINE_TOKEN?.trim();
}

// Метаданные профиля может менять сам пользователь. Не доверяем им при проверке
// роли, не берём их из cookie. Единственное значение в Auth — шифротекст с тегом GCM.
async function ownerStore() {
  if (!canConnectMetrica()) return;
  const owner = await ensureOwner();
  if (!owner?.id || owner.role !== "owner") return;
  const { auth } = await createClient();
  const { data, error } = await auth.getUser();
  if (error || data?.user?.id !== owner.id) return;
  return { auth, id: owner.id, sealed: data.user.user_metadata?.[field] as unknown };
}

function derive(salt: Buffer, owner: string) {
  const key = Buffer.from(process.env.RELIQUA_INTAKE_KEY ?? "", "hex");
  if (key.length !== 32) throw new Error("Не настроена защита хранилища");
  const purpose = ["reliqua.ru", field, process.env.NEXT_PUBLIC_YANDEX_METRICA_ID, owner].join(":");
  return Buffer.from(hkdfSync("sha256", key, salt, purpose, 32));
}

function encrypt(value: Credentials, owner: string) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(salt, owner), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(credentials.parse(value))), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), body]).toString("base64url");
}

function decrypt(sealed: unknown, owner: string): Credentials {
  if (typeof sealed !== "string" || !/^[a-zA-Z0-9_-]{61,3072}$/.test(sealed)) throw new Error("Неверная запись");
  const data = Buffer.from(sealed, "base64url");
  if (data.toString("base64url") !== sealed) throw new Error("Неверная запись");
  const cipher = createDecipheriv("aes-256-gcm", derive(data.subarray(0, 16), owner), data.subarray(16, 28));
  cipher.setAuthTag(data.subarray(28, 44));
  const decoded = Buffer.concat([cipher.update(data.subarray(44)), cipher.final()]);
  return credentials.parse(JSON.parse(decoded.toString("utf8")));
}

export async function canStoreMetricaToken(): Promise<boolean> {
  try {
    const store = await ownerStore();
    if (!store) return false;
    const trial = { token: randomBytes(24).toString("hex"), expiresAt: Date.now() + 1000 };
    return decrypt(encrypt(trial, store.id), store.id).token === trial.token;
  } catch { return false; }
}

export async function storeMetricaToken(value: Credentials): Promise<boolean> {
  if (!credentials.safeParse(value).success || value.expiresAt <= Date.now()) return false;
  try {
    const store = await ownerStore();
    if (!store) return false;
    const sealed = encrypt(value, store.id);
    if (decrypt(sealed, store.id).token !== value.token) return false;
    // Обновление одного поля своего профиля через локальный Auth. Ни ключа
    // service_role, ни прав на изменение настроек сервера здесь нет.
    const { error } = await store.auth.updateUser({ data: { [field]: sealed } });
    if (error) return false;
    const saved = await ownerStore();
    return saved?.id === store.id && saved.sealed === sealed &&
      decrypt(saved.sealed, saved.id).token === value.token && value.expiresAt > Date.now();
  } catch { return false; }
}

export async function metricaToken(): Promise<string | undefined> {
  const configured = process.env.METRICA_OFFLINE_TOKEN?.trim();
  if (configured) return configured;
  try {
    const store = await ownerStore();
    if (!store?.sealed) return;
    const value = decrypt(store.sealed, store.id);
    if (value.expiresAt > Date.now()) return value.token;
  } catch { /* Не печатаем ни данные владельца, ни ответ Auth. */ }
}
