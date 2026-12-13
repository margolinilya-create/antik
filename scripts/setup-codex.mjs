#!/usr/bin/env node
/** Repeatable local setup. Does not connect to Supabase or change existing env files. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as util from "node:util";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);
const EXTERNAL_KEYS = [
  "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN", "SENTRY_DSN", "NEXT_PUBLIC_SENTRY_DSN", "INDEXNOW_KEY",
];
const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_STORAGE_URL", "SUPABASE_SERVICE_ROLE_KEY", "E2E_ALLOW_REMOTE", ...EXTERNAL_KEYS,
];

export function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: "utf8", timeout: 15_000, ...options });
}

export function readEnv(file) {
  if (typeof util.parseEnv !== "function") throw new Error("Для чтения окружения нужен Node.js 22.");
  try { return util.parseEnv(readFileSync(file, "utf8")); }
  catch { throw new Error(`Не удалось прочитать ${path.basename(file)}; значения не выводятся.`); }
}

function isLocalUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && LOCAL_HOSTS.has(url.hostname);
  } catch { return false; }
}

/** Next dev/build priorities; empty values deliberately override .env.production. */
export function inspectEnvironment(root, env = process.env, prospectiveLocal) {
  const modes = {};
  for (const mode of ["development", "production"]) {
    const effective = { ...env };
    for (const name of [`.env.${mode}.local`, ".env.local", `.env.${mode}`, ".env"]) {
      const file = path.join(root, name);
      const values = name === ".env.local" && !existsSync(file) && prospectiveLocal !== undefined
        ? util.parseEnv(prospectiveLocal)
        : existsSync(file) ? readEnv(file) : {};
      for (const [key, value] of Object.entries(values)) {
        if (effective[key] === undefined) effective[key] = value;
      }
    }
    // Next expands $VAR. Do not guess its result before dependencies are installed.
    for (const key of ENV_KEYS) {
      if (effective[key]?.includes("$")) throw new Error(`${mode}: проверьте подстановку в ${key}; локальный режим не подтверждён.`);
    }
    const url = effective.NEXT_PUBLIC_SUPABASE_URL || "";
    const key = effective.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    if (url && !isLocalUrl(url)) throw new Error(`${mode}: NEXT_PUBLIC_SUPABASE_URL указывает на удалённую БД. Настройте локальное окружение; существующие файлы сохранены.`);
    const storage = effective.NEXT_PUBLIC_SUPABASE_STORAGE_URL || "";
    if (storage && !isLocalUrl(storage)) throw new Error(`${mode}: NEXT_PUBLIC_SUPABASE_STORAGE_URL должен быть пустым или указывать на локальный Storage. Существующие файлы сохранены.`);
    if (Boolean(url) !== Boolean(key)) throw new Error(`${mode}: задайте локальные NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY вместе или оставьте оба пустыми.`);
    if (!url && effective.SUPABASE_SERVICE_ROLE_KEY) throw new Error(`${mode}: SUPABASE_SERVICE_ROLE_KEY задан без локальной БД.`);
    const site = effective.NEXT_PUBLIC_SITE_URL ||
      (effective.VERCEL_PROJECT_PRODUCTION_URL ? `https://${effective.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
      (effective.VERCEL_URL ? `https://${effective.VERCEL_URL}` : "") || "http://localhost:3000";
    if (!isLocalUrl(site)) throw new Error(`${mode}: NEXT_PUBLIC_SITE_URL должен задавать локальный сайт; проверьте также VERCEL_*.`);
    const enabled = EXTERNAL_KEYS.filter((name) => effective[name]);
    if (enabled.length) throw new Error(`${mode}: внешние интеграции включены (${enabled.join(", ")}). Для bootstrap оставьте их пустыми; файлы не перезаписываются.`);
    if (effective.E2E_ALLOW_REMOTE === "1") throw new Error("Уберите E2E_ALLOW_REMOTE=1: bootstrap не обходит защиту E2E.");
    modes[mode] = url ? "local-db" : "ui";
  }
  return modes;
}

export function dockerAvailable(runner = run, cwd = projectRoot) {
  const result = runner("docker", ["info", "--format", "{{.ServerVersion}}"], { cwd });
  return result.status === 0;
}

export function setup({ root = projectRoot, env = process.env, nodeVersion = process.versions.node, runner = run, log = console.log } = {}) {
  if (nodeVersion.split(".")[0] !== "22") throw new Error("Нужен Node.js 22, как в CI. Переключите Node по .nvmrc и повторите setup.");
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const pinned = /^pnpm@(10\.\d+\.\d+)(?:\+sha(?:224|512)\.[a-f\d]+)?$/.exec(manifest.packageManager || "");
  if (!pinned) throw new Error("В package.json нужен точный packageManager вида pnpm@10.x.y.");
  const localFile = path.join(root, ".env.local");
  const template = existsSync(localFile) ? undefined : readFileSync(path.join(root, ".env.example"), "utf8");
  const modes = inspectEnvironment(root, env, template);
  const childEnv = {
    ...env,
    PATH: `${path.dirname(process.execPath)}${path.delimiter}${env.PATH || ""}`,
    COREPACK_ENABLE_PROJECT_SPEC: "1", COREPACK_ENABLE_STRICT: "1",
    COREPACK_ENABLE_AUTO_PIN: "0", COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
  };
  const version = runner("corepack", ["pnpm", "--version"], { cwd: root, env: childEnv, timeout: 120_000 });
  if (version.status !== 0 || version.stdout?.trim() !== pinned[1]) {
    throw new Error(`Corepack не подтвердил pnpm ${pinned[1]} из packageManager. Проверьте Corepack и доступ к реестру; установка не запускалась.`);
  }
  let created = false;
  if (template !== undefined) {
    try { writeFileSync(localFile, template, { flag: "wx", mode: 0o600 }); created = true; }
    catch { throw new Error("Не удалось создать .env.local без перезаписи. Проверьте файл и повторите setup."); }
  }
  inspectEnvironment(root, env);
  const protectedFiles = ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".env.local"];
  const before = protectedFiles.map((name) => readFileSync(path.join(root, name)));
  log(`Node.js 22; pnpm ${pinned[1]}. Установка по frozen lockfile…`);
  const install = runner("corepack", ["pnpm", "install", "--frozen-lockfile"], { cwd: root, env: childEnv, timeout: 600_000, maxBuffer: 8 * 1024 * 1024 });
  const changed = protectedFiles.filter((name, i) => !existsSync(path.join(root, name)) || !before[i].equals(readFileSync(path.join(root, name))));
  if (changed.length) throw new Error(`После установки изменились защищённые файлы: ${changed.join(", ")}. Автоматический откат не выполнялся; проверьте diff.`);
  if (install.status !== 0) {
    const code = `${install.stdout || ""}\n${install.stderr || ""}`.match(/ERR_PNPM_[A-Z0-9_]+/)?.[0];
    throw new Error(`Установка зависимостей не завершена${code ? ` (${code})` : ""}. Проверьте доступ к реестру и повторите corepack pnpm install --frozen-lockfile. Значения окружения не выводятся.`);
  }
  const docker = dockerAvailable(runner, root);
  log(created ? ".env.local создан из полного шаблона; интеграции отключены." : "Существующий .env.local сохранён.");
  log(modes.development === "ui" ? "Режим UI: каталог без базы. Запуск: corepack pnpm dev." : "Режим локальной БД: запуск Supabase и его доступность проверяются отдельно.");
  log(docker ? "Docker доступен. Локальный Supabase и E2E ещё не проверены." : "Docker недоступен: E2E с локальной БД не готовы. Для UI без базы оставьте оба NEXT_PUBLIC_SUPABASE_* значения пустыми.");
  return { created, modes, docker };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length > 2) throw new Error("setup-codex.mjs запускается без аргументов; режим dry-run не предусмотрен.");
    setup();
  }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
