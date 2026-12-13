#!/usr/bin/env node
/** Read-only status; remote refs are local observations, never fetched here. */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dockerAvailable, inspectEnvironment, projectRoot, readEnv, run } from "./setup-codex.mjs";

export function status({ root = projectRoot, env = process.env, runner = run, log = console.log } = {}) {
  const git = (...args) => {
    const result = runner("git", args, { cwd: root, env: { ...env, GIT_OPTIONAL_LOCKS: "0" } });
    return result.status === 0 ? result.stdout.trimEnd() : null;
  };
  const sha = git("rev-parse", "--verify", "HEAD");
  const branch = sha ? git("symbolic-ref", "--short", "HEAD") : null;
  const upstream = sha ? git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}") : null;
  const dirty = sha ? git("status", "--porcelain=v1", "--untracked-files=normal") : null;
  const counts = upstream ? git("rev-list", "--left-right", "--count", "HEAD...@{upstream}") : null;
  const [ahead, behind] = counts ? counts.split(/\s+/).map(Number) : [null, null];
  log(`Git: ${sha || "репозиторий или HEAD недоступен"}`);
  log(`Ветка: ${branch || (sha ? "detached HEAD" : "—")}; upstream: ${upstream || "не задан"}`);
  log(`Рабочая копия: ${dirty === null ? "не проверена" : dirty ? `${dirty.split("\n").length} изменений` : "чистая"}`);
  if (dirty) log(`Пути из git status, без содержимого файлов:\n${dirty}`);
  log(`Незапушенных коммитов: ${ahead ?? "не определено"}; отставание: ${behind ?? "не определено"}. По локальным refs, без fetch.`);
  const envFiles = readdirSync(root).filter((name) => /^\.env(?:\.|$)/.test(name)).sort();
  for (const name of envFiles) {
    try { log(`${name}: ${Object.keys(readEnv(path.join(root, name))).sort().join(", ") || "нет переменных"}`); }
    catch { log(`${name}: содержимое не прочитано; значения не выводятся`); }
  }
  let modes = null;
  try {
    modes = inspectEnvironment(root, env);
    log(`Окружение: dev=${modes.development}; build=${modes.production}. .env.local ${existsSync(path.join(root, ".env.local")) ? "есть" : "не создан"}.`);
  } catch (error) { log(`Окружение не готово для локального запуска: ${error.message}`); }
  const docker = dockerAvailable(runner, root);
  log(docker ? "Docker доступен; запуск локального Supabase и E2E отдельно не проверялся." : "Docker недоступен. Полный локальный E2E не готов; UI без базы Docker не требует.");
  return { sha, branch, upstream, dirty, ahead, behind, envFiles, modes, docker };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = status();
    if (!result.sha || !result.modes) process.exitCode = 1;
  }
  catch { console.error("Не удалось проверить рабочую копию; файлов и Git-состояния скрипт не меняет."); process.exitCode = 1; }
}
