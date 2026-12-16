import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

/** Порядок, в котором next start берёт .env-файлы. Пустое значение тоже переопределяет следующее. */
const ENV_FILES = [".env.production.local", ".env.local", ".env.production", ".env"];
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "0.0.0.0", "[::1]"]);
const REMOTE_SUPABASE = /https?:\/\/[a-z0-9-]+\.supabase\.co\b/i;

export function resolveNextEnv(
  key: string,
  cwd: string = process.cwd(),
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  if (env[key] !== undefined) return env[key];
  for (const file of ENV_FILES) {
    const p = path.join(cwd, file);
    if (!existsSync(p)) continue;
    const value = parseEnv(readFileSync(p, "utf8"))[key];
    if (value !== undefined) return value;
  }
  return undefined;
}

export function isLocalSupabaseUrl(url: string): boolean {
  // Next раскрывает ссылки на другие переменные. Для E2E нужен явный адрес.
  if (url.includes("$")) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === "http:" || protocol === "https:") && LOCAL_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

/** Проверяем адреса и в окружении next start, и в публичных переменных готовой сборки. */
export function assertSafeE2eTarget(cwd = process.cwd(), env: NodeJS.ProcessEnv = process.env): void {
  for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_STORAGE_URL"]) {
    const url = resolveNextEnv(key, cwd, env);
    if (url && !isLocalSupabaseUrl(url)) {
      throw new Error(`E2E остановлены. ${key} должен быть пустым или указывать на локальный Supabase.`);
    }
  }

  // Домен галереи встречается и в обычных ссылках. Адреса API и Storage фиксирует next.config.ts.
  const nextDir = path.join(cwd, ".next");
  let markers: Record<string, unknown> | undefined;
  try {
    const file = path.join(nextDir, "required-server-files.json");
    markers = JSON.parse(readFileSync(file, "utf8")).config?.env;
  } catch {
    throw new Error("E2E остановлены. Не удалось прочитать манифест сборки. Повторите corepack pnpm build локально.");
  }
  for (const key of ["RELIQUA_BUILD_API", "RELIQUA_BUILD_STORAGE"]) {
    const url = markers?.[key];
    if (typeof url !== "string") {
      throw new Error(`E2E остановлены. В сборке нет отметки ${key}. Повторите corepack pnpm build локально.`);
    }
    if (url && !isLocalSupabaseUrl(url)) {
      throw new Error(`E2E остановлены. В сборке ${key} не указывает на локальный Supabase.`);
    }
  }

  // Дополнительно исключаем остатки старого облака в клиентском и серверном коде.
  for (const folder of ["server", "static"]) {
    const dir = path.join(nextDir, folder);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".js")) continue;
      if (REMOTE_SUPABASE.test(readFileSync(path.join(entry.parentPath, entry.name), "utf8"))) {
        throw new Error("E2E остановлены. В сборке найден адрес Supabase Cloud. Пересоберите локально.");
      }
    }
  }
}
