# Фаза 2 (0.14.0) — запуск на reliqua.ru: план реализации

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** довести витрину до запуска на reliqua.ru: честные 404 и robots, ревалидация и IndexNow для
Яндекса, честные отзывы и контакты, аналитика только по согласию с целями и атрибуцией заявок, лист
ожидания для предметов «В резерве».

**Architecture:** Next.js 16 App Router поверх Supabase (RLS-first). Новая логика — чистые функции в
`lib/**` с юнит-тестами (Vitest), тонкие обёртки в route handlers / server actions / клиентских
компонентах. Схема БД меняется только новыми миграциями `0021`–`0023` с pgTAP-тестами; в боевую БД
их применяет контроллер через MCP `apply_migration` (не исполнители).

**Tech Stack:** Next.js 16.2.9, React 19.2, TypeScript 5, Tailwind 4, Supabase (`@supabase/ssr`),
Zod 4, Vitest 4 + jsdom, Playwright 1.61 + axe, pgTAP, pnpm.

## Global Constraints

- Язык интерфейса и всех пользовательских текстов — русский.
- CLAUDE.md §2 обязателен: фото предметов только `object-contain` на `bg-surface`; проданное не удаляем;
  никаких выдуманных фактов (контакты, отзывы, регалии); никаких обещаний доставки/страхования/упаковки;
  цена «по запросу» не утекает; слово «магазин»/«интернет-магазин» в интерфейсе и мета не используем.
- Next.js 16 отличается от памяти: перед кодом читать нужный гайд в `node_modules/next/dist/docs/`
  (для этой фазы: `03-file-conventions/loading.md`, `not-found.md`, `04-functions/after.md`,
  `02-guides/streaming.md`, route handlers, `next.config` headers/redirects).
- Новых npm-зависимостей не добавлять.
- Репозиторий публичный: в коммитах нет секретов, ПДн, цен предметов.
- Юридические тексты (`oferta`, `politika-konfidencialnosti`) по смыслу не меняем; допускается только
  безопасный рендер полей (`?? "—"`), если поле стало nullable.
- Миграции: только новые файлы `supabase/migrations/0021_…`–`0023_…`; RLS-first; pgTAP в
  `supabase/tests/database/`. Исполнители **никогда** не применяют миграции к боевой БД.
- Проверки перед каждым коммитом задачи: `pnpm lint`, `pnpm test`, `pnpm build`; при правках БД —
  `npx supabase db reset && npx supabase test db`; при правках вёрстки — `pnpm test:e2e` (только против
  локального стека; guard в `tests/e2e/global-setup.ts`).
- Счётчик Яндекс Метрики: `114910294`. Цели Метрики (идентификаторы): `lead_cart`, `lead_offer`,
  `lead_media`, `lead_sell`, `lead_sourcing`, `lead_waitlist`, `subscribe`, `phone_click`,
  `email_click`, `messenger_click`.
- Аналитика и атрибуция работают только при согласии «Принять все» и только на боевом хосте.
- Сообщения коммитов на русском, в конце — строки атрибуции из системного напоминания сессии.

## Карта файлов

| Файл | Ответственность | Задача |
|---|---|---|
| `lib/safe-next-path.ts` | безопасный адрес возврата после входа | 1 |
| `components/ui/PageSpinner.tsx`, `app/(storefront)/{catalog,search}/loading.tsx` | индикатор загрузки только там, где нет 404 | 2 |
| `lib/seo/robots.ts`, `app/robots.txt/route.ts` | robots.txt с Clean-param; noindex для `*.vercel.app` | 3 |
| `lib/revalidate/webhook.ts`, `app/api/revalidate/route.ts` | ревалидация по DB-webhook Supabase | 4 |
| `lib/indexnow.ts`, `app/indexnow-key.txt/route.ts` | пинг IndexNow (Яндекс) после изменений | 5 |
| `supabase/migrations/0021_testimonials_verified.sql` | источник и проверка отзывов | 6 |
| `app/(admin)/admin/testimonials/*`, `components/admin/TestimonialEditor.tsx`, `lib/validation/testimonial.ts` | редактор отзывов | 7 |
| `lib/site.ts`, `scripts/check-launch.mjs` | контакты без заглушек, проверка готовности к запуску | 8 |
| `lib/consent.ts`, `components/analytics/Analytics.tsx`, `CookieBanner.tsx` | аналитика только по согласию | 9 |
| `lib/analytics.ts`, `components/analytics/TrackedLink.tsx` | цели Метрики | 10 |
| `supabase/migrations/0022_attribution.sql`, `lib/attribution.ts`, `components/analytics/AttributionCapture.tsx` | first-touch атрибуция заявок | 11 |
| `supabase/migrations/0023_inquiry_waitlist.sql`, `components/item/WaitlistForm.tsx` | лист ожидания для «В резерве» | 12 |
| `CLAUDE.md`, `package.json`, `supabase/seed.test.sql`, визуальные снимки | документация и снимок витрины | 13 |

---

### Task 1: Вход — `next` только на этот же сайт (F8)

Сейчас `safeNextPath` (`lib/utils.ts:25-31`) проверяет префиксы строки. `useSearchParams` декодирует
`?next=/%09/evil.com` в `"/\t/evil.com"`, а браузерный парсер URL выбрасывает табы/переводы строк →
`//evil.com` → уход на чужой сайт. Ещё одна дыра: `"/.//evil.com"` нормализуется в путь `//evil.com`.

**Files:**
- Create: `lib/safe-next-path.ts`
- Modify: `lib/utils.ts` (удалить `safeNextPath`, строки 25-31), `app/(auth)/login/LoginForm.tsx:7`
- Test: `tests/unit/next-path.test.ts`

**Interfaces:**
- Produces: `safeNextPath(next: string | null | undefined): string`, `DEFAULT_NEXT = "/admin"` из
  `@/lib/safe-next-path` (модуль без импортов — чтобы `/login` не тянул `lib/utils`).

- [ ] **Step 1: Переписать тест** — `tests/unit/next-path.test.ts` целиком:

```ts
import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-next-path";

describe("safeNextPath", () => {
  it("пропускает внутренний путь с query и hash", () => {
    expect(safeNextPath("/admin/items?x=1")).toBe("/admin/items?x=1");
    expect(safeNextPath("/admin/items#top")).toBe("/admin/items#top");
  });

  it("пустое значение → /admin", () => {
    expect(safeNextPath(null)).toBe("/admin");
    expect(safeNextPath(undefined)).toBe("/admin");
    expect(safeNextPath("")).toBe("/admin");
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "evil.com",
    "javascript:alert(1)",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "\t//evil.com",
    "/.//evil.com",
    "/\\/evil.com",
  ])("уводит чужой адрес %j на /admin", (bad) => {
    expect(safeNextPath(bad)).toBe("/admin");
  });

  it("результат всегда путь этого сайта", () => {
    for (const v of ["/%09/evil.com", "/a/../b", "/admin/../../x"]) {
      const out = safeNextPath(v);
      expect(out.startsWith("/")).toBe(true);
      expect(out.startsWith("//")).toBe(false);
    }
  });
});
```

- [ ] **Step 2: Запустить — должен упасть:** `pnpm vitest run tests/unit/next-path.test.ts`
  Expected: FAIL «Failed to resolve import "@/lib/safe-next-path"».

- [ ] **Step 3: Реализация** — `lib/safe-next-path.ts`:

```ts
/** Адрес возврата после входа. Модуль без импортов: его тянет страница /login. */
export const DEFAULT_NEXT = "/admin";

// Фиктивный origin: разбираем `next` так же, как это сделает браузер при router.push.
const BASE = "https://reliqua.invalid";

/**
 * Только путь на этом же сайте, иначе /admin. Строковых проверок префикса мало:
 * парсер URL выбрасывает \t \n \r ("/\t/evil.com" → "//evil.com") и нормализует
 * точки ("/.//evil.com" → путь "//evil.com"), поэтому проверяем результат разбора.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return DEFAULT_NEXT;
  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return DEFAULT_NEXT;
  }
  if (url.origin !== BASE) return DEFAULT_NEXT;
  const path = url.pathname + url.search + url.hash;
  if (path.startsWith("//") || path.startsWith("/\\")) return DEFAULT_NEXT;
  return path;
}
```

- [ ] **Step 4:** удалить `safeNextPath` и его JSDoc из `lib/utils.ts`; в `LoginForm.tsx` заменить импорт
  на `import { safeNextPath } from "@/lib/safe-next-path";`. Проверить `grep -rn safeNextPath app lib tests`
  — других использований нет.
- [ ] **Step 5:** `pnpm vitest run tests/unit/next-path.test.ts` → PASS; `pnpm lint && pnpm build` → ок.
- [ ] **Step 6: Commit** — `git add lib/safe-next-path.ts lib/utils.ts app/(auth)/login/LoginForm.tsx tests/unit/next-path.test.ts`,
  сообщение «fix(login): адрес возврата только на этот сайт (табы, точки, обратный слэш)».

---

### Task 2: Настоящий 404 для несуществующих адресов

Корневой `app/loading.tsx` оборачивает каждую страницу в Suspense: ответ начинает стримиться со статусом
200 до того, как `[slug]`-страница вызовет `notFound()`. Итог в проде: `/item/<нет такого>` → HTTP 200 и
два мета robots (`index, follow` + `noindex`) — soft-404 для Яндекса
(`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md:105-122`).
Решение: убрать корневой `loading.tsx`, оставить индикатор только в динамических `catalog` и `search`
(они не отдают 404); в `generateMetadata` пяти `[slug]`-страниц для отсутствующей записи явно ставить
`robots: { index: false, follow: false }`.

**Files:**
- Delete: `app/loading.tsx`
- Create: `components/ui/PageSpinner.tsx`, `app/(storefront)/catalog/loading.tsx`, `app/(storefront)/search/loading.tsx`
- Modify: `generateMetadata` в `app/(storefront)/item/[slug]/page.tsx` (ветка «не найден», ~стр. 43),
  `category/[slug]/page.tsx`, `era/[slug]/page.tsx`, `maker/[slug]/page.tsx`, `journal/[slug]/page.tsx`;
  комментарий в `proxy.ts:7-9`
- Test: `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `PageSpinner()` — именованный экспорт из `@/components/ui/PageSpinner`.

- [ ] **Step 1: e2e-тест** — добавить в `tests/e2e/smoke.spec.ts`:

```ts
for (const path of [
  "/item/net-takogo-predmeta-e2e",
  "/category/net-takogo-razdela-e2e",
  "/era/net-takoy-epohi-e2e",
  "/maker/net-takogo-mastera-e2e",
  "/journal/net-takoy-stati-e2e",
]) {
  test(`несуществующий ${path} → 404 и noindex`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
    expect(robots.some((c) => c.includes("noindex"))).toBe(true);
    expect(robots.some((c) => /(^|,)\s*index\b/.test(c))).toBe(false);
  });
}
```

- [ ] **Step 2:** `pnpm build && pnpm test:e2e -- --trace off -g "404 и noindex"` → FAIL (статус 200).
- [ ] **Step 3:** `components/ui/PageSpinner.tsx`:

```tsx
export function PageSpinner() {
  return (
    <div className="flex min-h-[60vh] flex-1 items-center justify-center" aria-label="Загрузка">
      <span className="size-7 animate-spin rounded-full border-2 border-line border-t-accent" />
    </div>
  );
}
```

  `app/(storefront)/catalog/loading.tsx` и `app/(storefront)/search/loading.tsx` — одинаково:

```tsx
import { PageSpinner } from "@/components/ui/PageSpinner";

export default function Loading() {
  return <PageSpinner />;
}
```

  Удалить `app/loading.tsx`.
- [ ] **Step 4:** в каждой из пяти `[slug]`-страниц ветка «записи нет» в `generateMetadata` возвращает
  существующий `title` плюс `robots: { index: false, follow: false }`. Пример для предмета:

```ts
if (!item) return { title: "Предмет не найден", robots: { index: false, follow: false } };
```

  Убедиться, что в цепочке layout → page `[slug]` нет других `<Suspense>`/`loading.tsx` выше вызова
  `notFound()` (`grep -rn "Suspense\|loading.tsx" app/(storefront)`); если найдётся — описать в отчёте.
- [ ] **Step 5:** в `proxy.ts:7-9` поправить комментарий: редиректы остаются в proxy (308 до рендера,
  кеш), корневого `loading.tsx` больше нет.
- [ ] **Step 6:** `pnpm build && pnpm test:e2e -- --trace off` → все зелёные (новые 5 тестов + прежние).
  Ручная проверка на `pnpm start`: `curl -s -o /dev/null -w '%{http_code}' localhost:3000/item/x` → `404`;
  `/catalog` → `200`.
- [ ] **Step 7: Commit** «fix(seo): несуществующие адреса отвечают 404 с noindex, а не 200».

---

### Task 3: robots.txt с Clean-param; noindex для `*.vercel.app`

`MetadataRoute.Robots` не умеет `Clean-param` (Яндекс), поэтому robots.txt отдаёт route handler.
Когда у сайта есть свой домен, копии на `*.vercel.app` получают заголовок `X-Robots-Tag: noindex`.

**Files:**
- Create: `lib/seo/robots.ts`, `app/robots.txt/route.ts`
- Delete: `app/robots.ts`
- Modify: `next.config.ts` (добавить `headers()`)
- Test: `tests/unit/robots.test.ts`; `tests/e2e/smoke.spec.ts` (существующая проверка robots — обновить ожидания)

**Interfaces:**
- Produces: `buildRobotsTxt(siteUrl: string): string`;
  `vercelNoindexHeaders(siteUrl: string): Array<{ source: string; has: { type: "host"; value: string }[]; headers: { key: string; value: string }[] }>`.

- [ ] **Step 1: Тест** — `tests/unit/robots.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildRobotsTxt, vercelNoindexHeaders } from "@/lib/seo/robots";

describe("buildRobotsTxt", () => {
  const txt = buildRobotsTxt("https://reliqua.ru/");

  it("закрывает служебные разделы", () => {
    for (const p of ["/admin", "/api", "/cart", "/login"]) {
      expect(txt).toContain(`Disallow: ${p}\n`);
    }
  });

  it("склеивает метки рекламы и сортировку каталога для Яндекса", () => {
    expect(txt).toContain(
      "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&fbclid&_openstat&from\n",
    );
    expect(txt).toContain("Clean-param: sort /catalog\n");
  });

  it("указывает sitemap без двойного слэша", () => {
    expect(txt).toContain("Sitemap: https://reliqua.ru/sitemap.xml\n");
  });
});

describe("vercelNoindexHeaders", () => {
  it("свой домен → noindex для *.vercel.app", () => {
    const rules = vercelNoindexHeaders("https://reliqua.ru");
    expect(rules).toHaveLength(1);
    expect(rules[0].has[0].value).toBe(".*\\.vercel\\.app");
    expect(rules[0].headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
  });

  it("сайт ещё на vercel.app или локально → без правила", () => {
    expect(vercelNoindexHeaders("https://antik-one.vercel.app")).toEqual([]);
    expect(vercelNoindexHeaders("http://localhost:3000")).toEqual([]);
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/robots.test.ts` → FAIL (нет модуля).
- [ ] **Step 3:** `lib/seo/robots.ts` (без импортов — его читает `next.config.ts`):

```ts
/** robots.txt: Clean-param понимает только Яндекс, остальные роботы строку игнорируют. */
export function buildRobotsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, "");
  return [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /api",
    "Disallow: /cart",
    "Disallow: /login",
    "Allow: /",
    "",
    "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&fbclid&_openstat&from",
    "Clean-param: sort /catalog",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

/** Копии сайта на *.vercel.app не индексируем, когда у сайта есть свой домен. */
export function vercelNoindexHeaders(siteUrl: string) {
  const host = new URL(siteUrl).hostname;
  if (host.endsWith(".vercel.app") || host === "localhost" || host === "127.0.0.1") return [];
  return [
    {
      source: "/:path*",
      has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }],
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    },
  ];
}
```

  `app/robots.txt/route.ts`:

```ts
import { env } from "@/lib/env";
import { buildRobotsTxt } from "@/lib/seo/robots";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildRobotsTxt(env.siteUrl), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
```

  Удалить `app/robots.ts`. В `next.config.ts` добавить (относительные импорты — алиас `@/` в конфиге
  не гарантирован):

```ts
import { env } from "./lib/env";
import { vercelNoindexHeaders } from "./lib/seo/robots";
// …внутри nextConfig:
  async headers() {
    return vercelNoindexHeaders(env.siteUrl);
  },
```

- [ ] **Step 4:** обновить проверку robots в `tests/e2e/smoke.spec.ts`: ответ `/robots.txt` 200,
  `content-type` содержит `text/plain`, текст содержит `Clean-param:` и `Sitemap:`.
- [ ] **Step 5:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` → зелёные.
- [ ] **Step 6: Commit** «feat(seo): robots.txt с Clean-param для Яндекса, noindex для копий на vercel.app».

---

### Task 4: Ревалидация по DB-webhook Supabase

Сейчас `app/api/revalidate/route.ts` ждёт `{secret, slug}` в теле, а Supabase шлёт
`{type, table, schema, record, old_record}`; секрет берётся из тела или query (утекает в логи) и
сравнивается не за постоянное время.

**Files:**
- Create: `lib/revalidate/webhook.ts`
- Modify: `app/api/revalidate/route.ts` (целиком)
- Test: `tests/unit/revalidate-webhook.test.ts`

**Interfaces:**
- Produces: `webhookSchema` (Zod), `type DbWebhook = z.infer<typeof webhookSchema>`,
  `pathsForWebhook(p: DbWebhook): string[]` (пути с `[slug]` — шаблоны для `revalidatePath(p, "page")`),
  `secretsEqual(a: string, b: string): boolean`. Задача 5 добавит в route вызов `pingIndexNow`.

- [ ] **Step 1: Тест** — `tests/unit/revalidate-webhook.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pathsForWebhook, secretsEqual, webhookSchema } from "@/lib/revalidate/webhook";

const upd = (table: string, record: object | null, old_record: object | null = null) =>
  webhookSchema.parse({ type: "UPDATE", table, schema: "public", record, old_record });

describe("pathsForWebhook", () => {
  it("предмет: главная, каталог, sitemap, лендинги и оба адреса при смене slug", () => {
    const paths = pathsForWebhook(upd("items", { slug: "novyj" }, { slug: "staryj" }));
    expect(paths).toEqual(
      expect.arrayContaining([
        "/", "/catalog", "/sitemap.xml",
        "/item/novyj", "/item/staryj",
        "/category/[slug]", "/era/[slug]", "/maker/[slug]",
      ]),
    );
  });

  it("статья журнала: /journal и её адрес", () => {
    expect(pathsForWebhook(upd("journal_posts", { slug: "kak" }))).toEqual(
      expect.arrayContaining(["/journal", "/journal/kak"]),
    );
  });

  it("удаление: адрес берётся из old_record", () => {
    const p = webhookSchema.parse({ type: "DELETE", table: "makers", record: null, old_record: { slug: "meissen" } });
    expect(pathsForWebhook(p)).toEqual(expect.arrayContaining(["/maker/meissen", "/brands"]));
  });

  it("неизвестная таблица и мусорный slug ничего не ревалидируют", () => {
    expect(pathsForWebhook(upd("inquiries", { slug: "x" }))).toEqual([]);
    expect(pathsForWebhook(upd("items", { slug: "../admin" }))).not.toContain("/item/../admin");
  });
});

describe("secretsEqual", () => {
  it("сравнивает строки", () => {
    expect(secretsEqual("abc", "abc")).toBe(true);
    expect(secretsEqual("abc", "abd")).toBe(false);
    expect(secretsEqual("abc", "abcd")).toBe(false);
    expect(secretsEqual("", "")).toBe(false);
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/revalidate-webhook.test.ts` → FAIL.
- [ ] **Step 3:** `lib/revalidate/webhook.ts`:

```ts
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

const row = z.record(z.string(), z.unknown()).nullable();

export const webhookSchema = z.object({
  type: z.enum(["INSERT", "UPDATE", "DELETE"]),
  table: z.string(),
  schema: z.string().optional(),
  record: row,
  old_record: row,
});
export type DbWebhook = z.infer<typeof webhookSchema>;

const PREFIX: Record<string, string> = {
  items: "/item/",
  categories: "/category/",
  eras: "/era/",
  makers: "/maker/",
  journal_posts: "/journal/",
};
const EXTRA: Record<string, string[]> = {
  items: ["/category/[slug]", "/era/[slug]", "/maker/[slug]"],
  makers: ["/brands"],
  journal_posts: ["/journal"],
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Какие страницы устарели после изменения строки. Шаблоны с [slug] — для revalidatePath(p, "page"). */
export function pathsForWebhook(p: DbWebhook): string[] {
  const prefix = PREFIX[p.table];
  if (!prefix) return [];
  const slugs = new Set<string>();
  for (const r of [p.record, p.old_record]) {
    const s = r?.slug;
    if (typeof s === "string" && SLUG.test(s)) slugs.add(s);
  }
  return ["/", "/catalog", "/sitemap.xml", ...(EXTRA[p.table] ?? []), ...[...slugs].map((s) => prefix + s)];
}

/** Сравнение секрета за постоянное время. Пустой секрет никогда не совпадает. */
export function secretsEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
```

  `app/api/revalidate/route.ts` целиком:

```ts
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { pathsForWebhook, secretsEqual, webhookSchema } from "@/lib/revalidate/webhook";

/**
 * Supabase Database Webhook → ревалидация витрины. Секрет — в заголовке
 * `x-revalidate-secret` (не в URL: query попадает в логи).
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret") ?? "";
  if (!secretsEqual(secret, env.revalidateSecret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = webhookSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad payload" }, { status: 400 });

  const paths = pathsForWebhook(parsed.data);
  for (const p of paths) {
    if (p.includes("[")) revalidatePath(p, "page");
    else revalidatePath(p);
  }
  return NextResponse.json({ revalidated: paths.length });
}
```

- [ ] **Step 4:** `pnpm test && pnpm lint && pnpm build` → зелёные. Ручная проверка на `pnpm start` с
  `REVALIDATE_SECRET=t`: без заголовка → 401; с заголовком и `{"type":"UPDATE","table":"items","record":{"slug":"a"},"old_record":null}` → 200 `{"revalidated":7}`.
- [ ] **Step 5: Commit** «feat(revalidate): принимает DB-webhook Supabase, секрет в заголовке».

---

### Task 5: IndexNow — Яндекс узнаёт об изменениях сразу

**Files:**
- Create: `lib/indexnow.ts`, `app/indexnow-key.txt/route.ts`
- Modify: `app/(admin)/admin/actions.ts` (`revalidatePublic`, ~стр. 26; ревалидация справочников в
  `updateTaxonomyTerm`, ~стр. 349), `app/api/revalidate/route.ts` (из задачи 4), `.env.example`
- Test: `tests/unit/indexnow.test.ts`

**Interfaces:**
- Consumes: `pathsForWebhook` (задача 4).
- Produces: `indexNowEnabled(siteUrl: string, key: string | undefined, vercelEnv: string | undefined): boolean`,
  `indexNowPayload(siteUrl: string, key: string, paths: string[]): { host: string; key: string; keyLocation: string; urlList: string[] }`,
  `pingIndexNow(paths: string[]): Promise<void>` (никогда не бросает).

- [ ] **Step 1: Тест** — `tests/unit/indexnow.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { indexNowEnabled, indexNowPayload } from "@/lib/indexnow";

describe("indexNowEnabled", () => {
  const key = "a1b2c3d4e5f6a7b8";
  it("только прод, https, свой домен и валидный ключ", () => {
    expect(indexNowEnabled("https://reliqua.ru", key, "production")).toBe(true);
    expect(indexNowEnabled("https://reliqua.ru", key, "preview")).toBe(false);
    expect(indexNowEnabled("https://antik-one.vercel.app", key, "production")).toBe(false);
    expect(indexNowEnabled("http://localhost:3000", key, "production")).toBe(false);
    expect(indexNowEnabled("https://reliqua.ru", undefined, "production")).toBe(false);
    expect(indexNowEnabled("https://reliqua.ru", "short", "production")).toBe(false);
  });
});

describe("indexNowPayload", () => {
  it("абсолютные адреса без дублей и ключ на этом хосте", () => {
    expect(indexNowPayload("https://reliqua.ru/", "a1b2c3d4e5f6a7b8", ["/item/a", "/item/a", "/catalog"])).toEqual({
      host: "reliqua.ru",
      key: "a1b2c3d4e5f6a7b8",
      keyLocation: "https://reliqua.ru/indexnow-key.txt",
      urlList: ["https://reliqua.ru/item/a", "https://reliqua.ru/catalog"],
    });
  });

  it("шаблоны [slug] и sitemap не отправляются", () => {
    const p = indexNowPayload("https://reliqua.ru", "a1b2c3d4e5f6a7b8", ["/category/[slug]", "/sitemap.xml", "/"]);
    expect(p.urlList).toEqual(["https://reliqua.ru/"]);
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/indexnow.test.ts` → FAIL.
- [ ] **Step 3:** `lib/indexnow.ts`:

```ts
import { env } from "@/lib/env";

const ENDPOINT = "https://yandex.com/indexnow";
const KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

export function indexNowEnabled(siteUrl: string, key: string | undefined, vercelEnv: string | undefined): boolean {
  if (!key || !KEY_RE.test(key) || vercelEnv !== "production") return false;
  const url = new URL(siteUrl);
  return url.protocol === "https:" && !url.hostname.endsWith(".vercel.app") && url.hostname !== "localhost";
}

export function indexNowPayload(siteUrl: string, key: string, paths: string[]) {
  const origin = new URL(siteUrl).origin;
  const urlList = [...new Set(paths.filter((p) => !p.includes("[") && p !== "/sitemap.xml"))].map(
    (p) => origin + p,
  );
  return { host: new URL(siteUrl).host, key, keyLocation: `${origin}/indexnow-key.txt`, urlList };
}

/** Сообщить Яндексу об изменённых страницах. Вызывать через after(); ошибки только в лог. */
export async function pingIndexNow(paths: string[]): Promise<void> {
  const key = process.env.INDEXNOW_KEY;
  if (!indexNowEnabled(env.siteUrl, key, process.env.VERCEL_ENV)) return;
  const payload = indexNowPayload(env.siteUrl, key as string, paths);
  if (payload.urlList.length === 0) return;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn("[indexnow]", res.status);
  } catch (e) {
    console.warn("[indexnow]", e instanceof Error ? e.message : e);
  }
}
```

  `app/indexnow-key.txt/route.ts`:

```ts
export const dynamic = "force-static";

export function GET() {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
```

- [ ] **Step 4:** подключить через `after` из `next/server` (прочитать
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/after.md`):
  - `app/api/revalidate/route.ts` — после цикла `revalidatePath`: `after(() => pingIndexNow(paths));`
  - `app/(admin)/admin/actions.ts`, `revalidatePublic(slug?)` — после ревалидации:
    `after(() => pingIndexNow(["/", "/catalog", ...(slug ? [`/item/${slug}`] : [])]));`
  - `updateTaxonomyTerm` — после ревалидации: путь изменённого лендинга
    (`/category/` | `/era/` | `/maker/` + slug; для материалов и техник — только `/catalog`).
- [ ] **Step 5:** `.env.example` — строка `INDEXNOW_KEY=` с комментарием «ключ IndexNow (публичный по
  протоколу, отдаётся на /indexnow-key.txt); без него пинг выключен».
- [ ] **Step 6:** `pnpm test && pnpm lint && pnpm build` → зелёные.
- [ ] **Step 7: Commit** «feat(seo): IndexNow — пинг Яндекса после изменений витрины».

---

### Task 6: Честные отзывы — источник, проверка, рейтинг от 5 проверенных

В проде все 10 отзывов уже сняты с публикации (решение владельца 2026-12-06). Звёзды в поиске теперь
появятся только при ≥5 опубликованных **проверенных** отзывах.

**Files:**
- Create: `supabase/migrations/0021_testimonials_verified.sql`, `supabase/tests/database/testimonials.test.sql`
- Modify: `lib/queries/content.ts` (`Testimonial` стр. 6-12, `listTestimonials` 28-38, `getTestimonialStats` 41-58),
  `lib/seo/jsonld.ts:129-140`, `components/marketing/Testimonials.tsx`
- Test: `tests/unit/jsonld.test.ts`

**Interfaces:**
- Produces: колонки `testimonials.source text`, `testimonials.source_url text`,
  `testimonials.is_verified boolean not null default false`; `MIN_REVIEWS_FOR_RATING = 5` из
  `@/lib/seo/jsonld`; `Testimonial` получает `source: string | null`, `source_url: string | null`.

- [ ] **Step 1: pgTAP** — `supabase/tests/database/testimonials.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select has_column('testimonials', 'is_verified', 'есть признак проверки');

insert into testimonials (author_name, text_ru, rating)
values ('Тест', 'Отзыв для проверки значения по умолчанию', 5);
select is(
  (select is_verified from testimonials where author_name = 'Тест'),
  false, 'новый отзыв не проверен по умолчанию'
);

select throws_ok(
  $$insert into testimonials (author_name, text_ru, rating) values ('Т', 'текст', 6)$$,
  '23514', null, 'оценка вне 1–5 отклоняется'
);
select throws_ok(
  $$insert into testimonials (author_name, text_ru, source_url) values ('Т', 'текст', 'http://x.ru')$$,
  '23514', null, 'ссылка на источник только https'
);

set local role anon;
select is(
  (select count(*)::int from testimonials where is_published = false),
  0, 'аноним не видит снятые с публикации'
);

select * from finish();
rollback;
```

- [ ] **Step 2:** `npx supabase test db` → FAIL (нет колонки).
- [ ] **Step 3:** `supabase/migrations/0021_testimonials_verified.sql`:

```sql
-- =====================================================================
-- Честные отзывы: источник и признак проверки. В рейтинг (aggregateRating)
-- идут только опубликованные и проверенные; сами звёзды — от 5 таких отзывов.
-- =====================================================================
alter table testimonials
  add column source text check (source is null or char_length(source) <= 80),
  add column source_url text check (source_url is null or source_url ~ '^https://'),
  add column is_verified boolean not null default false,
  add constraint testimonials_rating_range check (rating between 1 and 5);

comment on column testimonials.is_verified is
  'Отзыв сверен с источником (Яндекс Карты, Авито, переписка). Только такие идут в рейтинг.';
```

- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS (все файлы).
- [ ] **Step 5: Юнит-тест** — в `tests/unit/jsonld.test.ts` добавить:

```ts
import { MIN_REVIEWS_FOR_RATING } from "@/lib/seo/jsonld";

it("рейтинг появляется только от MIN_REVIEWS_FOR_RATING отзывов", () => {
  expect(MIN_REVIEWS_FOR_RATING).toBe(5);
  expect(buildOrganizationJsonLd({ ratingValue: 5, reviewCount: 4 }).aggregateRating).toBeUndefined();
  expect(buildOrganizationJsonLd({ ratingValue: 4.8, reviewCount: 5 }).aggregateRating).toMatchObject({
    ratingValue: 4.8,
    reviewCount: 5,
  });
});
```

  (если `buildOrganizationJsonLd` возвращает тип без `aggregateRating` — привести к `Record<string, unknown>`.)
- [ ] **Step 6:** реализация:
  - `lib/seo/jsonld.ts`: `export const MIN_REVIEWS_FOR_RATING = 5;` условие
    `rating && rating.reviewCount > 0` → `rating && rating.reviewCount >= MIN_REVIEWS_FOR_RATING`.
  - `lib/queries/content.ts`: `getTestimonialStats` добавляет `.eq("is_verified", true)`;
    `listTestimonials` выбирает ещё `source, source_url`; интерфейс `Testimonial` — новые поля.
  - `components/marketing/Testimonials.tsx`: под автором, если `source` задан, — строка
    «Источник: {source}» (`text-xs text-faint`); при `source_url` — ссылка
    `rel="nofollow noopener noreferrer" target="_blank"`.
- [ ] **Step 7:** `pnpm test && pnpm lint && pnpm build` → зелёные.
- [ ] **Step 8: Commit** «feat(content): честные отзывы — источник, проверка, рейтинг от 5 проверенных».

---

### Task 7: Редактор отзывов в админке

**Files:**
- Create: `lib/validation/testimonial.ts`, `app/(admin)/admin/testimonials/page.tsx`,
  `components/admin/TestimonialEditor.tsx`, `components/admin/AddTestimonialForm.tsx`
- Modify: `app/(admin)/admin/actions.ts` (новые actions рядом с таксономией), `lib/queries/admin.ts`
  (`listAdminTestimonials`), `components/admin/AdminNav.tsx:6-11`
- Test: `tests/unit/testimonial-validation.test.ts`

**Interfaces:**
- Consumes: колонки из задачи 6.
- Produces: `testimonialSchema` (Zod) и `type TestimonialInput`; actions
  `createTestimonial(_prev: ActionState, formData: FormData): Promise<ActionState>`,
  `updateTestimonial(id: string, input: TestimonialInput): Promise<ActionState>`,
  `deleteTestimonial(id: string): Promise<ActionState>`;
  `listAdminTestimonials(): Promise<AdminTestimonial[]>` где
  `AdminTestimonial = TestimonialInput & { id: string; created_at: string }`.

- [ ] **Step 1: Тест схемы** — `tests/unit/testimonial-validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { testimonialSchema } from "@/lib/validation/testimonial";

const ok = {
  author_name: "Анна К.",
  author_role: "",
  text_ru: "Купили кресло, всё как на фото.",
  rating: 5,
  source: "Яндекс Карты",
  source_url: "https://yandex.ru/maps/org/123",
  is_verified: true,
  is_published: true,
  sort_order: 0,
};

describe("testimonialSchema", () => {
  it("принимает корректный отзыв, пустые строки → null", () => {
    const r = testimonialSchema.parse(ok);
    expect(r.author_role).toBeNull();
    expect(r.rating).toBe(5);
  });
  it.each([
    [{ rating: 0 }, "rating"],
    [{ rating: 6 }, "rating"],
    [{ author_name: "А" }, "author_name"],
    [{ text_ru: "коротко" }, "text_ru"],
    [{ source_url: "http://x.ru" }, "source_url"],
  ])("отклоняет %j", (patch, field) => {
    const r = testimonialSchema.safeParse({ ...ok, ...patch });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path[0]).toBe(field);
  });
  it("проверенный отзыв требует источник", () => {
    const r = testimonialSchema.safeParse({ ...ok, source: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path[0]).toBe("source");
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/testimonial-validation.test.ts` → FAIL.
- [ ] **Step 3:** `lib/validation/testimonial.ts`:

```ts
import { z } from "zod";

const optText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v)).nullable().optional();

export const testimonialSchema = z
  .object({
    author_name: z.string().trim().min(2, "Имя — от 2 символов").max(120),
    author_role: optText(120),
    text_ru: z.string().trim().min(10, "Текст — от 10 символов").max(2000),
    rating: z.coerce.number().int().min(1, "Оценка 1–5").max(5, "Оценка 1–5"),
    source: optText(80),
    source_url: z
      .string()
      .trim()
      .refine((v) => v === "" || /^https:\/\//.test(v), "Ссылка должна начинаться с https://")
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    is_verified: z.boolean(),
    is_published: z.boolean(),
    sort_order: z.coerce.number().int().default(0),
  })
  .refine((t) => !t.is_verified || !!t.source, {
    path: ["source"],
    message: "У проверенного отзыва укажите источник",
  });

export type TestimonialInput = z.infer<typeof testimonialSchema>;
```

  В `createTestimonial` (FormData) чекбоксы читать как `formData.get("is_verified") === "on"` и
  передавать в схему уже булевыми.
- [ ] **Step 4:** actions в `app/(admin)/admin/actions.ts` по образцу `deleteTaxonomyTerm`
  (стр. 391-407): `ensureAdmin()` → `testimonialSchema.safeParse` → запрос через
  `createClient()` из `@/lib/supabase/server` → при ошибке `{ error: "…по-русски…" }` →
  `revalidatePath("/admin/testimonials")` и `revalidatePath("/", "layout")` (рейтинг — в layout витрины).
- [ ] **Step 5:** `listAdminTestimonials()` в `lib/queries/admin.ts`: все строки, сортировка
  `sort_order, created_at desc`.
- [ ] **Step 6:** страница `app/(admin)/admin/testimonials/page.tsx` (`export const dynamic = "force-dynamic"`):
  заголовок «Отзывы», подсказка «В звёздный рейтинг поисковиков идут только опубликованные и
  проверенные отзывы, звёзды появятся от 5 таких. Не публикуйте отзыв без источника.»,
  `<AddTestimonialForm />` и `<TestimonialEditor rows={…} />`.
  `TestimonialEditor` — клиентский, по образцу `components/admin/TaxonomyEditor.tsx` (строка на отзыв,
  локальный `useState`, сохранение в `useTransition` → `updateTestimonial` → `router.refresh()`,
  удаление с `confirm()` → `deleteTestimonial`, ошибка рядом с кнопкой). Поля: имя, роль, текст
  (textarea), оценка (select 1–5), источник, ссылка, «Проверен», «Опубликован», порядок.
- [ ] **Step 7:** `AdminNav.tsx` — пункт `{ href: "/admin/testimonials", label: "Отзывы" }` после «Заявки».
- [ ] **Step 8:** `pnpm test && pnpm lint && pnpm build` → зелёные. Ручная проверка локально
  (`owner@reliqua.test` / `reliqua-local-only`): добавить отзыв, отредактировать, удалить.
- [ ] **Step 9: Commit** «feat(admin): редактор отзывов с источником и проверкой».

---

### Task 8: Контакты без заглушек; проверка готовности к запуску

В `lib/site.ts` правдоподобные, но выдуманные телефон, почта, адрес и часы (нарушение §2.4: посетитель
позвонит по чужому номеру). До получения реальных данных от владельца эти поля — `null`, и витрина их
не показывает. Юр. реквизиты остаются строками (их читают юр. тексты), но `check:launch` не даст
забыть заглушки.

**Files:**
- Modify: `lib/site.ts`, `components/marketing/ContactChannels.tsx`, `components/layout/SiteFooter.tsx`
  (стр. 42-48), `lib/seo/jsonld.ts` (стр. 105-128), `app/(storefront)/about/page.tsx:73`, `app/error.tsx:28-29`,
  `app/(storefront)/oferta/page.tsx:99-106`, `app/(storefront)/politika-konfidencialnosti/page.tsx:85,104-106`,
  `package.json` (скрипт)
- Create: `scripts/check-launch.mjs`
- Test: `tests/unit/jsonld.test.ts`, `tests/unit/site-contacts.test.ts`

**Interfaces:**
- Produces: в `site` поля `phone, phoneHref, email, emailHref, telegram, telegramHref, whatsappHref, hours`
  типа `string | null`, `address: { region; city; street; postalCode; country } | null`;
  `contactLinks(): Array<{ kind: "phone" | "email" | "telegram" | "whatsapp"; label: string; href: string }>`
  из `@/lib/site` — только заполненные каналы.

- [ ] **Step 1: Тест** — `tests/unit/site-contacts.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { contactLinks, site } from "@/lib/site";

describe("contactLinks", () => {
  it("возвращает только заполненные каналы", () => {
    for (const c of contactLinks()) {
      expect(c.href).toMatch(/^(tel:|mailto:|https:\/\/)/);
      expect(c.label.length).toBeGreaterThan(0);
    }
    const filled = [site.phoneHref, site.emailHref, site.telegramHref, site.whatsappHref].filter(Boolean);
    expect(contactLinks()).toHaveLength(filled.length);
  });
});
```

  В `tests/unit/jsonld.test.ts`: «без телефона и адреса в разметке нет `telephone`, `address`,
  `contactPoint`» — `expect(org.telephone).toBeUndefined()` и т. д. при текущих `null`.
- [ ] **Step 2:** реализация `lib/site.ts`: заменить выдуманные значения на `null` с комментарием
  «заполняет владелец; null — не показываем»; вместо `as const` — явный тип `type Site = { … }`.
  Добавить:

```ts
export function contactLinks() {
  const out: Array<{ kind: "phone" | "email" | "telegram" | "whatsapp"; label: string; href: string }> = [];
  if (site.phone && site.phoneHref) out.push({ kind: "phone", label: site.phone, href: site.phoneHref });
  if (site.email && site.emailHref) out.push({ kind: "email", label: site.email, href: site.emailHref });
  if (site.telegramHref) out.push({ kind: "telegram", label: "Telegram", href: site.telegramHref });
  if (site.whatsappHref) out.push({ kind: "whatsapp", label: "WhatsApp", href: site.whatsappHref });
  return out;
}
```

  Потребители рендерят только заполненное: `ContactChannels` — по `contactLinks()` (если пусто —
  блок не рендерится); `SiteFooter` — строки телефона/почты/адреса/часов только при значении;
  `jsonld` — `telephone`, `email`, `address`, `contactPoint`, `sameAs` только при значении; `about` —
  абзац с адресом и часами только при значении; `error.tsx` — ссылка на телефон только при значении;
  в юр. страницах — `site.email ?? "—"` / `site.phone ?? "—"` без изменения окружающего текста.
- [ ] **Step 3:** `scripts/check-launch.mjs` (Node ESM, без зависимостей): читает `lib/site.ts` как текст
  и падает с кодом 1 и списком причин, если находит `Фамилия Имя Отчество`, `000000000000`,
  `reliqua.gallery`, `120-00-00`, `Кутузовский проспект, 12`; проверяет `process.env`:
  `NEXT_PUBLIC_SITE_URL` начинается с `https://reliqua.ru`, задан `REVALIDATE_SECRET`; печатает
  «Готово к запуску» при успехе. В `package.json`: `"check:launch": "node scripts/check-launch.mjs"`.
  В сборку не встраивать.
- [ ] **Step 4:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` (футер и
  страницы «О галерее»/«Консьерж» без контактов не падают; если визуальный снимок футера изменился —
  обновить осознанно `pnpm test:e2e:update` только для затронутых снимков и указать в отчёте).
- [ ] **Step 5: Commit** «fix(content): убрать выдуманные контакты до реальных; pnpm check:launch».

---

### Task 9: Аналитика только по согласию; новый счётчик Метрики

Сейчас Метрика и GA грузятся в корневом layout до согласия, на всех страницах, включая админку
(`app/layout.tsx:72-73`), баннер хранит `"1"` и не даёт отказаться.

**Files:**
- Create: `lib/consent.ts`, `components/analytics/Analytics.tsx`
- Modify: `components/marketing/CookieBanner.tsx`, `components/analytics/YandexMetrica.tsx`,
  `app/layout.tsx:72-73` (убрать), `app/(storefront)/layout.tsx` (смонтировать), `.env.production`
  (добавить `NEXT_PUBLIC_YANDEX_METRICA_ID=114910294`), `.env.example`; формы лидов — класс
  `ym-hide-content` на `<form>`: `components/item/MakeOffer.tsx`, `components/item/RequestMedia.tsx`,
  `components/marketing/SellForm.tsx`, `components/marketing/SourcingForm.tsx`,
  `components/marketing/Newsletter.tsx`, `app/(storefront)/cart/CartView.tsx`
- Test: `tests/unit/consent.test.ts`

**Interfaces:**
- Produces: `type Consent = "all" | "necessary"`, `CONSENT_KEY = "antik-cookie-consent"`,
  `parseConsent(raw: string | null): Consent | null`, `readConsent(): Consent | null`,
  `writeConsent(c: Consent): void`, `useConsent(): Consent | null` из `@/lib/consent`;
  `analyticsAllowed(siteHost: string, locationHost: string): boolean` и
  `<Analytics siteHost={string} />` из `@/components/analytics/Analytics`.

- [ ] **Step 1: Тест** — `tests/unit/consent.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { CONSENT_KEY, parseConsent, readConsent, writeConsent } from "@/lib/consent";
import { analyticsAllowed } from "@/components/analytics/Analytics";

describe("parseConsent", () => {
  it("старое «1» — согласие на всё", () => expect(parseConsent("1")).toBe("all"));
  it("новые значения", () => {
    expect(parseConsent("all")).toBe("all");
    expect(parseConsent("necessary")).toBe("necessary");
  });
  it("нет выбора", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("мусор")).toBeNull();
  });
});

describe("write/readConsent", () => {
  it("сохраняет выбор и шлёт событие", () => {
    let fired = 0;
    window.addEventListener("reliqua:consent", () => fired++);
    writeConsent("necessary");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("necessary");
    expect(readConsent()).toBe("necessary");
    expect(fired).toBe(1);
  });
});

describe("analyticsAllowed", () => {
  it("только на боевом хосте", () => {
    expect(analyticsAllowed("reliqua.ru", "reliqua.ru")).toBe(true);
    expect(analyticsAllowed("reliqua.ru", "antik-abc.vercel.app")).toBe(false);
    expect(analyticsAllowed("localhost:3000", "localhost:3000")).toBe(false);
    expect(analyticsAllowed("127.0.0.1:3000", "127.0.0.1:3000")).toBe(false);
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/consent.test.ts` → FAIL.
- [ ] **Step 3:** `lib/consent.ts`:

```ts
"use client";

import { useSyncExternalStore } from "react";

export type Consent = "all" | "necessary";
export const CONSENT_KEY = "antik-cookie-consent";
const EVENT = "reliqua:consent";

/** «1» — согласие из старого баннера («для работы сайта и аналитики») = всё. */
export function parseConsent(raw: string | null): Consent | null {
  if (raw === "all" || raw === "1") return "all";
  if (raw === "necessary") return "necessary";
  return null;
}

export function readConsent(): Consent | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY));
  } catch {
    return "necessary"; // хранилище закрыто — без аналитики и без баннера
  }
}

export function writeConsent(c: Consent): void {
  try {
    localStorage.setItem(CONSENT_KEY, c);
  } catch {
    /* хранилище закрыто — выбор живёт до перезагрузки */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}
```

  `components/analytics/Analytics.tsx`:

```tsx
"use client";

import { useConsent } from "@/lib/consent";
import { YandexMetrica } from "./YandexMetrica";
import { GoogleAnalytics } from "./GoogleAnalytics";

const YM_ID = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

/** Аналитика — только на боевом хосте (не локально, не на превью). */
export function analyticsAllowed(siteHost: string, locationHost: string): boolean {
  if (/^(localhost|127\.0\.0\.1)(:|$)/.test(siteHost)) return false;
  return siteHost === locationHost;
}

export function Analytics({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  if (consent !== "all") return null;
  if (typeof window === "undefined" || !analyticsAllowed(siteHost, window.location.host)) return null;
  return (
    <>
      {/^\d+$/.test(YM_ID) && <YandexMetrica id={YM_ID} />}
      {/^G-[A-Z0-9]+$/.test(GA_ID) && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
```

- [ ] **Step 4:** `YandexMetrica.tsx` — код счётчика владельца (новая версия): `src` —
  `https://mc.yandex.ru/metrika/tag.js?id=${id}`, инициализация
  `ym(${id},"init",{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});`;
  `<noscript>`-пиксель оставить. Компонент вызывается только из `Analytics` (id уже проверен `^\d+$`).
- [ ] **Step 5:** `app/layout.tsx` — убрать `<YandexMetrica>`/`<GoogleAnalytics>` и чтение их env
  (верификационные мета-теги оставить). `app/(storefront)/layout.tsx` — рядом с `<CookieBanner />`:
  `<Analytics siteHost={new URL(env.siteUrl).host} />`.
- [ ] **Step 6:** `CookieBanner.tsx`: показывать, когда `useConsent() === null` (вместо собственного
  `useEffect`); текст: «Мы используем cookie: необходимые — для работы сайта, аналитические (Яндекс
  Метрика) — только с вашего согласия. Подробнее — в Политике конфиденциальности.» (ссылка как сейчас);
  две кнопки: «Принять все» (`writeConsent("all")`, стиль текущей кнопки) и «Только необходимые»
  (`writeConsent("necessary")`, контурная: `border border-line text-ink`).
- [ ] **Step 7:** формам лидов (6 файлов) добавить класс `ym-hide-content` на `<form>` — Вебвизор не
  записывает введённые контакты.
- [ ] **Step 8:** `.env.production` — строка `NEXT_PUBLIC_YANDEX_METRICA_ID=114910294` (публичное
  значение, видно в коде страницы); `.env.example` — комментарий, что Метрика грузится только после
  «Принять все» и только на боевом хосте.
- [ ] **Step 9:** e2e в `tests/e2e/cro.spec.ts`: баннер виден; клик «Только необходимые» → баннер
  скрыт, после перезагрузки не появляется, на странице нет `script#yandex-metrica`.
- [ ] **Step 10:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` → зелёные.
- [ ] **Step 11: Commit** «feat(analytics): Метрика и GA только после согласия, выбор «Только необходимые»».

---

### Task 10: Цели Метрики — заявки и клики по контактам

**Files:**
- Create: `lib/analytics.ts`, `components/analytics/TrackedLink.tsx`
- Modify: `components/item/MakeOffer.tsx`, `components/item/RequestMedia.tsx`,
  `components/marketing/SellForm.tsx`, `components/marketing/SourcingForm.tsx`,
  `components/marketing/Newsletter.tsx`, `app/(storefront)/cart/CartView.tsx`,
  `components/marketing/ContactChannels.tsx`, `components/layout/SiteFooter.tsx`
- Test: `tests/unit/analytics-goals.test.ts`

**Interfaces:**
- Consumes: `contactLinks()` (задача 8).
- Produces: `type Goal` (10 идентификаторов из Global Constraints), `reachGoal(goal: Goal): void`,
  `useGoalOnSuccess(ok: boolean | undefined, goal: Goal): void` из `@/lib/analytics`;
  `<TrackedLink href goal className? children />`.

- [ ] **Step 1: Тест** — `tests/unit/analytics-goals.test.ts` (только `reachGoal`; хук тривиален и
  проверяется вручную в задаче):

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reachGoal } from "@/lib/analytics";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  window.ym = vi.fn();
  window.gtag = vi.fn();
});

describe("reachGoal", () => {
  it("шлёт цель в Метрику и GA", () => {
    reachGoal("lead_offer");
    expect(window.ym).toHaveBeenCalledWith(114910294, "reachGoal", "lead_offer");
    expect(window.gtag).toHaveBeenCalledWith("event", "lead_offer");
  });
  it("без загруженных счётчиков — тихо", () => {
    window.ym = undefined;
    window.gtag = undefined;
    expect(() => reachGoal("subscribe")).not.toThrow();
  });
});
```

- [ ] **Step 2:** `pnpm vitest run tests/unit/analytics-goals.test.ts` → FAIL.
- [ ] **Step 3:** `lib/analytics.ts`:

```ts
"use client";

import { useEffect, useRef } from "react";

export type Goal =
  | "lead_cart" | "lead_offer" | "lead_media" | "lead_sell" | "lead_sourcing" | "lead_waitlist"
  | "subscribe" | "phone_click" | "email_click" | "messenger_click";

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

/** Цель в Метрику и GA. Без согласия счётчики не загружены — вызов ничего не делает. */
export function reachGoal(goal: Goal): void {
  if (typeof window === "undefined") return;
  const id = Number(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID);
  try {
    if (id && window.ym) window.ym(id, "reachGoal", goal);
    window.gtag?.("event", goal);
  } catch {
    /* аналитика не должна ломать форму */
  }
}

/** Цель один раз, когда server action вернул ok. */
export function useGoalOnSuccess(ok: boolean | undefined, goal: Goal): void {
  const sent = useRef(false);
  useEffect(() => {
    if (ok && !sent.current) {
      sent.current = true;
      reachGoal(goal);
    }
  }, [ok, goal]);
}
```

  `components/analytics/TrackedLink.tsx`:

```tsx
"use client";

import type { ReactNode } from "react";
import { reachGoal, type Goal } from "@/lib/analytics";

export function TrackedLink(props: { href: string; goal: Goal; className?: string; children: ReactNode }) {
  const external = props.href.startsWith("https://");
  return (
    <a
      href={props.href}
      className={props.className}
      onClick={() => reachGoal(props.goal)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {props.children}
    </a>
  );
}
```

- [ ] **Step 4:** в 6 формах — `useGoalOnSuccess(state.ok, "<цель>")` сразу после `useActionState`:
  MakeOffer → `lead_offer`, RequestMedia → `lead_media`, SellForm → `lead_sell`, SourcingForm →
  `lead_sourcing`, Newsletter → `subscribe`, CartView → `lead_cart`.
- [ ] **Step 5:** ссылки контактов в `ContactChannels` и `SiteFooter` → `<TrackedLink>`: телефон →
  `phone_click`, почта → `email_click`, Telegram/WhatsApp → `messenger_click`.
- [ ] **Step 6:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` → зелёные.
- [ ] **Step 7: Commit** «feat(analytics): цели Метрики — заявки, подписка, клики по контактам».

---

### Task 11: First-touch атрибуция заявок

Откуда пришёл человек, оставивший заявку: метки UTM, yclid/gclid, домен-реферер, страница входа.
Сохраняется только при согласии «Принять все» (маркетинговая аналитика).

**Files:**
- Create: `supabase/migrations/0022_attribution.sql`, `supabase/tests/database/attribution.test.sql`,
  `lib/attribution.ts`, `lib/attribution-server.ts`, `components/analytics/AttributionCapture.tsx`
- Modify: `app/(storefront)/leads.ts` (все insert'ы), `app/(storefront)/cart/actions.ts` (insert),
  `app/(storefront)/layout.tsx` (смонтировать), `lib/notify.ts` (`notifyNewInquiry` — строка источника),
  `app/(admin)/admin/inquiries/page.tsx` (показ), `lib/queries/admin.ts` (выбрать `attribution`)
- Test: `tests/unit/attribution.test.ts`

**Interfaces:**
- Consumes: `useConsent()` (задача 9).
- Produces: `ATTRIBUTION_COOKIE = "reliqua_ft"`, `attributionSchema`, `type Attribution`,
  `buildAttribution(url: URL, referrer: string, now: Date): Attribution`,
  `parseAttributionCookie(raw: string | undefined): Attribution | null`,
  `describeAttribution(a: Attribution | null): string | null` из `@/lib/attribution`;
  `readAttribution(): Promise<Attribution | null>` из `@/lib/attribution-server` (`cookies()`).
  Колонки `inquiries.attribution jsonb`, `subscribers.attribution jsonb`.

- [ ] **Step 1: pgTAP** — `supabase/tests/database/attribution.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);
set local role anon;

select lives_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', '{"utm_source":"yandex"}')$$,
  'аноним сохраняет небольшую атрибуцию'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', jsonb_build_object('x', repeat('a', 3000)))$$,
  '42501', null, 'слишком большая атрибуция отклоняется'
);
select throws_ok(
  $$insert into subscribers (email, attribution) values ('t@example.com', '[1,2]')$$,
  '42501', null, 'атрибуция — только объект'
);

select * from finish();
rollback;
```

- [ ] **Step 2:** `npx supabase test db` → FAIL.
- [ ] **Step 3:** `supabase/migrations/0022_attribution.sql` (условия старых политик — дословно из
  `0007_harden_insert_policies.sql:11-25`):

```sql
-- =====================================================================
-- First-touch атрибуция заявок и подписок: метки UTM, yclid/gclid, домен
-- реферера, страница входа. Только объект и не больше 2 КБ.
-- =====================================================================
alter table inquiries add column attribution jsonb;
alter table subscribers add column attribution jsonb;

drop policy inquiries_public_insert on inquiries;
create policy inquiries_public_insert on inquiries
  for insert
  with check (
    char_length(coalesce(customer_name, '')) <= 200
    and char_length(coalesce(phone, '')) <= 64
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(telegram, '')) <= 128
    and char_length(coalesce(message_ru, '')) <= 5000
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 2048))
  );

drop policy subscribers_public_insert on subscribers;
create policy subscribers_public_insert on subscribers
  for insert
  with check (
    char_length(email) between 3 and 254
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 2048))
  );
```

- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS.
- [ ] **Step 5: Юнит-тест** — `tests/unit/attribution.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildAttribution, describeAttribution, parseAttributionCookie } from "@/lib/attribution";

const now = new Date("2026-12-06T10:00:00Z");

describe("buildAttribution", () => {
  it("забирает метки, домен реферера и страницу входа", () => {
    const a = buildAttribution(
      new URL("https://reliqua.ru/item/vaza?utm_source=yandex&utm_medium=cpc&utm_campaign=vazy&yclid=123&foo=bar"),
      "https://yandex.ru/search/?text=ваза",
      now,
    );
    expect(a).toEqual({
      utm_source: "yandex", utm_medium: "cpc", utm_campaign: "vazy", yclid: "123",
      ref: "yandex.ru", landing: "/item/vaza", ts: "2026-12-06T10:00:00.000Z",
    });
  });
  it("обрезает длинные значения до 200 символов и не берёт свой домен как реферер", () => {
    const a = buildAttribution(new URL(`https://reliqua.ru/?utm_source=${"x".repeat(500)}`), "https://reliqua.ru/catalog", now);
    expect(a.utm_source).toHaveLength(200);
    expect(a.ref).toBeUndefined();
  });
});

describe("parseAttributionCookie", () => {
  it("мусор и пустое → null", () => {
    expect(parseAttributionCookie(undefined)).toBeNull();
    expect(parseAttributionCookie("%%%")).toBeNull();
    expect(parseAttributionCookie(encodeURIComponent("[1]"))).toBeNull();
  });
  it("валидная кука", () => {
    const raw = encodeURIComponent(JSON.stringify({ utm_source: "vk", landing: "/", ts: now.toISOString() }));
    expect(parseAttributionCookie(raw)).toMatchObject({ utm_source: "vk" });
  });
});

describe("describeAttribution", () => {
  it("коротко для заявки и Telegram", () => {
    expect(describeAttribution({ utm_source: "yandex", utm_medium: "cpc", utm_campaign: "vazy", landing: "/", ts: "" }))
      .toBe("yandex / cpc / vazy");
    expect(describeAttribution({ ref: "vk.com", landing: "/item/a", ts: "" })).toBe("vk.com → /item/a");
    expect(describeAttribution({ landing: "/", ts: "" })).toBe("прямой заход → /");
    expect(describeAttribution(null)).toBeNull();
  });
});
```

- [ ] **Step 6:** `lib/attribution.ts` (без `next/headers` — используется и в браузере):

```ts
import { z } from "zod";

export const ATTRIBUTION_COOKIE = "reliqua_ft";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "yclid", "gclid"] as const;
const s = z.string().max(200).optional();

export const attributionSchema = z.object({
  utm_source: s, utm_medium: s, utm_campaign: s, utm_content: s, utm_term: s,
  yclid: s, gclid: s, ref: s, landing: s, ts: z.string().max(40),
});
export type Attribution = z.infer<typeof attributionSchema>;

export function buildAttribution(url: URL, referrer: string, now: Date): Attribution {
  const a: Attribution = { landing: url.pathname.slice(0, 200), ts: now.toISOString() };
  for (const k of KEYS) {
    const v = url.searchParams.get(k);
    if (v) a[k] = v.slice(0, 200);
  }
  try {
    const host = referrer ? new URL(referrer).hostname : "";
    if (host && host !== url.hostname) a.ref = host.slice(0, 200);
  } catch {
    /* битый referrer — без него */
  }
  return a;
}

export function parseAttributionCookie(raw: string | undefined): Attribution | null {
  if (!raw) return null;
  try {
    const r = attributionSchema.safeParse(JSON.parse(decodeURIComponent(raw)));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function describeAttribution(a: Attribution | null): string | null {
  if (!a) return null;
  const utm = [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean);
  if (utm.length) return utm.join(" / ");
  return `${a.ref ?? "прямой заход"} → ${a.landing ?? "/"}`;
}
```

  `lib/attribution-server.ts`:

```ts
import "server-only";
import { cookies } from "next/headers";
import { ATTRIBUTION_COOKIE, parseAttributionCookie, type Attribution } from "@/lib/attribution";

export async function readAttribution(): Promise<Attribution | null> {
  return parseAttributionCookie((await cookies()).get(ATTRIBUTION_COOKIE)?.value);
}
```

  `components/analytics/AttributionCapture.tsx` (клиентский, монтируется в storefront layout рядом с
  `<Analytics>`), рендерит `null`:

```tsx
"use client";

import { useEffect } from "react";
import { useConsent } from "@/lib/consent";
import { ATTRIBUTION_COOKIE, buildAttribution } from "@/lib/attribution";

/** First-touch: пишем куку один раз и только при согласии «Принять все». */
export function AttributionCapture() {
  const consent = useConsent();
  useEffect(() => {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    const has = document.cookie.split("; ").some((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`));
    if (consent === "necessary" && has) {
      document.cookie = `${ATTRIBUTION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
      return;
    }
    if (consent !== "all" || has) return;
    const value = encodeURIComponent(
      JSON.stringify(buildAttribution(new URL(location.href), document.referrer, new Date())),
    );
    document.cookie = `${ATTRIBUTION_COOKIE}=${value}; Path=/; Max-Age=7776000; SameSite=Lax${secure}`;
  }, [consent]);
  return null;
}
```

- [ ] **Step 7:** в каждом insert `leads.ts` (`subscribeNewsletter`, `makeOffer`, `sellRequest`,
  `sourcingRequest`, `requestInfo`) и `cart/actions.ts` — поле `attribution: await readAttribution()`;
  `notifyNewInquiry` получает необязательное `source?: string | null` и добавляет строку
  `Источник: …` (из `describeAttribution`). В админке заявок — строка «Источник: …» под контактами.
- [ ] **Step 8:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` → зелёные
  (формы `forms.spec.ts` продолжают проходить без куки).
- [ ] **Step 9: Commit** «feat(leads): first-touch атрибуция заявок (UTM, yclid, реферер) по согласию».

---

### Task 12: Лист ожидания для предметов «В резерве»

Сейчас «В резерве» ведёт себя как «В продаже»: «Приобрести» кладёт его в корзину. Нужно: кнопка
неактивна «В резерве», ниже — «Сообщить, если освободится» (заявка типа `waitlist`); корзина
принимает только `in_stock`.

**Files:**
- Create: `supabase/migrations/0023_inquiry_waitlist.sql`, `supabase/tests/database/waitlist.test.sql`,
  `components/item/WaitlistForm.tsx`
- Modify: `components/item/BuyButton.tsx`, `app/(storefront)/item/[slug]/page.tsx:172` (передать slug),
  `app/(storefront)/leads.ts` (новый action), `app/(storefront)/cart/actions.ts` (только `in_stock`),
  `types/database.ts:13` (тип), `app/(admin)/admin/inquiries/page.tsx:14` (метка)
- Test: `tests/unit/buy-button.test.tsx`

**Interfaces:**
- Consumes: `useGoalOnSuccess` (задача 10), `readAttribution` (задача 11).
- Produces: значение enum `inquiry_type` `'waitlist'`; action
  `waitlistRequest(_prev: LeadState, formData: FormData): Promise<LeadState>`;
  `<WaitlistForm itemSlug={string} />`.

- [ ] **Step 1: pgTAP** — `supabase/tests/database/waitlist.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);
set local role anon;
select lives_ok(
  $$insert into inquiries (customer_name, phone, type, source)
    values ('Тест', '+70000000000', 'waitlist', 'waitlist')$$,
  'аноним оставляет заявку в лист ожидания'
);
select * from finish();
rollback;
```

- [ ] **Step 2:** `npx supabase test db` → FAIL.
- [ ] **Step 3:** `supabase/migrations/0023_inquiry_waitlist.sql` — отдельным файлом (новое значение
  enum нельзя использовать в той же транзакции):

```sql
-- Лист ожидания: «Сообщить, если предмет в резерве освободится».
alter type inquiry_type add value if not exists 'waitlist';
```

- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS.
- [ ] **Step 5: Юнит-тест** — `tests/unit/buy-button.test.tsx` (jsdom, `react-dom/client` + `act` из
  `react`; замокать `next/navigation` `useRouter`, стор корзины и `@/app/(storefront)/leads`, если
  BuyButton/WaitlistForm их импортируют): `status="reserved"` → есть неактивная кнопка «В резерве»,
  нет кнопки «Приобрести», есть кнопка «Сообщить, если освободится»; `status="in_stock"` → есть
  «Приобрести»; `status="sold"` → «Продано».
- [ ] **Step 6:** реализация:
  - `waitlistRequest` в `leads.ts` по образцу `requestInfo` (стр. 223): тот же `contact`-schema,
    `hasConsent`, `leadRateLimited`, предмет по `item_slug` обязан существовать и быть `reserved`
    (иначе `{ error: "Предмет уже доступен — его можно приобрести на странице." }`), insert
    `type: "waitlist"`, `source: "waitlist"`, `message_ru` по умолчанию
    «Сообщить, если освободится: {title}», `attribution: await readAttribution()`, `notifyNewInquiry`.
  - `WaitlistForm` — клиентский, по образцу `RequestMedia.tsx` (`useActionState`, `ConsentCheckbox`,
    класс `ym-hide-content`, `useGoalOnSuccess(state.ok, "lead_waitlist")`); кнопка-раскрывашка
    «Сообщить, если освободится»; успех — «Спасибо! Сообщим, если предмет освободится.»
  - `BuyButton`: для `reserved` — `<button disabled>В резерве</button>` (стиль как у «Продано») и
    `<WaitlistForm itemSlug={…} />`; пропс `slug` добавить, если его нет.
  - `cart/actions.ts`: перечитывать только `status = 'in_stock'`; если в корзине есть предметы не в
    продаже — `{ error: "Некоторые предметы уже в резерве или проданы: …. Уберите их из корзины." }`
    (названия через запятую).
  - `types/database.ts` — `| "waitlist"`; админка — метка `waitlist: "Лист ожидания"`.
- [ ] **Step 7:** `pnpm test && pnpm lint && pnpm build && pnpm test:e2e -- --trace off` → зелёные.
- [ ] **Step 8: Commit** «feat(item): лист ожидания для предметов в резерве; корзина — только в продаже».

---

### Task 13: Документация 0.14.0, снимок витрины, визуальные снимки

**Files:**
- Modify: `CLAUDE.md`, `package.json` (`version` → `0.14.0`), `supabase/seed.test.sql`,
  `tests/e2e/visual.spec.ts-snapshots/*` (если изменились), `.env.example`

- [ ] **Step 1:** `pnpm fixtures:dump` → обновлённый `supabase/seed.test.sql` (в проде отзывы сняты,
  6 демо-предметов в черновиках, тексты без обещаний доставки). Проверить диф: нет ПДн и цен.
- [ ] **Step 2:** `npx supabase db reset && npx supabase test db && pnpm build && pnpm test:e2e -- --trace off`;
  изменившиеся визуальные снимки обновить осознанно (`pnpm test:e2e:update`), перечислить в отчёте.
- [ ] **Step 3:** CLAUDE.md: §2 — правило «отзывы только с источником; рейтинг от 5 проверенных»;
  §4 — новые файлы; §5 — `testimonials.source/source_url/is_verified`, `attribution`; §6 — миграции
  0021–0023; §7/§8 — robots.txt route + Clean-param, IndexNow, 404 без стриминга (корневого
  `loading.tsx` нет), noindex для `*.vercel.app`; §9 — лист ожидания, цели Метрики, атрибуция,
  согласие «Принять все / Только необходимые»; §10 — «Отзывы» в админке; §11 — `INDEXNOW_KEY`,
  `NEXT_PUBLIC_YANDEX_METRICA_ID` в `.env.production`; §12 — `pnpm check:launch`; §14 — убрать пункт
  про `BuyButton`/`reserved`; §15 — п. 7 ✅ (код); история `[0.14.0]`; `package.json` 0.14.0.
- [ ] **Step 4: Commit** «docs: 0.14.0 — запуск на reliqua.ru».

---

## Выкатка (контроллер, после итогового ревью)

1. CI зелёный на ветке; итоговое ревью (`reliqua-guardian` + `ecc:security-reviewer` + `ecc:database-reviewer`).
2. Боевая БД через MCP `apply_migration`: 0021 → 0022 → 0023 (предупредить владельца об окне
   подтверждения Supabase); `get_advisors` security/performance — без новых предупреждений.
3. Fast-forward `main` → прод-деплой Vercel; проверить: `/robots.txt` (Clean-param), `/item/<нет>` → 404,
   баннер с двумя кнопками, после «Принять все» на боевом хосте грузится `tag.js?id=114910294`,
   `get_runtime_errors` пусто.
4. Владелец: домен reliqua.ru в Vercel (Settings → Domains), DNS у REG.RU (A `@` → 216.198.79.1 и
   64.29.17.1; CNAME `www` → значение, которое покажет Vercel); после «Valid Configuration» —
   `NEXT_PUBLIC_SITE_URL=https://reliqua.ru` в `.env.production` (контроллер), `INDEXNOW_KEY`
   (контроллер генерирует, кладёт в `.env.production` — ключ публичный по протоколу).
5. Владелец: цели в Метрике (JavaScript-событие, идентификаторы из Global Constraints); сайт в
   Яндекс Вебмастере и Google Search Console → коды верификации в `.env.production`
   (`NEXT_PUBLIC_YANDEX_VERIFICATION`, `NEXT_PUBLIC_GOOGLE_VERIFICATION`); отправить sitemap.
6. Владелец: реальные контакты и реквизиты → `lib/site.ts`; `pnpm check:launch` зелёный.
7. По желанию: DB-webhook Supabase на `items`/`journal_posts` → `POST /api/revalidate` с заголовком
   `x-revalidate-secret` (админка и так ревалидирует сама; вебхук нужен для правок мимо админки).
