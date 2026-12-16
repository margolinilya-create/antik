# Фаза 1 (0.13.0) — безопасность и целостность данных

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

> **Для агентов-исполнителей:** обязательный под-скилл — `subagent-driven-development` (или
> `executing-plans`). Шаги — чекбоксы `- [ ]`. Общий контекст — `docs/plans/2026-12-06-vitrina-roadmap.md`.

**Цель:** тесты больше не касаются боевой БД; опубликованное нельзя удалить; старые адреса
(смена slug, архив) отвечают 308; сохранение предмета атомарно; цена «по запросу» не хранится.

**Архитектура:** правила живут в Postgres (триггеры, check-constraint, RPC), а не в server
actions: так их не обойти ни из админки, ни из REST. Редиректы читает `proxy.ts` из таблицы
`slug_redirects` с кешем в памяти. Корневой `app/loading.tsx` превращает страницы в streaming,
и `permanentRedirect()` из страницы отдал бы meta-тег вместо 308. Тесты БД — pgTAP на локальном
Supabase. E2E идут против того же локального стека, guard не пускает их в удалённую БД.

**Стек:** Next.js 16.2.9 (`proxy.ts`), Supabase CLI 3.x (локальный стек в Docker), Postgres 17,
pgTAP, Vitest, Playwright.

## Глобальные ограничения

- Боевую БД не трогаем. Всё выполняется против `http://127.0.0.1:54321`. Миграции попадают в прод
  только через MCP `apply_migration` после явного «да» владельца (см. «Выкатка» в конце).
  **Никогда не `supabase db push`.**
- Перед кодом Next.js читаем `node_modules/next/dist/docs/` (proxy:
  `01-app/03-api-reference/03-file-conventions/proxy.md`, редиректы: `01-app/02-guides/redirecting.md`).
- Миграции нумеруются `00NN_*.sql`, номер 0008 пропущен, новые — 0017–0020.
- RLS-first. У новой таблицы — `enable row level security` и политики. У функций —
  `set search_path = public`. `security definer` — только там, где без него не обойтись,
  и с `revoke execute … from public, anon, authenticated`.
- Тексты интерфейса — русские, без слова «магазин». Фото предметов — `object-contain` на `bg-surface`.
- Секреты не коммитим. Ключи локального стека берём из `npx supabase status -o env`, они идут
  только в `.env.local`, который git игнорирует.
- Коммиты делаем в ветку `claude/festive-gauss-isjsci`, в конце сообщения — attribution-строки сессии.
- Каждая задача завершается командами `pnpm lint && pnpm test && pnpm build`, а задачи с SQL ещё и
  `npx supabase test db`.
- В контейнере облачной сессии: `dockerd` запускать в фоне (`dockerd > /tmp/…/dockerd.log 2>&1 &`).
  Supabase CLI вызывается как `npx supabase`. Chromium уже стоит: тесты запускать через
  `pnpm exec playwright test … --trace off`, а `playwright install` не запускать.
- **Сознательно перенесено в Фазу 2:** `BuyButton` для `reserved`. Если просто отключить кнопку
  без листа ожидания, теряются заявки, поэтому ждём лист ожидания из Фазы 2.

## Карта файлов

| Файл | Ответственность |
|---|---|
| `tests/e2e/env-guard.ts` (нов.) | чистые функции: куда смотрит сборка и `.env*`, решение «можно ли гнать e2e» |
| `tests/e2e/global-setup.ts` (нов.) | вызывает guard перед прогоном Playwright |
| `supabase/config.toml` (нов.) | локальный стек: сиды, bucket `item-images` |
| `scripts/dump-fixtures.mjs` (нов.) | снимок **публичных** данных витрины → `supabase/seed.test.sql` |
| `supabase/seed.test.sql` (генерируется) | справочники, опубликованные предметы, фото, журнал, отзывы |
| `supabase/seed.fixtures.sql` (нов., вручную) | локальный владелец и e2e-фикстуры |
| `supabase/tests/database/*.test.sql` (нов.) | pgTAP |
| `supabase/migrations/0017_items_lifecycle.sql` | штампы дат, `archived_at`, запрет удаления опубликованного |
| `supabase/migrations/0018_slug_redirects.sql` | таблица редиректов и триггеры переименования/архива |
| `supabase/migrations/0019_save_item_rpc.sql` | `save_item`, `set_primary_image` |
| `supabase/migrations/0020_price_on_request.sql` | check «по запросу ⇒ цены нет» |
| `lib/redirects.ts` (нов.) | кеш и поиск редиректа для `proxy.ts` |
| `lib/admin/errors.ts` (нов.) | текст ошибки сохранения по SQLSTATE |
| `proxy.ts` | + 308 со старых адресов |
| `app/(admin)/admin/actions.ts` | без дублей штампов; `deleteDraftItem`; `saveItem`/`setPrimaryImage` через RPC |
| `.github/workflows/ci.yml` | e2e и pgTAP на локальном Supabase |

---

### Задача 1: e2e не ходят в удалённую БД

**Файлы:** создать `tests/e2e/env-guard.ts`, `tests/e2e/global-setup.ts`,
`tests/unit/e2e-guard.test.ts`. Изменить `playwright.config.ts`.

**Интерфейсы (производит):**
- `resolveNextEnv(key, cwd?, env?)`
- `isLocalSupabaseUrl(url)`
- `findRemoteSupabaseInBuild(nextDir, ignoreOrigins?)`
- `assertSafeE2eTarget({ url, buildHit, allowRemote })`

Зачем: в репозитории закоммичен `.env.production` с боевым URL, поэтому `pnpm build && pnpm test:e2e`
по умолчанию пишут заявки в прод. `NEXT_PUBLIC_*` зашиваются в бандл при сборке, так что проверять
нужно и env, и саму сборку `.next`.

- [ ] **Шаг 1. Падающий тест** `tests/unit/e2e-guard.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  assertSafeE2eTarget,
  findRemoteSupabaseInBuild,
  isLocalSupabaseUrl,
  resolveNextEnv,
} from "@/tests/e2e/env-guard";

const tmp = () => mkdtempSync(path.join(tmpdir(), "e2e-guard-"));

describe("isLocalSupabaseUrl", () => {
  it("accepts the local stack only", () => {
    expect(isLocalSupabaseUrl("http://127.0.0.1:54321")).toBe(true);
    expect(isLocalSupabaseUrl("http://localhost:54321")).toBe(true);
    expect(isLocalSupabaseUrl("https://abc.supabase.co")).toBe(false);
    expect(isLocalSupabaseUrl("not a url")).toBe(false);
  });
});

describe("resolveNextEnv", () => {
  it("follows next start priority: process env, .env.local, .env.production", () => {
    const dir = tmp();
    writeFileSync(path.join(dir, ".env.production"), "NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co\n");
    expect(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, {})).toBe("https://abc.supabase.co");
    writeFileSync(path.join(dir, ".env.local"), 'NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"\n');
    expect(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, {})).toBe("http://127.0.0.1:54321");
    expect(
      resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL", dir, { NEXT_PUBLIC_SUPABASE_URL: "http://x" }),
    ).toBe("http://x");
  });
});

describe("findRemoteSupabaseInBuild", () => {
  it("finds a remote Supabase URL baked into server or client chunks", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "server", "chunks"), { recursive: true });
    writeFileSync(path.join(dir, "server", "chunks", "a.js"), 'const u="https://abc.supabase.co";');
    expect(findRemoteSupabaseInBuild(dir)).toBe("https://abc.supabase.co");
  });
  it("ignores allowed origins (read-only storage override) and clean builds", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "static", "chunks"), { recursive: true });
    writeFileSync(path.join(dir, "static", "chunks", "b.js"), 'const s="https://abc.supabase.co";');
    expect(findRemoteSupabaseInBuild(dir, ["https://abc.supabase.co"])).toBeNull();
    expect(findRemoteSupabaseInBuild(tmp())).toBeNull();
  });
});

describe("assertSafeE2eTarget", () => {
  it("blocks a remote database unless explicitly allowed", () => {
    expect(() =>
      assertSafeE2eTarget({ url: "https://abc.supabase.co", buildHit: null, allowRemote: false }),
    ).toThrow(/E2E остановлены/);
    expect(() =>
      assertSafeE2eTarget({ url: "http://127.0.0.1:54321", buildHit: "https://abc.supabase.co", allowRemote: false }),
    ).toThrow(/сборке/);
    expect(() =>
      assertSafeE2eTarget({ url: "https://abc.supabase.co", buildHit: null, allowRemote: true }),
    ).not.toThrow();
    expect(() =>
      assertSafeE2eTarget({ url: "http://127.0.0.1:54321", buildHit: null, allowRemote: false }),
    ).not.toThrow();
  });
});
```

- [ ] **Шаг 2.** `pnpm test tests/unit/e2e-guard.test.ts` → FAIL (модуля нет).
- [ ] **Шаг 3. Реализация** `tests/e2e/env-guard.ts`:

```ts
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
```

`tests/e2e/global-setup.ts`:

```ts
import path from "node:path";
import { assertSafeE2eTarget, findRemoteSupabaseInBuild, resolveNextEnv } from "./env-guard";

/** Перед любым e2e: убедиться, что приложение не пишет в боевую БД (CLAUDE.md §12). */
export default function globalSetup() {
  // Картинки можно читать из публичного bucket прода — это не запись (см. Задачу 2).
  const storage = resolveNextEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL");
  assertSafeE2eTarget({
    url: resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL"),
    buildHit: findRemoteSupabaseInBuild(
      path.join(process.cwd(), ".next"),
      storage ? [new URL(storage).origin] : [],
    ),
    allowRemote: process.env.E2E_ALLOW_REMOTE === "1",
  });
}
```

В `playwright.config.ts` внутри `defineConfig({...})` добавить `globalSetup: "./tests/e2e/global-setup.ts",`.

- [ ] **Шаг 4.** `pnpm test` → PASS. Затем
  `pnpm exec playwright test smoke.spec.ts --trace off` при текущей сборке на проде. Ожидаем падение
  с «E2E остановлены», и ни одного запроса к приложению.
- [ ] **Шаг 5. Коммит:** `test(e2e): guard не пускает e2e в удалённую БД`.

---

### Задача 2: локальный Supabase, фикстуры, CI на локальном стеке

**Файлы:**
- Создать: `supabase/config.toml`, `scripts/dump-fixtures.mjs`, `supabase/seed.test.sql`
  (генерируется), `supabase/seed.fixtures.sql`, `supabase/tests/database/rls_smoke.test.sql`.
- Изменить: `lib/env.ts`, `lib/supabase/storage.ts`, `next.config.ts`, `.github/workflows/ci.yml`,
  `.gitignore`, `.env.example`.
- Тест: `tests/unit/storage.test.ts`.

**Интерфейсы (производит):**
- `env.supabaseStorageUrl` — база URL картинок. По умолчанию равна `env.supabaseUrl`.
- Локальный владелец `owner@reliqua.test` с паролем `reliqua-local-only`
  и id `00000000-0000-4000-8000-0000000000a1`. Живёт только на 127.0.0.1.

- [ ] **Шаг 1. Инициализация.**
  `npx supabase init --with-vscode-settings=false --with-intellij-settings=false` (точные имена
  флагов сверить по `npx supabase init --help`). Затем в `supabase/config.toml`:
  - `project_id = "antik"`;
  - `[db] major_version` = мажорная версия прода (взять через MCP `get_project` → `database.version`);
  - в `[db.seed]`: `enabled = true`, `sql_paths = ["./seed.test.sql", "./seed.fixtures.sql"]`;
  - секция bucket:

    ```toml
    [storage.buckets.item-images]
    public = true
    file_size_limit = "25MiB"
    allowed_mime_types = ["image/jpeg", "image/png", "image/webp", "image/avif"]
    ```
  - `[auth] site_url = "http://127.0.0.1:4187"`.

  `seed.sql` и `seed_catalog.sql` остаются для сценария «БД с нуля» (§13), в локальный стек
  их не подключаем.

  В `.gitignore` дописать `supabase/.branches/`.

- [ ] **Шаг 2. Скрипт снимка** `scripts/dump-fixtures.mjs`:

```js
#!/usr/bin/env node
// Снимок ПУБЛИЧНЫХ данных витрины в supabase/seed.test.sql для локального стека и CI.
// Ходит в REST под anon-ключом: RLS отдаёт ровно то, что и так видно на сайте
// (справочники, опубликованные предметы и фото, журнал, отзывы). Заявки,
// подписчики и профили anon недоступны по построению — ПДн в снимок не попадут.
// Запуск: node --env-file=.env.production scripts/dump-fixtures.mjs
import { writeFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error("Нужны NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

// Родители раньше детей (FK).
const TABLES = [
  "categories", "eras", "materials", "techniques", "makers",
  "items", "item_images", "item_materials", "item_techniques",
  "journal_posts", "testimonials",
];
// Вычисляемые колонки и ссылки на чужих пользователей auth.
const SKIP = { items: ["search_tsv", "created_by"], journal_posts: ["search_tsv"] };

const lit = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return String(v);
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return `'${s.replaceAll("'", "''")}'`;
};

async function fetchAll(table) {
  const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  if (rows.length >= 1000) throw new Error(`${table}: ≥1000 строк — добавьте постраничную выгрузку`);
  return rows;
}

const out = [
  "-- СГЕНЕРИРОВАНО scripts/dump-fixtures.mjs — не править руками.",
  "-- Публичные данные витрины для локального Supabase и CI. Цены «по запросу» обнулены.",
  `truncate ${TABLES.join(", ")} restart identity cascade;`,
  "",
];
for (const table of TABLES) {
  let rows = await fetchAll(table);
  if (table === "items") rows = rows.map((r) => (r.price_on_request ? { ...r, price: null } : r));
  if (table === "categories") rows.sort((a, b) => Number(Boolean(a.parent_id)) - Number(Boolean(b.parent_id)));
  const skip = SKIP[table] ?? [];
  for (const row of rows) {
    const cols = Object.keys(row).filter((c) => !skip.includes(c));
    out.push(`insert into ${table} (${cols.join(", ")}) values (${cols.map((c) => lit(row[c])).join(", ")});`);
  }
  out.push("");
  console.log(`${table}: ${rows.length}`);
}
writeFileSync("supabase/seed.test.sql", out.join("\n"));
```

  В `package.json` → `scripts` добавить `"fixtures:dump": "node --env-file=.env.production scripts/dump-fixtures.mjs"`.
  Запустить `pnpm fixtures:dump`. Если исходящий запрос к `*.supabase.co` режет прокси, собрать те же
  `insert` через MCP `execute_sql` (только `select`, только публичные строки) и записать в файл.
  Проверка: `grep -c "insert into" supabase/seed.test.sql`. В файле не должно быть таблиц
  `inquiries`, `subscribers`, `profiles`.

- [ ] **Шаг 3. Ручные фикстуры** `supabase/seed.fixtures.sql`:

```sql
-- Локальные фикстуры (НЕ прод): владелец для входа в /admin на 127.0.0.1.
-- Пароль известен намеренно — этот пользователь существует только в локальном стеке.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a1',
  'authenticated', 'authenticated', 'owner@reliqua.test',
  extensions.crypt('reliqua-local-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 'email',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","email":"owner@reliqua.test","email_verified":true}',
  now(), now(), now()
);
insert into profiles (id, role, full_name)
values ('00000000-0000-4000-8000-0000000000a1', 'owner', 'Локальный владелец')
on conflict (id) do update set role = excluded.role;
```

- [ ] **Шаг 4. pgTAP-дымовой тест** `supabase/tests/database/rls_smoke.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS включён на всех таблицах public');

set local role anon;
select is((select count(*)::int from inquiries), 0, 'anon не читает заявки');
select is((select count(*)::int from items where status = 'draft'), 0, 'anon не видит черновики');

select * from finish();
rollback;
```

- [ ] **Шаг 5. Поднять стек и прогнать.** Сначала `npx supabase start -x <лишние сервисы>`.
  Исключаем studio, imgproxy, mailpit/inbucket, edge-runtime, logflare, vector, supavisor, realtime
  и postgres-meta. Точные имена сверить по `npx supabase start --help`. Затем
  `npx supabase test db` → PASS. Затем `.env.local`:
  `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY` взять из `npx supabase status -o env`;
  `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4187`.

- [ ] **Шаг 6. Картинки для визуальных тестов.** Фото нет в локальном Storage, поэтому базу URL
  картинок можно направить на публичный bucket прода. Это только чтение. Тест
  `tests/unit/storage.test.ts`:

```ts
import { describe, it, expect, vi, afterEach } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("imageUrl", () => {
  it("uses NEXT_PUBLIC_SUPABASE_STORAGE_URL when set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "https://cdn.example.test");
    const { imageUrl } = await import("@/lib/supabase/storage");
    expect(imageUrl("items/1/a.jpg")).toBe(
      "https://cdn.example.test/storage/v1/object/public/item-images/items/1/a.jpg",
    );
  });
  it("falls back to the Supabase URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "");
    const { imageUrl } = await import("@/lib/supabase/storage");
    expect(imageUrl("items/1/a.jpg")).toMatch(/^http:\/\/127\.0\.0\.1:54321\/storage\//);
  });
});
```

  Реализация:
  - в `lib/env.ts` добавить
    `supabaseStorageUrl: process.env.NEXT_PUBLIC_SUPABASE_STORAGE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ""`;
  - в `lib/supabase/storage.ts` база берётся из `env.supabaseStorageUrl`, проверка на пустоту — тоже по нему;
  - в `next.config.ts` в `images.remotePatterns` добавить
    `{ protocol: "http", hostname: "127.0.0.1", port: "54321", pathname: "/storage/v1/**" }`;
  - в `.env.example` описать `NEXT_PUBLIC_SUPABASE_STORAGE_URL` с пометкой
    «только для локальных визуальных тестов».

- [ ] **Шаг 7. E2E против локального стека.** `pnpm build`, затем
  `pnpm exec playwright test smoke.spec.ts a11y.spec.ts forms.spec.ts cro.spec.ts --trace off` → PASS.
  Если тест упал из-за данных, чиним фикстуры, а не тест. Тест правим, только если он привязан
  к боевым особенностям, и тогда отвязываем по образцу `tests/e2e/helpers.ts`.

- [ ] **Шаг 8. CI.** В `.github/workflows/ci.yml` в job `e2e` после `pnpm install` вставить:

```yaml
      - uses: supabase/setup-cli@v1
        with:
          version: latest
      # Локальный Supabase: миграции + seed.test.sql + фикстуры. Боевая БД в CI не участвует.
      - name: Start local Supabase
        run: supabase start -x studio,imgproxy,mailpit,edge-runtime,logflare,vector,supavisor,realtime,postgres-meta
      - name: Database tests (pgTAP)
        run: supabase test db
      - name: Point the app at local Supabase
        run: |
          supabase status -o env \
            --override-name api.url=NEXT_PUBLIC_SUPABASE_URL \
            --override-name auth.anon_key=NEXT_PUBLIC_SUPABASE_ANON_KEY \
            | grep -E '^NEXT_PUBLIC_SUPABASE_(URL|ANON_KEY)=' | sed 's/"//g' >> "$GITHUB_ENV"
```

  Шаг e2e: `pnpm exec playwright test smoke.spec.ts a11y.spec.ts forms.spec.ts cro.spec.ts`.
  Список `-x` и формат `status -o env` проверить локально той же версией CLI.

- [ ] **Шаг 9.** `pnpm lint && pnpm test && pnpm build`, коммит:
  `test(db): локальный Supabase, публичные фикстуры, e2e и pgTAP в CI без боевой БД`.

---

### Задача 3 (0017): жизненный цикл предмета в БД

**Файлы:**
- Создать: `supabase/migrations/0017_items_lifecycle.sql`,
  `supabase/tests/database/items_lifecycle.test.sql`.
- Изменить: `app/(admin)/admin/actions.ts` (`saveItem`, `setItemStatus`, `deleteItem` → `deleteDraftItem`),
  `components/admin/DeleteItemButton.tsx`, `app/(admin)/admin/items/[id]/edit/page.tsx`,
  `lib/queries/admin.ts` (`AdminItemEdit`: + `published_at: string | null`, `archived_at: string | null`).

**Интерфейсы (производит):**
- `items.archived_at`
- `deleteDraftItem(id: string): Promise<ActionState>` вместо `deleteItem(id, slug)`
- ошибка удаления опубликованного: SQLSTATE `P0001`

- [ ] **Шаг 1. Падающий pgTAP** `supabase/tests/database/items_lifecycle.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into categories (id, slug, name_ru)
values ('10000000-0000-4000-8000-000000000001', 'pgtap-cat', 'PGTAP категория');
insert into items (slug, title_ru, category_id, status) values
  ('pgtap-draft', 'Черновик', '10000000-0000-4000-8000-000000000001', 'draft'),
  ('pgtap-live',  'В продаже', '10000000-0000-4000-8000-000000000001', 'in_stock');

select is((select published_at from items where slug = 'pgtap-draft'), null, 'черновик без published_at');
select isnt((select published_at from items where slug = 'pgtap-live'), null, 'in_stock ставит published_at');

update items set published_at = '2020-01-01' where slug = 'pgtap-live';
update items set status = 'sold' where slug = 'pgtap-live';
select isnt((select sold_at from items where slug = 'pgtap-live'), null, 'sold ставит sold_at');
select is((select published_at from items where slug = 'pgtap-live'), '2020-01-01'::timestamptz,
  'первая дата публикации не перезаписывается');

update items set status = 'archived' where slug = 'pgtap-live';
select isnt((select archived_at from items where slug = 'pgtap-live'), null, 'archived ставит archived_at');
update items set status = 'in_stock' where slug = 'pgtap-live';
select is((select archived_at from items where slug = 'pgtap-live'), null, 'выход из архива снимает archived_at');

select throws_ok($$delete from items where slug = 'pgtap-live'$$, 'P0001', null,
  'опубликованный предмет удалить нельзя');
select lives_ok($$delete from items where slug = 'pgtap-draft'$$, 'черновик без публикации удаляется');

select * from finish();
rollback;
```

- [ ] **Шаг 2.** `npx supabase test db` → FAIL: колонки `archived_at` нет, удаление проходит.
- [ ] **Шаг 3. Миграция** `supabase/migrations/0017_items_lifecycle.sql`:

```sql
-- =====================================================================
-- Жизненный цикл предмета на уровне БД (CLAUDE.md §2.2).
--  * published_at / sold_at / archived_at ставит триггер — один источник
--    правды вместо дублей в server actions;
--  * опубликованный предмет удалить нельзя: у него есть адрес в поиске.
--    Его переводят в архив, а 0018 ведёт старый адрес в раздел.
-- =====================================================================
alter table items add column if not exists archived_at timestamptz;

create or replace function items_lifecycle_stamps()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status in ('in_stock', 'reserved', 'sold') and new.published_at is null then
    new.published_at := now();
  end if;
  if new.status = 'sold' and new.sold_at is null then
    new.sold_at := now();
  end if;
  if new.status = 'archived' then
    new.archived_at := coalesce(new.archived_at, now());
  else
    new.archived_at := null;
  end if;
  return new;
end $$;

create trigger items_lifecycle_stamps before insert or update on items
  for each row execute function items_lifecycle_stamps();

create or replace function items_forbid_published_delete()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.published_at is not null or old.status in ('in_stock', 'reserved', 'sold') then
    raise exception 'Опубликованный предмет нельзя удалить: переведите его в архив'
      using errcode = 'P0001';
  end if;
  return old;
end $$;

create trigger items_forbid_published_delete before delete on items
  for each row execute function items_forbid_published_delete();
```

- [ ] **Шаг 4.** `npx supabase db reset && npx supabase test db` → PASS.
- [ ] **Шаг 5. Server actions** (`app/(admin)/admin/actions.ts`):
  - В `saveItem` удалить блок `existing` и оба `record.published_at` / `record.sold_at`. Даты
    теперь ставит триггер.
  - `setItemStatus` сводится к
    `await supabase.from("items").update({ status }).eq("id", id);` и ревалидации.
  - `deleteItem` заменить на:

```ts
/**
 * Жёсткое удаление — только для черновиков, которые ни разу не были на витрине.
 * Опубликованное переводят в статус «Архив»: триггер БД запрещает удаление,
 * а старый адрес ведёт в раздел (CLAUDE.md §2.2).
 */
export async function deleteDraftItem(id: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("published_at, status")
    .eq("id", id)
    .single();
  const row = data as { published_at: string | null; status: ItemStatus } | null;
  if (!row) return { error: "Предмет не найден" };
  if (row.published_at || row.status !== "draft") {
    return { error: "Опубликованный предмет нельзя удалить — переведите его в статус «Архив»." };
  }
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) return { error: "Не удалось удалить черновик" };
  // Строка уже удалена: осиротевшие файлы невидимы, а осиротевшая строка — нет.
  const prefix = `items/${id}`;
  const { data: files } = await supabase.storage.from("item-images").list(prefix);
  if (files?.length) {
    await supabase.storage.from("item-images").remove(files.map((f) => `${prefix}/${f.name}`));
  }
  revalidatePath("/admin/items");
  redirect("/admin/items");
}
```

- [ ] **Шаг 6. UI.**
  - `DeleteItemButton` принимает только `{ id }`. Вызывает `deleteDraftItem(id)`, ошибку
    из `ActionState.error` показывает под кнопками (`role="alert"`). Надписи: «Удалить черновик»,
    подтверждение — «Да, удалить».
  - В `edit/page.tsx` секция «Опасная зона» показывает `DeleteItemButton`, только если
    `!item.published_at && item.status === "draft"`. Иначе выводится текст: «Предмет уже был на витрине,
    у него есть адрес в поиске — удалить его нельзя. Чтобы снять с витрины, выберите статус «Архив»:
    старый адрес будет вести в его раздел. Проданные предметы оставляйте в статусе «Продано» — они
    работают на SEO.»
- [ ] **Шаг 7.** `pnpm lint && pnpm test && pnpm build`, коммит:
  `feat(db): 0017 — даты статусов в триггере, запрет удаления опубликованного`.

---

### Задача 4 (0018): редиректы старых адресов (308)

**Файлы:**
- Создать: `supabase/migrations/0018_slug_redirects.sql`,
  `supabase/tests/database/slug_redirects.test.sql`, `lib/redirects.ts`, `tests/unit/redirects.test.ts`.
- Изменить: `proxy.ts`, `supabase/seed.fixtures.sql`, `tests/e2e/smoke.spec.ts`.

**Интерфейсы (производит):**
- таблица `slug_redirects(old_path pk, new_path)`
- `REDIRECTABLE: RegExp`
- `lookupRedirect(map, pathname): string | null`
- `createRedirectCache(fetchRows, ttlMs?): (now?) => Promise<Map<string,string>>`
- `findRedirect(pathname): Promise<string | null>`

- [ ] **Шаг 1. Падающий pgTAP** `supabase/tests/database/slug_redirects.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into categories (id, slug, name_ru)
values ('10000000-0000-4000-8000-000000000011', 'pgtap-kat', 'Категория');
insert into items (slug, title_ru, category_id, status) values
  ('pgtap-a', 'Опубликованный', '10000000-0000-4000-8000-000000000011', 'in_stock'),
  ('pgtap-draft-a', 'Черновик', '10000000-0000-4000-8000-000000000011', 'draft'),
  ('pgtap-x', 'Второй', '10000000-0000-4000-8000-000000000011', 'in_stock');

update items set slug = 'pgtap-b' where slug = 'pgtap-a';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/item/pgtap-b',
  'переименование оставляет редирект');

update items set slug = 'pgtap-c' where slug = 'pgtap-b';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/item/pgtap-c',
  'цепочка A→B→C схлопывается в A→C');

update items set slug = 'pgtap-a' where slug = 'pgtap-c';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-a'), 0,
  'живой адрес никуда не редиректит');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-c'), '/item/pgtap-a',
  'C ведёт обратно на A');

update items set slug = 'pgtap-draft-b' where slug = 'pgtap-draft-a';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-draft-a'), 0,
  'у неопубликованного черновика редиректа нет');

update items set status = 'archived' where slug = 'pgtap-a';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/category/pgtap-kat',
  'архивный предмет ведёт в свой раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-c'), '/category/pgtap-kat',
  'старые адреса тоже ведут в раздел');

update items set status = 'in_stock' where slug = 'pgtap-a';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-a'), 0,
  'снятие с архива убирает редирект');

update items set slug = 'pgtap-y', status = 'archived' where slug = 'pgtap-x';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-x'), '/category/pgtap-kat',
  'смена slug и архив одним сохранением: старый адрес → раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-y'), '/category/pgtap-kat',
  'смена slug и архив одним сохранением: новый адрес → раздел');

update categories set slug = 'pgtap-kat-2' where slug = 'pgtap-kat';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-x'), '/category/pgtap-kat-2',
  'переименование раздела подтягивает редиректы предметов');

set local role anon;
select throws_ok($$insert into slug_redirects values ('/item/z', '/item/w')$$, '42501', null,
  'anon не пишет редиректы');

select * from finish();
rollback;
```

- [ ] **Шаг 2.** `npx supabase test db` → FAIL.
- [ ] **Шаг 3. Миграция** `supabase/migrations/0018_slug_redirects.sql`:

```sql
-- =====================================================================
-- Редиректы старых адресов. Смена slug или уход предмета в архив не должны
-- ронять ссылки из поиска и соцсетей: старый путь отвечает 308 на новый
-- (proxy.ts читает эту таблицу). Цепочки схлопываются при записи — любой
-- старый адрес ведёт на актуальный за один прыжок.
-- =====================================================================
create table slug_redirects (
  old_path   text primary key check (old_path ~ '^/[a-z]+/[^/]+$'),
  new_path   text not null check (new_path ~ '^/'),
  created_at timestamptz not null default now(),
  check (old_path <> new_path)
);
alter table slug_redirects enable row level security;
create policy slug_redirects_public_read on slug_redirects for select using (true);
create policy slug_redirects_admin_all on slug_redirects
  for all using (is_admin()) with check (is_admin());

create or replace function record_slug_redirect(p_old text, p_new text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_old = p_new then return; end if;
  delete from slug_redirects where old_path = p_new;                  -- новый адрес снова живой
  update slug_redirects set new_path = p_new where new_path = p_old;  -- схлопнуть цепочки
  insert into slug_redirects (old_path, new_path) values (p_old, p_new)
    on conflict (old_path) do update set new_path = excluded.new_path, created_at = now();
end $$;
revoke execute on function record_slug_redirect(text, text) from public, anon, authenticated;

create or replace function slug_redirect_on_rename()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- У ни разу не публиковавшейся записи (items, journal_posts) нет адреса в мире.
  if (to_jsonb(old) ? 'published_at') and (to_jsonb(old) ->> 'published_at') is null then
    return new;
  end if;
  perform record_slug_redirect(tg_argv[0] || old.slug, tg_argv[0] || new.slug);
  return new;
end $$;
revoke execute on function slug_redirect_on_rename() from public, anon, authenticated;

-- Имена с номерами: AFTER-триггеры срабатывают по алфавиту, переименование
-- должно отработать раньше архива, если оба случились одним сохранением.
create trigger items_10_slug_redirect after update of slug on items
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/item/');
create trigger categories_slug_redirect after update of slug on categories
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/category/');
create trigger eras_slug_redirect after update of slug on eras
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/era/');
create trigger makers_slug_redirect after update of slug on makers
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/maker/');
create trigger journal_posts_slug_redirect after update of slug on journal_posts
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/journal/');

create or replace function items_archive_redirect()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_target text;
begin
  if new.status = 'archived'
     and (old.published_at is not null or old.status in ('in_stock', 'reserved', 'sold')) then
    select '/category/' || c.slug into v_target from categories c where c.id = new.category_id;
    perform record_slug_redirect('/item/' || new.slug, coalesce(v_target, '/catalog'));
  elsif old.status = 'archived' then
    delete from slug_redirects where old_path = '/item/' || new.slug;
  end if;
  return new;
end $$;
revoke execute on function items_archive_redirect() from public, anon, authenticated;

create trigger items_20_archive_redirect after update of status on items
  for each row when (old.status is distinct from new.status)
  execute function items_archive_redirect();
```

- [ ] **Шаг 4.** `npx supabase db reset && npx supabase test db` → PASS.
- [ ] **Шаг 5. Падающий юнит** `tests/unit/redirects.test.ts`:

```ts
import { describe, it, expect, vi } from "vitest";
import { REDIRECTABLE, createRedirectCache, lookupRedirect } from "@/lib/redirects";

describe("REDIRECTABLE", () => {
  it("matches slug pages only", () => {
    for (const p of ["/item/a", "/category/b", "/era/c", "/maker/d", "/journal/e", "/item/a/"]) {
      expect(REDIRECTABLE.test(p)).toBe(true);
    }
    for (const p of ["/", "/catalog", "/item/a/opengraph-image", "/admin/items"]) {
      expect(REDIRECTABLE.test(p)).toBe(false);
    }
  });
});

describe("lookupRedirect", () => {
  const map = new Map([["/item/old", "/item/new"]]);
  it("finds a target, tolerating a trailing slash", () => {
    expect(lookupRedirect(map, "/item/old")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/old/")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/other")).toBeNull();
  });
});

describe("createRedirectCache", () => {
  it("fetches once per TTL and keeps the last good snapshot on errors", async () => {
    const fetchRows = vi
      .fn()
      .mockResolvedValueOnce([{ old_path: "/item/a", new_path: "/item/b" }])
      .mockRejectedValueOnce(new Error("down"));
    const get = createRedirectCache(fetchRows, 1000);
    expect((await get(0)).get("/item/a")).toBe("/item/b");
    expect((await get(500)).get("/item/a")).toBe("/item/b");
    expect(fetchRows).toHaveBeenCalledTimes(1);
    expect((await get(1500)).get("/item/a")).toBe("/item/b"); // ошибка → прошлый снимок
    expect(fetchRows).toHaveBeenCalledTimes(2);
  });
  it("returns an empty map when the first fetch fails", async () => {
    const get = createRedirectCache(() => Promise.reject(new Error("down")), 1000);
    expect((await get(0)).size).toBe(0);
  });
});
```

- [ ] **Шаг 6. Реализация** `lib/redirects.ts`:

```ts
import { env } from "@/lib/env";

/** Страницы, адрес которых может устареть: смена slug или уход предмета в архив. */
export const REDIRECTABLE = /^\/(item|category|era|maker|journal)\/[^/]+\/?$/;

const TTL_MS = 5 * 60_000;
/** После ошибки не долбим Supabase на каждом запросе — повтор через минуту. */
const RETRY_MS = 60_000;

type Row = { old_path: string; new_path: string };
export type RedirectMap = ReadonlyMap<string, string>;

export function lookupRedirect(map: RedirectMap, pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const target = map.get(path);
  return target && target !== path ? target : null;
}

export function createRedirectCache(fetchRows: () => Promise<Row[]>, ttlMs = TTL_MS) {
  let cached: { at: number; map: RedirectMap } | null = null;
  return async function get(now: number = Date.now()): Promise<RedirectMap> {
    if (cached && now - cached.at < ttlMs) return cached.map;
    try {
      const rows = await fetchRows();
      cached = { at: now, map: new Map(rows.map((r) => [r.old_path, r.new_path])) };
    } catch {
      // Supabase недоступен: сайт важнее редиректов — отдаём прошлый снимок.
      cached = { at: now - ttlMs + Math.min(RETRY_MS, ttlMs), map: cached?.map ?? new Map() };
    }
    return cached.map;
  };
}

async function fetchSlugRedirects(): Promise<Row[]> {
  const res = await fetch(`${env.supabaseUrl}/rest/v1/slug_redirects?select=old_path,new_path`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`slug_redirects: ${res.status}`);
  return (await res.json()) as Row[];
}

const getRedirects = createRedirectCache(fetchSlugRedirects);

export async function findRedirect(pathname: string): Promise<string | null> {
  return lookupRedirect(await getRedirects(), pathname);
}
```

- [ ] **Шаг 7. `proxy.ts`.** Сначала прочитать `01-app/03-api-reference/03-file-conventions/proxy.md`
  (runtime и matcher в Next 16). Затем в начале `proxy()`, после проверки `isSupabaseConfigured`:

```ts
  const { pathname } = request.nextUrl;
  if (REDIRECTABLE.test(pathname)) {
    const target = await findRedirect(pathname);
    if (!target) return NextResponse.next({ request });
    const url = request.nextUrl.clone(); // query (utm и т.п.) сохраняется
    url.pathname = target;
    return NextResponse.redirect(url, 308);
  }
```

  Сессия Supabase и гейт `/admin` остаются как были, но выполняются только для `/admin`.
  `matcher`: `["/admin/:path*", "/item/:slug", "/category/:slug", "/era/:slug", "/maker/:slug", "/journal/:slug"]`.
  Обновить JSDoc у `proxy`.

- [ ] **Шаг 8. E2E.** В конец `supabase/seed.fixtures.sql`:

```sql
-- e2e: старый адрес предмета → актуальный (smoke.spec.ts проверяет 308).
insert into slug_redirects (old_path, new_path)
select '/item/e2e-staryj-adres', '/item/' || slug
from items where status = 'in_stock' order by created_at desc limit 1;
```

  В `tests/e2e/smoke.spec.ts`:

```ts
test("old item address permanently redirects (308) to the current one", async ({ request }) => {
  const res = await request.get("/item/e2e-staryj-adres", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/item\/[a-z0-9-]+$/);
});
```

- [ ] **Шаг 9.** Затем по очереди:
  - `npx supabase db reset`;
  - `pnpm test`;
  - `pnpm build`;
  - `pnpm exec playwright test smoke.spec.ts --trace off` → PASS.

  Коммит: `feat(seo): 0018 — 308 со старых адресов при смене slug и архиве`.

---

### Задача 5 (0019): атомарное сохранение предмета

**Файлы:**
- Создать: `supabase/migrations/0019_save_item_rpc.sql`, `supabase/tests/database/save_item.test.sql`,
  `lib/admin/errors.ts`, `tests/unit/admin-errors.test.ts`.
- Изменить: `app/(admin)/admin/actions.ts` (`saveItem`, `setPrimaryImage`; `slugError` удалить).

**Интерфейсы (производит):**
- `save_item(p_id uuid, p_item jsonb, p_material_ids uuid[], p_technique_ids uuid[]) returns uuid`
- `set_primary_image(p_item_id uuid, p_image_id uuid) returns void`
- `itemSaveErrorMessage(code?: string | null): string`

- [ ] **Шаг 1. Падающий pgTAP** `supabase/tests/database/save_item.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email)
values ('00000000-0000-4000-8000-0000000000b1', 'pgtap-owner@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b1', 'owner')
  on conflict (id) do update set role = 'owner';
insert into materials (id, slug, name_ru) values
  ('30000000-0000-4000-8000-000000000001', 'pgtap-serebro', 'Серебро'),
  ('30000000-0000-4000-8000-000000000002', 'pgtap-bronza', 'Бронза');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}';

select isnt(
  save_item(null, '{"title_ru":"Тест","slug":"pgtap-save","status":"draft"}'::jsonb,
            array['30000000-0000-4000-8000-000000000001']::uuid[], '{}'::uuid[]),
  null, 'save_item создаёт предмет и возвращает id');
select is(
  (select count(*)::int from item_materials im join items i on i.id = im.item_id where i.slug = 'pgtap-save'),
  1, 'материалы привязаны при создании');

select lives_ok(format(
  $$select save_item(%L, '{"title_ru":"Тест 2","slug":"pgtap-save","status":"draft"}'::jsonb,
    array['30000000-0000-4000-8000-000000000002']::uuid[], '{}'::uuid[])$$,
  (select id from items where slug = 'pgtap-save')), 'save_item обновляет');
select results_eq(
  $$select m.slug from item_materials im
      join materials m on m.id = im.material_id
      join items i on i.id = im.item_id where i.slug = 'pgtap-save'$$,
  array['pgtap-bronza'], 'обновление заменяет материалы');

select throws_ok(format(
  $$select save_item(%L, '{"title_ru":"Сломано","slug":"pgtap-save","status":"draft"}'::jsonb,
    array['30000000-0000-4000-8000-0000000000ff']::uuid[], '{}'::uuid[])$$,
  (select id from items where slug = 'pgtap-save')), '23503', null, 'неизвестный материал валит вызов');
select is((select title_ru from items where slug = 'pgtap-save'), 'Тест 2',
  'неудачный вызов не изменил предмет (атомарность)');

reset role;
set local role anon;
select throws_ok(
  $$select save_item(null, '{"title_ru":"x","slug":"pgtap-anon"}'::jsonb, '{}'::uuid[], '{}'::uuid[])$$,
  '42501', null, 'anon не вызывает save_item');

select * from finish();
rollback;
```

- [ ] **Шаг 2.** `npx supabase test db` → FAIL.
- [ ] **Шаг 3. Миграция** `supabase/migrations/0019_save_item_rpc.sql`:

```sql
-- =====================================================================
-- Атомарное сохранение предмета из админки: поля + материалы + техники
-- одной транзакцией. Раньше это были 5 отдельных запросов — сбой посередине
-- оставлял предмет без материалов. security invoker: работает RLS (только
-- владелец/менеджер), даты статусов ставит триггер 0017.
-- =====================================================================
create or replace function save_item(
  p_id uuid,
  p_item jsonb,
  p_material_ids uuid[] default '{}',
  p_technique_ids uuid[] default '{}'
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_id is null then
    insert into items (
      title_ru, slug, subtitle_ru, description_ru, category_id, era_id, maker_id,
      condition, condition_note_ru, provenance_ru, year_made_text, year_made_from, year_made_to,
      length_mm, height_mm, width_mm, depth_mm, diameter_mm, weight_g,
      price, currency, price_on_request, status, is_featured, seo_title, seo_description, created_by
    ) values (
      p_item->>'title_ru', p_item->>'slug', p_item->>'subtitle_ru', p_item->>'description_ru',
      (p_item->>'category_id')::uuid, (p_item->>'era_id')::uuid, (p_item->>'maker_id')::uuid,
      (p_item->>'condition')::condition_grade, p_item->>'condition_note_ru', p_item->>'provenance_ru',
      p_item->>'year_made_text', (p_item->>'year_made_from')::int, (p_item->>'year_made_to')::int,
      (p_item->>'length_mm')::int, (p_item->>'height_mm')::int, (p_item->>'width_mm')::int,
      (p_item->>'depth_mm')::int, (p_item->>'diameter_mm')::int, (p_item->>'weight_g')::int,
      (p_item->>'price')::numeric, coalesce((p_item->>'currency')::currency, 'RUB'),
      coalesce((p_item->>'price_on_request')::boolean, false),
      coalesce((p_item->>'status')::item_status, 'draft'),
      coalesce((p_item->>'is_featured')::boolean, false),
      p_item->>'seo_title', p_item->>'seo_description', auth.uid()
    )
    returning id into v_id;
  else
    update items set
      title_ru = p_item->>'title_ru',
      slug = p_item->>'slug',
      subtitle_ru = p_item->>'subtitle_ru',
      description_ru = p_item->>'description_ru',
      category_id = (p_item->>'category_id')::uuid,
      era_id = (p_item->>'era_id')::uuid,
      maker_id = (p_item->>'maker_id')::uuid,
      condition = (p_item->>'condition')::condition_grade,
      condition_note_ru = p_item->>'condition_note_ru',
      provenance_ru = p_item->>'provenance_ru',
      year_made_text = p_item->>'year_made_text',
      year_made_from = (p_item->>'year_made_from')::int,
      year_made_to = (p_item->>'year_made_to')::int,
      length_mm = (p_item->>'length_mm')::int,
      height_mm = (p_item->>'height_mm')::int,
      width_mm = (p_item->>'width_mm')::int,
      depth_mm = (p_item->>'depth_mm')::int,
      diameter_mm = (p_item->>'diameter_mm')::int,
      weight_g = (p_item->>'weight_g')::int,
      price = (p_item->>'price')::numeric,
      currency = coalesce((p_item->>'currency')::currency, 'RUB'),
      price_on_request = coalesce((p_item->>'price_on_request')::boolean, false),
      status = coalesce((p_item->>'status')::item_status, 'draft'),
      is_featured = coalesce((p_item->>'is_featured')::boolean, false),
      seo_title = p_item->>'seo_title',
      seo_description = p_item->>'seo_description'
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'item % not found', p_id using errcode = 'P0002';
    end if;
  end if;

  delete from item_materials where item_id = v_id;
  insert into item_materials (item_id, material_id)
    select distinct v_id, m from unnest(coalesce(p_material_ids, '{}'::uuid[])) as m;
  delete from item_techniques where item_id = v_id;
  insert into item_techniques (item_id, technique_id)
    select distinct v_id, t from unnest(coalesce(p_technique_ids, '{}'::uuid[])) as t;

  return v_id;
end $$;
revoke execute on function save_item(uuid, jsonb, uuid[], uuid[]) from public, anon;
grant execute on function save_item(uuid, jsonb, uuid[], uuid[]) to authenticated;

-- Обложка: одним UPDATE вместо «снять у всех» + «поставить одной».
create or replace function set_primary_image(p_item_id uuid, p_image_id uuid)
returns void language sql security invoker set search_path = public as $$
  update item_images set is_primary = (id = p_image_id) where item_id = p_item_id;
$$;
revoke execute on function set_primary_image(uuid, uuid) from public, anon;
grant execute on function set_primary_image(uuid, uuid) to authenticated;
```

- [ ] **Шаг 4.** `npx supabase db reset && npx supabase test db` → PASS.
- [ ] **Шаг 5. Падающий юнит** `tests/unit/admin-errors.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { itemSaveErrorMessage } from "@/lib/admin/errors";

describe("itemSaveErrorMessage", () => {
  it("maps Postgres SQLSTATE to Russian messages", () => {
    expect(itemSaveErrorMessage("23505")).toMatch(/slug уже занят/);
    expect(itemSaveErrorMessage("23514")).toMatch(/по запросу/);
    expect(itemSaveErrorMessage("42501")).toBe("Нет доступа");
    expect(itemSaveErrorMessage(undefined)).toBe("Ошибка сохранения. Проверьте поля.");
  });
});
```

- [ ] **Шаг 6. Реализация.** `lib/admin/errors.ts`:

```ts
/** Текст ошибки сохранения предмета по SQLSTATE от Postgres/PostgREST. */
export function itemSaveErrorMessage(code?: string | null): string {
  switch (code) {
    case "23505":
      return "Такой slug уже занят — измените название или укажите свой slug.";
    case "23514":
      return "Цена «по запросу»: оставьте поле «Цена» пустым.";
    case "42501":
      return "Нет доступа";
    default:
      return "Ошибка сохранения. Проверьте поля.";
  }
}
```

  В `saveItem` после `const d = parsed.data;` всё до ревалидации заменить на:

```ts
  const supabase = await createClient();
  const { material_ids, technique_ids, ...itemFields } = d;
  const { data: savedId, error } = await supabase.rpc("save_item", {
    p_id: id,
    p_item: { ...itemFields, slug: d.slug || slugify(d.title_ru) },
    p_material_ids: material_ids,
    p_technique_ids: technique_ids,
  });
  if (error || !savedId) return { error: itemSaveErrorMessage(error?.code) };
  const itemId = savedId as string;

  await revalidateItem(supabase, itemId);
  if (!id) redirect(`/admin/items/${itemId}/edit`);
  return { ok: true };
```

  - `setPrimaryImage`: два update заменить на
    `await supabase.rpc("set_primary_image", { p_item_id: itemId, p_image_id: imageId });`.
  - `slugError` удалить. Импорт — `import { itemSaveErrorMessage } from "@/lib/admin/errors";`.

- [ ] **Шаг 7. Ручная проверка в браузере (Playwright, локальный стек).** Войти владельцем
  `owner@reliqua.test`. Создать черновик с двумя материалами, переименовать slug, сменить обложку,
  удалить черновик. Затем открыть опубликованный предмет: кнопки удаления нет, есть пояснение.
- [ ] **Шаг 8.** `pnpm lint && pnpm test && pnpm build`, коммит:
  `feat(admin): 0019 — сохранение предмета одной транзакцией (save_item), обложка одним UPDATE`.

---

### Задача 6 (0020): цена «по запросу» не хранится

**Файлы:**
- Создать: `supabase/migrations/0020_price_on_request.sql`,
  `supabase/tests/database/price_on_request.test.sql`.
- Изменить: `lib/validation/item.ts`, `tests/unit/validation.test.ts`, `components/admin/ItemForm.tsx`.

- [ ] **Шаг 1. Падающие тесты.**
  `supabase/tests/database/price_on_request.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into items (slug, title_ru, status, price, price_on_request)
values ('pgtap-price', 'С ценой', 'draft', 1000, false);

select throws_ok($$update items set price_on_request = true where slug = 'pgtap-price'$$,
  '23514', null, 'у предмета «по запросу» не может быть цены');
select lives_ok($$update items set price_on_request = true, price = null where slug = 'pgtap-price'$$,
  '«по запросу» без цены — можно');
select is((select count(*)::int from items where price_on_request and price is not null), 0,
  'в базе нет предметов «по запросу» с ценой');

select * from finish();
rollback;
```

  В `tests/unit/validation.test.ts`, внутри `describe("itemSchema")`:

```ts
  it("rejects a price on a «по запросу» item", () => {
    const r = itemSchema.safeParse({ title_ru: "Самовар", price: "1000", price_on_request: true });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["price"]);
  });

  it("accepts «по запросу» without a price", () => {
    expect(
      itemSchema.safeParse({ title_ru: "Самовар", price: "", price_on_request: true }).success,
    ).toBe(true);
  });
```

- [ ] **Шаг 2.** `npx supabase test db` и `pnpm test` → FAIL.
- [ ] **Шаг 3. Миграция** `supabase/migrations/0020_price_on_request.sql`:

```sql
-- =====================================================================
-- Цена «по запросу» не должна утекать. REST и search_items отдают колонку
-- price как есть, поэтому у таких предметов цены нет на уровне данных, а не
-- только в интерфейсе. Решение владельца (2026-12-06): все цены — «по запросу».
-- После этого search_items сам исключает их из price-фасета и сортировки
-- (там уже стоит `price is not null` / `nulls last`).
-- =====================================================================
update items set price = null where price_on_request and price is not null;

alter table items add constraint items_price_on_request_hides_price
  check (not price_on_request or price is null);
```

- [ ] **Шаг 4. Zod.** В `lib/validation/item.ts` к `z.object({...})` дописать:

```ts
  .refine((d) => !(d.price_on_request && d.price != null), {
    path: ["price"],
    message: "Цена «по запросу»: оставьте поле «Цена» пустым — иначе сумма станет видна через API.",
  });
```

  `ItemInput` остаётся `z.infer<typeof itemSchema>`.

- [ ] **Шаг 5. Форма.** В `components/admin/ItemForm.tsx`:
  - у новых предметов галочка «Цена по запросу» стоит по умолчанию:
    `defaultChecked={item ? item.price_on_request : true}`;
  - у поля «Цена» подсказка: «Оставьте пустым, если цена по запросу».
- [ ] **Шаг 6.** `npx supabase db reset && npx supabase test db && pnpm test && pnpm build` → PASS.
  Коммит: `feat(db): 0020 — у предметов «по запросу» цена не хранится`.

---

### Задача 7: правила витрины в админке

**Файлы:** `components/admin/ImageUploader.tsx:123`, `app/(admin)/admin/items/page.tsx:101`,
`app/(admin)/admin/inquiries/page.tsx`.

- [ ] **Шаг 1.** В обоих превью заменить `className="object-cover"` на `className="object-contain"`.
  Контейнеру превью вместо `bg-stone-100` поставить `bg-surface`. Правило §2.3 — предмет виден
  целиком, админка не исключение.
- [ ] **Шаг 2.** В `typeLabel` на странице заявок добавить `sourcing: "Подбор"`. Сейчас заявки
  консьержа показываются сырым `sourcing`.
- [ ] **Шаг 3.** `grep -rn "object-cover" components app`. Остаться должен только герой
  `app/(storefront)/page.tsx`: это атмосферное фото, не предмет.
- [ ] **Шаг 4.** `pnpm lint && pnpm build`, коммит:
  `fix(admin): превью фото без обрезки, подпись заявок «Подбор»`.

---

### Задача 8: документация, версия, ревью, push

- [ ] **CLAUDE.md:**
  - §4 — `scripts/`, `supabase/tests/`, `supabase/config.toml`, `lib/redirects.ts`, `lib/admin/`;
  - §5 — `items.archived_at`, `slug_redirects`, правило «по запросу ⇒ цены нет»;
  - §6 — строки 0017–0020;
  - §8 — 308 со старых адресов через `proxy.ts`;
  - §10 — удаляются только черновики, опубликованное уходит в «Архив»;
  - §11 — `NEXT_PUBLIC_SUPABASE_STORAGE_URL`, `E2E_ALLOW_REMOTE`;
  - §12 — `npx supabase start / db reset / test db`, `pnpm fixtures:dump`, e2e только против
    локального стека;
  - §13 — локальная разработка через config.toml (bucket создаётся сам), владелец
    `owner@reliqua.test`;
  - история [0.13.0], `Текущая версия`.
- [ ] `package.json` → `"version": "0.13.0"`.
- [ ] Ревью диффа фазы: `reliqua-guardian`, `ecc:database-reviewer` (0017–0020),
  `ecc:security-reviewer` (proxy, RPC, RLS, guard). Замечания разобрать по `receiving-code-review`.
- [ ] Финальные проверки:
  - `pnpm lint && pnpm test && pnpm build`;
  - `npx supabase db reset && npx supabase test db`;
  - `pnpm exec playwright test smoke.spec.ts a11y.spec.ts forms.spec.ts cro.spec.ts --trace off`.
- [ ] Push в `claude/festive-gauss-isjsci`. CI на GitHub зелёный: в нём pgTAP и e2e на локальном Supabase.

## Выкатка в прод (только после «да» владельца, по шагам)

1. Read-only проверка через MCP `execute_sql`, два запроса:
   - сколько предметов «по запросу» с ценой — их цену 0020 обнулит;
   - сколько публичных предметов без `published_at`.
2. MCP `apply_migration` по порядку: `items_lifecycle` (0017), `slug_redirects` (0018),
   `save_item_rpc` (0019), `price_on_request` (0020). Перед 0020 — отдельное «да» на обнуление цены.
3. MCP `get_advisors` (security + performance) — новых предупреждений нет.
4. Только после этого — мерж ветки в `main` (решение владельца). Новый `saveItem` вызывает
   RPC `save_item`, и без миграции 0019 админка не сохранит предмет. Новый `proxy.ts` без таблицы
   0018 просто не редиректит.
5. Отдельный вопрос владельцу (Фаза 2): переводить ли в «по запросу» предметы, у которых сейчас
   публичная цена.
