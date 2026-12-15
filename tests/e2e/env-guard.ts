import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/** Порядок, в котором `next start` берёт .env-файлы: первый найденный побеждает. */
const ENV_FILES = [".env.production.local", ".env.local", ".env.production", ".env"];
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "0.0.0.0", "[::1]"]);
const REMOTE_SUPABASE = /https:\/\/[a-z0-9-]+\.supabase\.co/g;

export function resolveNextEnv(
  key: string,
  cwd: string = process.cwd(),
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  if (env[key]) return env[key];
  for (const file of ENV_FILES) {
    const p = path.join(cwd, file);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, "utf8").match(new RegExp(`^\\s*${key}\\s*=\\s*(.*)$`, "m"));
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return undefined;
}

export function isLocalSupabaseUrl(url: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** Первый адрес удалённого Supabase, зашитый в собранный `.next`, или null. */
export function findRemoteSupabaseInBuild(nextDir: string, ignoreOrigins: string[] = []): string | null {
  // Сканирование всех строк "reliqua.ru" даёт ложные срабатывания на публичных ссылках.
  // В манифесте API отделён от URL статических картинок и от runtime-окружения.
  if (existsSync(path.join(nextDir, "BUILD_ID"))) {
    const file = path.join(nextDir, "required-server-files.json");
    const api = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).config?.env?.RELIQUA_BUILD_API : null;
    if (typeof api !== "string") {
      throw new Error("E2E остановлены: у сборки нет отметки адреса API. Пересоберите локально.");
    }
    if (api && !isLocalSupabaseUrl(api)) return new URL(api).origin;
  }
  const stack = [path.join(nextDir, "server"), path.join(nextDir, "static")];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) {
        stack.push(p);
        continue;
      }
      if (!name.endsWith(".js")) continue;
      for (const hit of readFileSync(p, "utf8").match(REMOTE_SUPABASE) ?? []) {
        if (!ignoreOrigins.includes(hit)) return hit;
      }
    }
  }
  return null;
}

export function assertSafeE2eTarget(opts: {
  url: string | undefined;
  buildHit: string | null;
  allowRemote: boolean;
}): void {
  // Даже явный допуск удалённого стенда не распространяется на рабочий домен.
  for (const address of [opts.url, opts.buildHit]) {
    if (address && /^https?:\/\/(?:www\.)?reliqua\.ru(?:[.:/?#]|$)/i.test(address)) {
      throw new Error("E2E остановлены: рабочая база RELIQUA. Пересоберите с локальным API.");
    }
  }
  if (opts.allowRemote) return;
  if (opts.url && !isLocalSupabaseUrl(opts.url)) {
    throw new Error(
      `E2E остановлены: приложение смотрит в удалённый Supabase (${opts.url}). ` +
        "Тесты пишут заявки и подписчиков — запускайте их против локального стека: " +
        "npx supabase start, ключи из `npx supabase status -o env` в .env.local, затем pnpm build. " +
        "Осознанный запуск против удалённой БД: E2E_ALLOW_REMOTE=1.",
    );
  }
  if (opts.buildHit) {
    throw new Error(
      `E2E остановлены: в сборке .next зашит удалённый Supabase (${opts.buildHit}). ` +
        "Пересоберите приложение с локальным .env.local: pnpm build.",
    );
  }
}
