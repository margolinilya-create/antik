import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { inspectEnvironment, setup } from "../../scripts/setup-codex.mjs";
import { status } from "../../scripts/codex-status.mjs";

const template = [
  "# Safe UI template", "NEXT_PUBLIC_SUPABASE_URL=", "NEXT_PUBLIC_SUPABASE_ANON_KEY=",
  "NEXT_PUBLIC_SUPABASE_STORAGE_URL=",
  "NEXT_PUBLIC_SITE_URL=http://localhost:3000", "SUPABASE_SERVICE_ROLE_KEY=",
  "TELEGRAM_BOT_TOKEN=", "TELEGRAM_CHAT_ID=", "INDEXNOW_KEY=", "",
].join("\n");
const production = "NEXT_PUBLIC_SUPABASE_URL=https://production.example\nNEXT_PUBLIC_SUPABASE_ANON_KEY=production-public-key\nNEXT_PUBLIC_SITE_URL=https://reliqua.ru\nINDEXNOW_KEY=production-public-index\n";

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), "reliqua-setup-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, value) => writeFileSync(path.join(root, name), value);
  write("package.json", JSON.stringify({ packageManager: "pnpm@10.28.0" }));
  write("pnpm-lock.yaml", "lockfileVersion: '9.0'\n");
  write("pnpm-workspace.yaml", "ignoredBuiltDependencies:\n  - sharp\n");
  write(".env.example", template);
  write(".env.production", production);
  const calls = [];
  const runner = (command, args, options) => {
    calls.push({ command, args, options });
    if (command === "corepack" && args.includes("--version")) return { status: 0, stdout: "10.28.0\n" };
    if (command === "corepack" && args.includes("install")) return { status: 0, stdout: "installed" };
    return { status: 1, stdout: "", stderr: "not available" };
  };
  const options = { root, env: {}, nodeVersion: "22.18.0", runner, log: () => {} };
  return { root, write, calls, runner, options, read: (name) => readFileSync(path.join(root, name), "utf8") };
}

test("first setup explicitly overrides tracked production defaults and remains idempotent", (t) => {
  const f = fixture(t);
  const first = setup(f.options);
  assert.equal(first.created, true);
  assert.deepEqual(first.modes, { development: "ui", production: "ui" });
  assert.equal(first.docker, false);
  assert.equal(f.read(".env.local"), template);
  assert.equal(statSync(path.join(f.root, ".env.local")).mode & 0o777, 0o600);
  const files = [".env.local", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".env.production"];
  const before = files.map(f.read);
  assert.equal(setup(f.options).created, false);
  assert.deepEqual(files.map(f.read), before);
  const installs = f.calls.filter((call) => call.args.includes("install"));
  assert.equal(installs.length, 2);
  for (const call of installs) {
    assert.equal(call.command, "corepack");
    assert.deepEqual(call.args, ["pnpm", "install", "--frozen-lockfile"]);
    assert.equal(call.options.env.COREPACK_ENABLE_AUTO_PIN, "0");
    assert.equal(call.options.env.COREPACK_ENABLE_PROJECT_SPEC, "1");
  }
});

test("existing local database settings are preserved byte for byte", (t) => {
  const f = fixture(t);
  const existing = template.replace("NEXT_PUBLIC_SUPABASE_URL=\n", "NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321\n")
    .replace("NEXT_PUBLIC_SUPABASE_ANON_KEY=\n", "NEXT_PUBLIC_SUPABASE_ANON_KEY=local-fixture-key\n") + "# my note\n";
  f.write(".env.local", existing);
  assert.deepEqual(setup(f.options).modes, { development: "local-db", production: "local-db" });
  assert.equal(f.read(".env.local"), existing);
});

for (const name of [".env.local", ".env.production.local", ".env.development.local"]) {
  test(`remote Supabase in ${name} blocks setup before install and is not overwritten`, (t) => {
    const f = fixture(t);
    const secret = "do-not-print-this";
    const remote = `NEXT_PUBLIC_SUPABASE_URL=https://remote.example\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${secret}\n`;
    f.write(name, remote);
    assert.throws(() => setup(f.options), (error) => {
      assert.match(error.message, /удалённую БД/);
      assert.ok(!error.message.includes(secret));
      assert.ok(!error.message.includes("remote.example"));
      return true;
    });
    assert.equal(f.read(name), remote);
    assert.equal(f.calls.length, 0);
    if (name !== ".env.local") assert.equal(existsSync(path.join(f.root, ".env.local")), false);
  });
}

test("process env wins over a safe file; failed check never prints values", (t) => {
  const f = fixture(t);
  const env = { NEXT_PUBLIC_SUPABASE_URL: "https://remote-secret.example", NEXT_PUBLIC_SUPABASE_ANON_KEY: "secret-anon" };
  assert.throws(() => setup({ ...f.options, env }), (error) => {
    assert.match(error.message, /удалённую БД/);
    assert.ok(!error.message.includes("remote-secret"));
    assert.ok(!error.message.includes("secret-anon"));
    return true;
  });
  assert.equal(f.calls.length, 0);
  assert.equal(existsSync(path.join(f.root, ".env.local")), false);
});

test("remote Storage is blocked before setup without exposing its URL", (t) => {
  const f = fixture(t);
  const remoteStorage = "https://private-storage.example/sensitive-path";
  const env = { NEXT_PUBLIC_SUPABASE_STORAGE_URL: remoteStorage };
  assert.throws(() => setup({ ...f.options, env }), (error) => {
    assert.match(error.message, /NEXT_PUBLIC_SUPABASE_STORAGE_URL/);
    assert.ok(!error.message.includes(remoteStorage));
    assert.ok(!error.message.includes("private-storage"));
    return true;
  });
  assert.equal(f.calls.length, 0);
  assert.equal(existsSync(path.join(f.root, ".env.local")), false);
});

test("explicit empty process values override remote file values", (t) => {
  const f = fixture(t);
  f.write(".env.local", production);
  const env = { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", NEXT_PUBLIC_SITE_URL: "http://localhost:3000", INDEXNOW_KEY: "" };
  assert.deepEqual(inspectEnvironment(f.root, env), { development: "ui", production: "ui" });
});

test("outbound notifications and E2E bypass are refused without writing files", (t) => {
  const f = fixture(t);
  for (const env of [{ TELEGRAM_BOT_TOKEN: "private-token" }, { E2E_ALLOW_REMOTE: "1" }]) {
    assert.throws(() => setup({ ...f.options, env }), (error) => {
      assert.match(error.message, /TELEGRAM_BOT_TOKEN|E2E_ALLOW_REMOTE/);
      assert.ok(!error.message.includes("private-token"));
      return true;
    });
  }
  assert.equal(f.calls.length, 0);
  assert.equal(existsSync(path.join(f.root, ".env.local")), false);
});

test("lookalike localhost and variable expansion are not accepted as local evidence", (t) => {
  const f = fixture(t);
  for (const url of ["http://localhost.attacker.example", "${DB_URL}"]) {
    const env = { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-key" };
    assert.throws(() => setup({ ...f.options, env }), /локальн|удалённую/);
  }
  assert.equal(f.calls.length, 0);
});

test("unsupported Node or a different pnpm cannot reach install", (t) => {
  const f = fixture(t);
  assert.throws(() => setup({ ...f.options, nodeVersion: "24.24.0" }), /Node.js 22/);
  assert.equal(f.calls.length, 0);
  const wrongPnpm = () => ({ status: 0, stdout: "11.25.0\n" });
  assert.throws(() => setup({ ...f.options, runner: wrongPnpm }), /Corepack не подтвердил/);
  assert.equal(existsSync(path.join(f.root, ".env.local")), false);
  f.write("package.json", JSON.stringify({ packageManager: "pnpm@latest" }));
  assert.throws(() => setup(f.options), /точный packageManager/);
});

test("an installer rewriting tracked files is reported without destructive rollback", (t) => {
  const f = fixture(t);
  const runner = (command, args, options) => {
    if (args.includes("install")) f.write("pnpm-workspace.yaml", "unexpected write\n");
    return f.runner(command, args, options);
  };
  assert.throws(() => setup({ ...f.options, runner }), /pnpm-workspace.yaml/);
  assert.equal(f.read("pnpm-workspace.yaml"), "unexpected write\n");
});

test("install errors expose the error code but no raw logs or secrets", (t) => {
  const f = fixture(t);
  const runner = (command, args, options) => args.includes("install")
    ? { status: 1, stdout: "secret-from-registry", stderr: "ERR_PNPM_FETCH_403 private-token" }
    : f.runner(command, args, options);
  assert.throws(() => setup({ ...f.options, runner }), (error) => {
    assert.match(error.message, /ERR_PNPM_FETCH_403/);
    assert.ok(!error.message.includes("private-token"));
    assert.ok(!error.message.includes("secret-from-registry"));
    return true;
  });
});

test("status is read-only, reports unpushed commits and shows only env names", (t) => {
  const f = fixture(t);
  f.write(".env.local", template);
  const messages = [];
  const commands = [];
  const runner = (command, args, options) => {
    commands.push([command, ...args]);
    if (command === "docker") return { status: 1, stdout: "" };
    assert.equal(options.env.GIT_OPTIONAL_LOCKS, "0");
    const key = args.join(" ");
    const output = {
      "rev-parse --verify HEAD": "abc123",
      "symbolic-ref --short HEAD": "main",
      "rev-parse --abbrev-ref --symbolic-full-name @{upstream}": "origin/main",
      "status --porcelain=v1 --untracked-files=normal": " M README.md\n?? docs/WORKSTATE.md",
      "rev-list --left-right --count HEAD...@{upstream}": "2\t1",
    }[key];
    assert.notEqual(output, undefined, "unexpected Git command");
    return { status: 0, stdout: output };
  };
  const before = [".env.local", ".env.production", "pnpm-lock.yaml", "pnpm-workspace.yaml"].map(f.read);
  const result = status({ root: f.root, env: {}, runner, log: (message) => messages.push(message) });
  assert.equal(result.ahead, 2);
  assert.equal(result.behind, 1);
  assert.equal(result.docker, false);
  assert.ok(messages.join("\n").includes("NEXT_PUBLIC_SUPABASE_ANON_KEY"));
  assert.ok(messages.join("\n").includes(" M README.md\n?? docs/WORKSTATE.md"));
  assert.ok(!messages.join("\n").includes("production-public-key"));
  assert.ok(!commands.some((args) => args.some((arg) => ["fetch", "push", "reset", "commit"].includes(arg))));
  assert.deepEqual([".env.local", ".env.production", "pnpm-lock.yaml", "pnpm-workspace.yaml"].map(f.read), before);
});
