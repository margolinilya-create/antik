# Фаза 3 (0.15.0) — витрина уровня топ-галерей: план реализации

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** карточка предмета и журнал на уровне лучших галерей. Фото открываются во весь экран с зумом и
свайпом. На карточке появляются «Состояние» и «Вес», на телефоне — липкая кнопка «Приобрести». Галерея
получает мессенджеры с готовым текстом про предмет и кнопки «Поделиться». В журнале работают списки,
жирный текст, ссылки и цитаты. Плитки разделов на главной ведут на лендинги категорий. Картинки
перестают проходить двойную трансформацию, шрифты лежат в репозитории. По скриншотам проводится
дизайн-ревью.

**Architecture:** Next.js 16 App Router поверх Supabase. Схема БД не меняется: `condition_note_ru`,
`weight_g`, `item_images.sort_order` и `item_images.is_primary` есть с `0001`. Логика вынесена в чистые
функции в `lib/**` с юнит-тестами (Vitest):
- разбор текста;
- адреса картинок и мессенджеров;
- свайп;
- порядок фото;
- склонения;
- строка статуса для OG.

Компоненты — тонкие обёртки над этими функциями. Клиентские компоненты не тянут `zod` и
`lib/validation/*`: это проверяет тест-сторож (Task 1). Фото из Supabase Storage next/image берёт
напрямую с render endpoint Supabase через `images.loaderFile`. Встроенный `/_next/image` остаётся только
для файлов из `public/`.

**Tech Stack:** Next.js 16.2.9 (Turbopack), React 19.2, TypeScript 5.9 (target ES2017), Tailwind 4,
Supabase, Vitest 4 + jsdom 29, Playwright 1.61 + axe-core, lucide-react 1.22, pnpm.
`next/font/local` вместо `next/font/google`. Для подготовки шрифтов `fonttools` ставится во временный
venv вне репозитория; это не зависимость проекта.

## Global Constraints

- Язык интерфейса, текстов, тестов-описаний и сообщений коммитов — русский.
- CLAUDE.md §2 обязателен:
  - фото предметов только `object-contain` на `bg-surface` (лайтбокс, лента, превью, OG-картинка);
  - проданное не удаляем;
  - никаких выдуманных фактов: каналы мессенджеров — `null`, пока владелец их не дал;
  - никаких обещаний доставки, страхования, упаковки;
  - цена «по запросу» не утекает: на OG-картинке цены нет вовсе;
  - слов «магазин» / «интернет-магазин» нет;
  - отзывы не трогаем.
- Next.js 16 отличается от памяти. Перед кодом прочитать в `node_modules/next/dist/docs/01-app/`:
  - `03-api-reference/02-components/image.md` (`loaderFile`, `preload` вместо устаревшего `priority`);
  - `03-api-reference/05-config/01-next-config-js/images.md`;
  - `03-api-reference/02-components/font.md` (раздел про `next/font/local`);
  - `03-api-reference/03-file-conventions/01-metadata/opengraph-image.md`.
- Новых npm-зависимостей нет.
- Сайт живой: https://reliqua.ru.
  - `NEXT_PUBLIC_SITE_URL` и `INDEXNOW_KEY` лежат в `.env.production`.
  - CI задаёт `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4187`.
  - Текущая версия — 0.14.1, эта фаза — 0.15.0.
- Аналитика на проде выключена флагом `NEXT_PUBLIC_ANALYTICS_OFF=1` в `.env.production`
  (`analyticsAllowed` в `components/analytics/Analytics.tsx`). Флаг стоит, пока в политике
  конфиденциальности нет абзаца об аналитике. Флаг не трогаем. Тесты целей проверяют только вызов
  `reachGoal` и `window.ym` в юнит-тестах. Ни один тест не рассчитывает, что счётчики загрузятся на
  проде или в e2e.
- Миграций нет. Боевую БД в этой фазе не трогаем ни исполнители, ни контроллер.
- Новые клиентские компоненты (`"use client"`) не импортируют `zod` и `lib/validation/*` ни напрямую, ни
  транзитивно. Сторож — `tests/unit/client-bundle-guard.test.ts` (Task 1).
- Вне рамок фазы (волна правок 0.14.x, ведёт другой агент). Не планировать и не править:
  - «Настройки cookie», тексты и роль баннера, заголовки безопасности;
  - охрана аналитики в админке, фильтр источника отзывов;
  - хардинг заявок и вебхука, `ym-disable-keys`, `priceRange`;
  - `role="status"` у `PageSpinner`, `loading.tsx` админки, правило «аналитика только на своём домене».

  Исключение одно: Task 7 добавляет к корню `CookieBanner` атрибут `data-cookie-banner` и больше ничего в
  нём не меняет.
- Перед стартом фазы: волна правок влита в эту ветку. Проверить, что `git log --oneline` содержит
  коммиты «Настройки cookie», а `components/marketing/CookieBanner.tsx` содержит `role="region"`. Если
  нет — остановиться и спросить контроллера.
- Репозиторий публичный: в коммитах нет секретов, ПДн, цен предметов. В тестах только фиктивные каналы
  (`test_channel`, `70000000000`, `https://max.ru/test`) и адреса `example.com`.
- Цели Метрики. Существующие: `lead_cart`, `lead_offer`, `lead_media`, `lead_sell`, `lead_sourcing`,
  `lead_waitlist`, `subscribe`, `phone_click`, `email_click`, `messenger_click`. Новые: `share_click`
  (параметр `network`), `sticky_cta_click`, `lightbox_open`. У `messenger_click` появляются параметры
  `{ channel, place }`. Параметры — только служебные строки, без ПДн. Цели шлются только при согласии
  «Принять все»: проверка уже есть внутри `reachGoal`.
- Проверки перед каждым коммитом задачи: `pnpm lint`, `pnpm test`, `pnpm build`. При правках вёрстки ещё
  `pnpm test:e2e`, только против локального стека: `dockerd`, `npx supabase start`, `.env.local` из
  `npx supabase status -o env`; guard в `tests/e2e/global-setup.ts`. Визуальные снимки обновлять
  осознанно, по одному тесту (`pnpm exec playwright test visual -g "…" --update-snapshots`), и смотреть
  diff глазами.
- ESLint: правила `react-hooks` 7.x — ошибки:
  - не вызывать `setState` синхронно в теле эффекта;
  - не читать `ref.current` в рендере;
  - не мутировать пропсы.
- Регулярные выражения — без `\p{…}`, именованных групп и lookbehind (target ES2017). Управляющие
  символы проверять по коду символа.
- Сообщения коммитов на русском, в конце — две строки атрибуции:

  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EpJBLxZraHGzt55ZF9bMjn
  ```

## Карта файлов

| Файл | Ответственность | Задача |
|---|---|---|
| `lib/backslash-path.ts`, `proxy.ts` | адреса с `\` / `%5C` → 308 на адрес без них (прод-баг: 500 на Vercel) | 0 |
| `lib/images/storage-url.ts`, `lib/images/loader.ts`, `next.config.ts` | фото предметов прямо из Storage, `/_next/image` только для `public/` | 1 |
| `tests/unit/client-bundle-guard.test.ts` | сторож: клиентский код не тянет `zod` / `lib/validation` | 1 |
| `app/fonts/*.woff2`, `app/fonts/*-OFL.txt`, `app/layout.tsx` | шрифты в репозитории, сборка не ходит в Google Fonts | 2 |
| `lib/analytics.ts`, `components/analytics/TrackedLink.tsx` | новые цели и параметры целей | 3 |
| `lib/content/rich-text.ts`, `components/content/RichText.tsx`, `app/(storefront)/journal/[slug]/page.tsx` | разбор и безопасный рендер: заголовки, абзацы, списки, жирный, курсив, ссылки, цитаты | 4 |
| `lib/format/index.ts` (`formatWeight`), `components/item/ConditionReport.tsx`, `RequestMediaLink.tsx`, `anchors.ts`, `styles.ts` | «Вес», «Состояние» со ссылкой на запрос фото | 5 |
| `components/admin/ItemForm.tsx` | многострочное описание состояния | 5 |
| `lib/images/order.ts`, `lib/queries/items.ts`, `types/database.ts` | порядок фото: обложка, затем `sort_order` | 6 |
| `lib/gallery.ts`, `components/item/Lightbox.tsx`, `components/item/Gallery.tsx`, `app/globals.css` | свайп-лента, лайтбокс на `<dialog>`, зум | 6 |
| `lib/hooks/useBuyNow.ts`, `components/item/StickyItemCta.tsx`, `BuyButton.tsx` | липкая кнопка на телефоне | 7 |
| `lib/messengers.ts`, `lib/site.ts`, `lib/seo/jsonld.ts`, `components/marketing/ContactChannels.tsx`, `components/item/MessengerButtons.tsx` | Telegram / WhatsApp / MAX с готовым текстом | 8 |
| `lib/share.ts`, `components/item/ShareButtons.tsx`, `lib/seo/og.ts`, `app/(storefront)/item/[slug]/opengraph-image.tsx` | «Поделиться»; OG без цены и без обрезки фото | 9 |
| `app/(storefront)/page.tsx` | плитки разделов → `/category/<slug>` | 10 |
| `lib/format/index.ts` (`formatItemCount`), каталог / лендинги / `MakerSpotlight`, `MakeOffer.tsx`, визуальные снимки | правки по дизайн-ревью | 11 |
| `CLAUDE.md`, `package.json`, `docs/plans/2026-12-06-vitrina-roadmap.md` | документация 0.15.0 | 12 |

Порядок задач важен. Task 0 — независимый прод-баг: делать первым, можно выкатить отдельно от фазы.
- Task 1 до Task 6: лайтбокс берёт полноразмерные фото через новый загрузчик.
- Task 3 до 6–9: новые цели.
- Task 5 до 7: файл `anchors.ts`.
- Task 6 до 9: порядок фото нужен для OG.
- Task 11 после 1–10.

---

### Task 0: Обратный слэш в адресе — 308 вместо 500 на Vercel (прод-баг)

Симптомы на reliqua.ru (Vercel):
- `GET /catalog%5C` и `/catalog%5C%5C%5C` (закодированный обратный слэш в конце) отвечают 500. В
  runtime-логе: `Cannot find module './.next/server/pages/catalog%5C.js'` (`MODULE_NOT_FOUND` в
  `___next_launcher.cjs`).
- `/journal%5C` отвечает 200 — дубль страницы для поисковиков.

Локально `next start` на те же адреса отвечает 404. Значит, сбой в маршрутизации или лаунчере Vercel,
а не в наших страницах. Чинить надо до роутера.

**Решение — 308 в `proxy.ts`.**

Что отвечаем:
- Любой путь с сырым `\` или `%5C` (`%5c`) получает 308 на тот же путь без обратных слэшей.
- Повторные `/` склеиваются, хвостовой `/` снимается, query сохраняется.

Почему 308, а не 404: дубли вроде `/journal%5C` склеиваются с настоящей страницей, а посетитель с
испорченной ссылкой попадает куда шёл. Склейка `//` закрывает приём `/%5C/evil.example` → `//evil.example`.
Кроме того, `NextResponse.redirect` всегда отдаёт абсолютный адрес своего origin.

Почему `proxy.ts`, а не `next.config.ts` `redirects()`:
- `source` в `redirects()` — шаблон пути. Сопоставится ли он с `%5C` в сыром или в раскодированном
  виде на Vercel, по документации не гарантировано.
- В `proxy.ts` проверяем оба вида сами. Отдельная запись `matcher` ловит только такие адреса, поэтому
  proxy не начинает работать на каждом запросе.

Проверено: `pathToRegexp` из `next/dist/compiled/path-to-regexp` для записи
`"/(.*(?:%5[Cc]|\\\\).*)"` матчит:
- `/catalog%5C`;
- `/catalog%5C%5C%5C`;
- `/journal%5c`;
- `/catalog\`.

И не матчит `/catalog` и `/item/vaza`.

**Files:**
- Create: `lib/backslash-path.ts`
- Modify: `proxy.ts` (начало функции `proxy`, `config.matcher`), `tests/e2e/smoke.spec.ts`
- Test: `tests/unit/backslash-path.test.ts`

**Interfaces:**
- Produces:
  - `hasBackslash(pathname: string): boolean`;
  - `stripBackslashes(pathname: string): string` из `@/lib/backslash-path`;
  - запись `BACKSLASH_MATCHER` в `config.matcher` у `proxy.ts`.

- [ ] **Step 1:** прочитать `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`,
  разделы «Matcher» и «Negative matching». В них сказано:
  - `matcher` — константы, разбираемые на сборке;
  - поддерживаются регулярные выражения в стиле path-to-regexp.

- [ ] **Step 2: Тест** — `tests/unit/backslash-path.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import { hasBackslash, stripBackslashes } from "@/lib/backslash-path";

vi.mock("@/lib/redirects", () => ({ REDIRECTABLE: /^$/, findRedirect: vi.fn() }));

describe("stripBackslashes", () => {
  it.each([
    ["/catalog%5C", "/catalog"],
    ["/catalog%5C%5C%5C", "/catalog"],
    ["/journal%5c", "/journal"],
    ["/catalog\\", "/catalog"],
    ["/catalog/%5C", "/catalog"],
    ["/item/a%5Cb", "/item/ab"],
    ["/%5C", "/"],
    ["/%5C/evil.example", "/evil.example"],
    ["/%5C%5Cevil.example", "/evil.example"],
  ])("%s → %s", (input, expected) => {
    expect(stripBackslashes(input)).toBe(expected);
  });
});

describe("hasBackslash", () => {
  it("ловит сырой \\ и %5C в любом регистре", () => {
    expect(hasBackslash("/catalog%5C")).toBe(true);
    expect(hasBackslash("/catalog%5c")).toBe(true);
    expect(hasBackslash("/catalog\\")).toBe(true);
  });
  it("обычные адреса не трогает", () => {
    expect(hasBackslash("/catalog")).toBe(false);
    expect(hasBackslash("/item/vaza-%D0%B8")).toBe(false);
  });
});

describe("proxy: обратный слэш", () => {
  it("308 на адрес без слэшей, query сохраняется — до любых других проверок", async () => {
    const { proxy } = await import("@/proxy");
    const res = await proxy(new NextRequest("https://reliqua.ru/catalog%5C%5C%5C?utm_source=e2e"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://reliqua.ru/catalog?utm_source=e2e");
  });

  it("matcher ловит такие адреса и только их", async () => {
    const { config } = await import("@/proxy");
    // У next/dist/compiled/path-to-regexp нет типов — берём через require.
    const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as {
      pathToRegexp: (path: string) => RegExp;
    };
    const matches = (path: string) => config.matcher.some((m) => pathToRegexp(m).test(path));
    for (const bad of ["/catalog%5C", "/catalog%5C%5C%5C", "/journal%5c", "/catalog\\"]) {
      expect(matches(bad), bad).toBe(true);
    }
    for (const ok of ["/catalog", "/", "/cart", "/search"]) expect(matches(ok), ok).toBe(false);
  });
});
```

- [ ] **Step 3: Запустить — должен упасть:** `pnpm vitest run tests/unit/backslash-path.test.ts`
  Expected: FAIL «Failed to resolve import "@/lib/backslash-path"».

- [ ] **Step 4: Реализация** — `lib/backslash-path.ts`:

```ts
/**
 * Обратный слэш в пути — сырой "\" или закодированный %5C. На Vercel такие адреса
 * доходили до лаунчера и давали 500 (MODULE_NOT_FOUND …/catalog%5C.js) или
 * дубль страницы (200 на /journal%5C). proxy.ts отвечает 308 на путь без них.
 */
const BACKSLASH = /%5c|\\/gi;

export function hasBackslash(pathname: string): boolean {
  return /%5c|\\/i.test(pathname);
}

/** Путь без обратных слэшей: повторные "/" склеены (никаких //host), хвостовой "/" снят. */
export function stripBackslashes(pathname: string): string {
  const clean = `/${pathname.replace(BACKSLASH, "")}`.replace(/\/{2,}/g, "/");
  return clean.length > 1 ? clean.replace(/\/+$/, "") || "/" : clean;
}
```

  `proxy.ts`:
  - импорт `import { hasBackslash, stripBackslashes } from "@/lib/backslash-path";`;
  - начало функции `proxy` (до `let response` и до проверки `isSupabaseConfigured`):

```ts
export async function proxy(request: NextRequest) {
  // 0. Обратный слэш в пути (\ или %5C) — 308 на путь без него, до роутера:
  //    на Vercel такие адреса давали 500 или дубль страницы (lib/backslash-path.ts).
  const { pathname } = request.nextUrl;
  if (hasBackslash(pathname)) {
    const url = request.nextUrl.clone(); // query сохраняется
    url.pathname = stripBackslashes(pathname);
    return NextResponse.redirect(url, 308);
  }

  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  if (REDIRECTABLE.test(pathname)) {
```

  Ниже прежняя строка `const { pathname } = request.nextUrl;` удаляется: переменная уже есть. В
  JSDoc функции добавить пункт «0. Обратный слэш в пути — 308 (прод-баг на Vercel)».

  `config.matcher` — дописать последней записью:

```ts
    // Любой путь с обратным слэшем (сырым или %5C) — только такие запросы, а не весь сайт.
    "/(.*(?:%5[Cc]|\\\\).*)",
```

- [ ] **Step 5:** `pnpm vitest run tests/unit/backslash-path.test.ts` → PASS.

- [ ] **Step 6: e2e** — в `tests/e2e/smoke.spec.ts`:

```ts
test("обратный слэш в адресе — 308 на адрес без него, не 500 и не дубль", async ({ request }) => {
  for (const [bad, good] of [
    ["/catalog%5C", "/catalog"],
    ["/catalog%5C%5C%5C", "/catalog"],
    ["/journal%5C", "/journal"],
  ]) {
    const res = await request.get(bad, { maxRedirects: 0 });
    expect(res.status(), bad).toBe(308);
    expect(new URL(res.headers()["location"], "http://localhost").pathname, bad).toBe(good);
  }
});
```

- [ ] **Step 7:** `pnpm lint && pnpm test && pnpm build`, затем `pnpm exec playwright test smoke`.

- [ ] **Step 8: Commit:**
  - `git add lib/backslash-path.ts proxy.ts tests/unit/backslash-path.test.ts tests/e2e/smoke.spec.ts`;
  - сообщение «fix(proxy): адреса с обратным слэшем (%5C) — 308 на адрес без него вместо 500 на Vercel».

- [ ] **Step 9: Проверка после деплоя** (контроллер; задачу можно выкатить отдельно от фазы, миграций
  нет).

  Сначала preview-деплой ветки. Доступ к защищённому preview — через MCP Vercel
  `get_access_to_vercel_url` / `web_fetch_vercel_url`. После мержа — прод:

```bash
for p in /catalog%5C /catalog%5C%5C%5C /journal%5C /item%5C; do
  curl -s -o /dev/null -w "$p → %{http_code} %{redirect_url}\n" "https://reliqua.ru$p"
done
```

  Ожидается для каждой строки `308` и адрес без `%5C`. Допустим и `404`, если платформа отрежет запрос
  раньше proxy. **Не допускаются** `500` и `200`.

  Если на preview остаётся 500, не мержить. Собрать вывод `curl` и `get_runtime_logs` (MCP Vercel) и
  доложить контроллеру: значит, matcher на Vercel сопоставляется с другим видом пути, и нужен иной
  перехват.

---

### Task 1: Фото предметов прямо из Storage; сторож клиентского бандла

Сейчас фото проходит две трансформации. `imageUrl(path, { width })` даёт адрес render endpoint Supabase
(первая трансформация), а `next/image` прогоняет его через `/_next/image` (вторая — на Vercel, платная
по лимиту). Кроме того, `remotePatterns` делает `/_next/image` прокси для любых `*.supabase.co`.

После задачи:
- загрузчик сам строит `srcset` из render endpoint Supabase (`resize=contain` — без обрезки, §2.3);
- файлы из `public/` (герой, обложки журнала) идут через встроенный `/_next/image`, как раньше;
- `remotePatterns` пуст: чужие адреса `/_next/image` отклоняет с ответом 400.

Проверено по исходникам Next 16.2.9:
- `loaderFile` при `loader: "default"` допустим (`server/config.js`);
- `/_next/image` отключается только при `loader !== "default"` (`server/next-server.js`).

Поэтому `loader` не задаём.

**Files:**
- Create: `lib/images/storage-url.ts`, `lib/images/loader.ts`
- Modify: `next.config.ts` (блок `images`)
- Test: `tests/unit/image-loader.test.ts`, `tests/unit/client-bundle-guard.test.ts`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: формат адресов из `imageUrl` (`lib/supabase/storage.ts`): объект
  `…/storage/v1/object/public/item-images/<path>` и трансформация
  `…/storage/v1/render/image/public/item-images/<path>?width&quality&resize=contain`.
- Produces:
  - `STORAGE_MAX_WIDTH = 2500`;
  - `storageRenderUrl(src: string, width: number, quality?: number): string | null` из
    `@/lib/images/storage-url`;
  - default-экспорт `imageLoader(props: ImageLoaderProps): string` из `@/lib/images/loader`.

  Компоненты дальше передают в `next/image` адрес объекта (`imageUrl(path)` без `width`): нужную ширину
  выбирает загрузчик.

- [ ] **Step 1: Прочитать гайды** `03-api-reference/02-components/image.md` (разделы `loader`,
  `loaderFile`, `preload`) и `05-config/01-next-config-js/images.md`.

- [ ] **Step 2: Тест загрузчика** — `tests/unit/image-loader.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/images/loader";
import { STORAGE_MAX_WIDTH, storageRenderUrl } from "@/lib/images/storage-url";

const OBJ = "https://abc.supabase.co/storage/v1/object/public/item-images/items/a/1.jpg";
const RENDER = "https://abc.supabase.co/storage/v1/render/image/public/item-images/items/a/1.jpg";

describe("storageRenderUrl", () => {
  it("адрес объекта → трансформация нужной ширины без обрезки", () => {
    expect(storageRenderUrl(OBJ, 640)).toBe(`${RENDER}?width=640&quality=75&resize=contain`);
  });

  it("у адреса трансформации меняется только ширина", () => {
    expect(storageRenderUrl(`${RENDER}?width=700&quality=75&resize=contain`, 1080)).toBe(
      `${RENDER}?width=1080&quality=75&resize=contain`,
    );
  });

  it("ширина не больше предела Supabase", () => {
    expect(storageRenderUrl(OBJ, 3840)).toBe(
      `${RENDER}?width=${STORAGE_MAX_WIDTH}&quality=75&resize=contain`,
    );
  });

  it("локальный стек Supabase", () => {
    expect(
      storageRenderUrl("http://127.0.0.1:54321/storage/v1/object/public/item-images/x.jpg", 828),
    ).toBe(
      "http://127.0.0.1:54321/storage/v1/render/image/public/item-images/x.jpg?width=828&quality=75&resize=contain",
    );
  });

  it.each([
    "/hero-gallery.jpg",
    "/placeholder.svg",
    "https://example.com/a.jpg",
    "javascript:alert(1)",
    "blob:https://example.com/1",
    "https://abc.supabase.co/storage/v1/object/public/",
  ])("не фото из Storage — null: %s", (src) => {
    expect(storageRenderUrl(src, 640)).toBeNull();
  });
});

describe("imageLoader", () => {
  it("фото предмета — прямо из Storage", () => {
    expect(imageLoader({ src: OBJ, width: 750 })).toBe(
      `${RENDER}?width=750&quality=75&resize=contain`,
    );
  });

  it("файл из public/ — через встроенный /_next/image", () => {
    expect(imageLoader({ src: "/hero-gallery.jpg", width: 1920, quality: 75 })).toBe(
      "/_next/image?url=%2Fhero-gallery.jpg&w=1920&q=75",
    );
  });

  it.each([
    "/placeholder.svg",
    "//cdn.example.com/a.jpg",
    "https://example.com/a.jpg",
    "data:image/png;base64,AAAA",
  ])("прочее — без изменений: %s", (src) => {
    expect(imageLoader({ src, width: 640 })).toBe(src);
  });
});

describe("next.config images", () => {
  it("загрузчик подключён; Storage через /_next/image не пускаем", async () => {
    const { default: config } = await import("@/next.config");
    expect(config.images?.loaderFile).toBe("./lib/images/loader.ts");
    expect(config.images?.loader ?? "default").toBe("default");
    expect(config.images?.remotePatterns ?? []).toEqual([]);
    expect(config.images?.formats).toEqual(["image/avif", "image/webp"]);
  });
});
```

- [ ] **Step 3: Запустить — должен упасть:** `pnpm vitest run tests/unit/image-loader.test.ts`
  Expected: FAIL «Failed to resolve import "@/lib/images/loader"».

- [ ] **Step 4: Реализация** — `lib/images/storage-url.ts`:

```ts
/** Ширина, больше которой render endpoint Supabase не отдаёт. */
export const STORAGE_MAX_WIDTH = 2500;

const OBJECT = "/storage/v1/object/public/";
const RENDER = "/storage/v1/render/image/public/";

/**
 * Фото из Supabase Storage → адрес трансформации нужной ширины. Уменьшает и
 * перекодирует сам Supabase; resize=contain — без обрезки (CLAUDE.md §2.3).
 * Для всего, что не Storage, — null.
 */
export function storageRenderUrl(src: string, width: number, quality = 75): string | null {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  let path: string;
  if (url.pathname.startsWith(OBJECT)) path = RENDER + url.pathname.slice(OBJECT.length);
  else if (url.pathname.startsWith(RENDER)) path = url.pathname;
  else return null;
  if (path.length === RENDER.length) return null;
  const w = Math.min(STORAGE_MAX_WIDTH, Math.max(1, Math.round(width)));
  url.pathname = path;
  url.search = new URLSearchParams({
    width: String(w),
    quality: String(quality),
    resize: "contain",
  }).toString();
  url.hash = "";
  return url.toString();
}
```

  `lib/images/loader.ts` (директива `"use client"` — как в примере гайда для App Router):

```ts
"use client";

import type { ImageLoaderProps } from "next/image";
import { storageRenderUrl } from "./storage-url";

/** Встроенный оптимизатор принимает только качества из images.qualities (по умолчанию [75]). */
const NEXT_IMAGE_QUALITY = 75;

/**
 * Загрузчик next/image для всего сайта (images.loaderFile в next.config.ts).
 * - Фото из Supabase Storage → его render endpoint: браузер берёт картинку прямо
 *   из Storage, без второй трансформации на Vercel.
 * - Файлы из public/ (герой, обложки журнала) → встроенный /_next/image.
 * - SVG, blob:, data: и чужие адреса — как есть.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  const storage = storageRenderUrl(src, width, quality ?? 75);
  if (storage) return storage;
  if (!src.startsWith("/") || src.startsWith("//") || src.toLowerCase().endsWith(".svg")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${NEXT_IMAGE_QUALITY}`;
}
```

  `next.config.ts` — блок `images` целиком:

```ts
  images: {
    // Фото предметов берёт загрузчик прямо из Supabase Storage (render endpoint,
    // resize=contain). Встроенный оптимизатор — только для файлов из public/;
    // remotePatterns пуст, поэтому чужие адреса /_next/image отклоняет (400).
    loaderFile: "./lib/images/loader.ts",
    formats: ["image/avif", "image/webp"],
  },
```

- [ ] **Step 5:** `pnpm vitest run tests/unit/image-loader.test.ts` → PASS.

- [ ] **Step 6: Сторож клиентского бандла** — `tests/unit/client-bundle-guard.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Клиентские модули не тянут zod и lib/validation/* (тяжёлый бандл, серверные
 * схемы). Обход транзитивный: от файла с "use client" по относительным и @/
 * импортам. Файлы с "use server" не обходим — в клиент уходит только ссылка на action.
 */
const ROOT = path.resolve(__dirname, "../..");
const DIRECTIVE = (name: string) =>
  new RegExp(`^(?:\\s*(?://[^\\n]*|/\\*[\\s\\S]*?\\*/))*\\s*["']${name}["']`);
const CLIENT = DIRECTIVE("use client");
const SERVER = DIRECTIVE("use server");
const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^;'"]*?\sfrom\s+)?["']([^"']+)["']/gm;
const VALIDATION = `${path.sep}lib${path.sep}validation${path.sep}`;

const rel = (f: string) => path.relative(ROOT, f);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

function resolveImport(spec: string, from: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

export function violations(entry: string): string[] {
  const seen = new Set<string>();
  const bad: string[] = [];
  const stack: [string, string[]][] = [[entry, [rel(entry)]]];
  while (stack.length > 0) {
    const [file, chain] = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    if (file !== entry && SERVER.test(src)) continue;
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[1];
      const target = resolveImport(spec, file);
      if (spec === "zod" || spec.startsWith("zod/") || (target !== null && target.includes(VALIDATION))) {
        bad.push([...chain, spec].join(" → "));
        continue;
      }
      if (target) stack.push([target, [...chain, rel(target)]]);
    }
  }
  return bad;
}

const clientFiles = ["app", "components", "lib"]
  .flatMap((d) => walk(path.join(ROOT, d)))
  .filter((f) => CLIENT.test(readFileSync(f, "utf8")));

describe("клиентский бандл без zod и lib/validation", () => {
  it("сторож видит клиентские файлы", () => {
    expect(clientFiles.length).toBeGreaterThan(30);
  });

  it("сторож ловит транзитивный импорт zod", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "client-guard-"));
    writeFileSync(path.join(dir, "Bad.tsx"), `"use client";\nimport { x } from "./helper";\nexport const y = x;\n`);
    writeFileSync(path.join(dir, "helper.ts"), `import { z } from "zod";\nexport const x = z.string();\n`);
    expect(violations(path.join(dir, "Bad.tsx"))).toHaveLength(1);
  });

  it.each(clientFiles.map((f) => [rel(f), f]))("%s", (_name, file) => {
    expect(violations(file)).toEqual([]);
  });
});
```

- [ ] **Step 7:** `pnpm vitest run tests/unit/client-bundle-guard.test.ts` → PASS (на 2026-12-06 сторож
  нашёл 42 клиентских файла и 0 нарушений). Если есть нарушения — это не задача фазы: записать цепочку из
  сообщения теста в отчёт контроллеру. В этом случае `it.each` не коммитить красным: пометить нарушающий
  файл `it.skip` с комментарием-ссылкой на отчёт.

- [ ] **Step 8: e2e** — в конец `tests/e2e/smoke.spec.ts`:

```ts
test("картинки: фото предметов — прямо из Storage, файлы сайта — через /_next/image", async ({ page, request }) => {
  await page.goto("/catalog");
  const srcset = (await page.locator('a[href^="/item/"] img').first().getAttribute("srcset")) ?? "";
  test.skip(!srcset || srcset.includes("placeholder.svg"), "Storage не настроен — у карточек заглушка");
  expect(srcset).toContain("/storage/v1/render/image/public/");
  expect(srcset).not.toContain("/_next/image");

  await page.goto("/");
  const hero = (await page.locator('img[srcset*="hero-gallery"]').first().getAttribute("srcset")) ?? "";
  expect(hero).toContain("/_next/image?url=%2Fhero-gallery.jpg");

  const local = await request.get("/_next/image?url=%2Fhero-gallery.jpg&w=640&q=75");
  expect(local.status()).toBe(200);
  expect(local.headers()["content-type"]).toMatch(/^image\//);

  const remote = encodeURIComponent("https://abc.supabase.co/storage/v1/object/public/item-images/x.jpg");
  expect((await request.get(`/_next/image?url=${remote}&w=640&q=75`)).status()).toBe(400);
});
```

- [ ] **Step 9:** `pnpm lint && pnpm test && pnpm build`. Затем `pnpm test:e2e` (smoke, a11y,
  visual). Снимки маскируют `img`, поэтому визуальные тесты должны остаться зелёными без обновления.
  В DevTools на карточке предмета проверить, что фото грузятся с `…/render/image/public/…?width=…`.

- [ ] **Step 10: Commit:**
  - `git add lib/images next.config.ts tests/unit/image-loader.test.ts tests/unit/client-bundle-guard.test.ts tests/e2e/smoke.spec.ts`;
  - сообщение «perf(images): фото предметов прямо из Supabase Storage, /_next/image только для public; сторож клиентского бандла».

---

### Task 2: Шрифты в репозитории

`next/font/google` скачивает шрифты на сборке и периодически падает (CLAUDE.md §14, «Известная
нестабильность сборки»). Переводим Manrope и Playfair Display на `next/font/local`. Файлы: WOFF2 с
подмножеством «латиница + кириллица + типографика» и вариативной осью веса.

Лицензии:
- Manrope — OFL без Reserved Font Name.
- У Playfair Display в OFL есть Reserved Font Name «Playfair Display». Изменённую версию (подмножество)
  под этим именем распространять нельзя, поэтому семейство переименовываем в «Reliqua Display».
  Copyright и лицензию сохраняем.

Решение за владельцем (см. «Выкатка»). Запасной вариант по OFL-FAQ: чистая конвертация в WOFF2 без
подмножества может сохранить имя, но файл будет крупнее.

**Files:**
- Create:
  - `app/fonts/manrope.woff2`, `app/fonts/reliqua-display.woff2`;
  - `app/fonts/Manrope-OFL.txt`, `app/fonts/PlayfairDisplay-OFL.txt`.
- Modify: `app/layout.tsx` (импорт и два объявления шрифтов)
- Test: `tests/unit/fonts.test.ts`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: CSS-переменные `--ff-sans` и `--ff-display`, на которые опирается `app/globals.css`.
- Produces: те же переменные, имена констант `sans` и `display` в layout не меняются.

- [ ] **Step 1:** прочитать `03-api-reference/02-components/font.md`, раздел «Local fonts»:
  `src` относительно файла, `weight` — строка-диапазон для вариативного шрифта, `adjustFontFallback`
  принимает `'Arial' | 'Times New Roman' | false`.

- [ ] **Step 2: Прогнать визуальные снимки до изменений:** `pnpm exec playwright test visual`. Они
  должны быть зелёными: это база для сравнения.

- [ ] **Step 3: Тест** — `tests/unit/fonts.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const read = (p: string) => readFileSync(path.join(ROOT, p));

/** Таблица name из WOFF2: каталог таблиц (UIntBase128) → brotli → смещение name. */
function nameTable(buf: Buffer): Buffer {
  const numTables = buf.readUInt16BE(12);
  const compressedLength = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if ((b & 0x80) === 0) return v;
    }
    throw new Error("битый UIntBase128");
  };
  let offset = 0;
  let nameAt = -1;
  let nameLength = 0;
  for (let t = 0; t < numTables; t++) {
    const flags = buf[p++];
    const tag = flags & 0x3f;
    if (tag === 63) p += 4;
    const version = flags >> 6;
    const orig = base128();
    // glyf (10) и loca (11) преобразованы при версии 0, остальные таблицы — при версии ≠ 0.
    const transformed = tag === 10 || tag === 11 ? version === 0 : version !== 0;
    const length = transformed ? base128() : orig;
    if (tag === 5) {
      nameAt = offset;
      nameLength = length;
    }
    offset += length;
  }
  expect(nameAt).toBeGreaterThanOrEqual(0);
  const data = brotliDecompressSync(buf.subarray(p, p + compressedLength));
  return data.subarray(nameAt, nameAt + nameLength);
}

function names(table: Buffer): { id: number; text: string }[] {
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);
  const out: { id: number; text: string }[] = [];
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const platform = table.readUInt16BE(r);
    const id = table.readUInt16BE(r + 6);
    const length = table.readUInt16BE(r + 8);
    const start = strings + table.readUInt16BE(r + 10);
    const raw = Buffer.from(table.subarray(start, start + length));
    out.push({ id, text: platform === 1 ? raw.toString("latin1") : raw.swap16().toString("utf16le") });
  }
  return out;
}

// Copyright, товарный знак, производитель, дизайнер, описание, URL, лицензия — там «Playfair» законно.
const CREDIT_IDS = new Set([0, 7, 8, 9, 10, 11, 12, 13, 14]);

describe("шрифты лежат в репозитории", () => {
  it("layout не ходит в Google Fonts", () => {
    const src = read("app/layout.tsx").toString("utf8");
    expect(src).not.toContain("next/font/google");
    expect(src).toContain("next/font/local");
  });

  it.each([
    ["app/fonts/manrope.woff2", "Manrope"],
    ["app/fonts/reliqua-display.woff2", "Reliqua Display"],
  ])("%s — WOFF2 семейства %s", (file, family) => {
    const buf = read(file);
    expect(buf.subarray(0, 4).toString("latin1")).toBe("wOF2");
    expect(buf.length).toBeGreaterThan(10_000);
    expect(buf.length).toBeLessThan(200_000);
    const families = names(nameTable(buf)).filter((n) => n.id === 1 || n.id === 16).map((n) => n.text);
    expect(families).toContain(family);
  });

  it("изменённый Playfair не называет себя Playfair (Reserved Font Name, OFL)", () => {
    const left = names(nameTable(read("app/fonts/reliqua-display.woff2"))).filter(
      (n) => !CREDIT_IDS.has(n.id) && n.text.includes("Playfair"),
    );
    expect(left).toEqual([]);
  });

  it.each(["app/fonts/Manrope-OFL.txt", "app/fonts/PlayfairDisplay-OFL.txt"])("%s — текст OFL 1.1", (file) => {
    expect(read(file).toString("utf8")).toContain("SIL Open Font License, Version 1.1");
  });
});
```

- [ ] **Step 4: Запустить — должен упасть:** `pnpm vitest run tests/unit/fonts.test.ts`
  Expected: FAIL (ENOENT `app/fonts/manrope.woff2`, layout содержит `next/font/google`).

- [ ] **Step 5: Собрать шрифты** вне репозитория. Скачанные файлы лежат в отдельной папке `src/`,
  скрипты — в `tools/`, Python запускается с `-I`.

```bash
F=/tmp/reliqua-fonts
mkdir -p "$F/src" "$F/out" "$F/tools"
python3 -m venv "$F/venv"
"$F/venv/bin/pip" install --quiet "fonttools[woff]>=4.50,<5"
G=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -fsSL -o "$F/src/Manrope.ttf"         "$G/manrope/Manrope%5Bwght%5D.ttf"
curl -fsSL -o "$F/src/Manrope-OFL.txt"     "$G/manrope/OFL.txt"
curl -fsSL -o "$F/src/Playfair.ttf"        "$G/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf"
curl -fsSL -o "$F/src/Playfair-OFL.txt"    "$G/playfairdisplay/OFL.txt"
```

  Если `raw.githubusercontent.com` закрыт прокси (403 или `request blocked`), остановиться и доложить
  контроллеру: хост для окружения согласует он. Окружение самому не менять.

  `$F/tools/rename.py`:

```python
"""Playfair Display → Reliqua Display (Reserved Font Name по OFL). Copyright и лицензию не трогаем."""
import sys
from fontTools.ttLib import TTFont

CREDIT_IDS = {0, 7, 8, 9, 10, 11, 12, 13, 14}
src, dst = sys.argv[1], sys.argv[2]
font = TTFont(src)
for rec in font["name"].names:
    if rec.nameID in CREDIT_IDS:
        continue
    text = rec.toUnicode()
    new = text.replace("Playfair Display", "Reliqua Display").replace("PlayfairDisplay", "ReliquaDisplay")
    if new != text:
        rec.string = new
left = [(r.nameID, r.toUnicode()) for r in font["name"].names
        if r.nameID not in CREDIT_IDS and "Playfair" in r.toUnicode()]
if left:
    sys.exit(f"Остались имена с Playfair: {left}")
font.save(dst)
print("переименовано:", dst)
```

  `$F/tools/check_cmap.py`:

```python
"""Какие нужные витрине символы есть в шрифте (подмножество может их не содержать)."""
import sys
from fontTools.ttLib import TTFont

NEED = {0x20BD: "₽", 0x2116: "№", 0x0401: "Ё", 0x0451: "ё", 0x00AB: "«", 0x00BB: "»",
        0x2014: "—", 0x2026: "…", 0x00D7: "×", 0x2300: "⌀", 0x2726: "✦"}
for path in sys.argv[1:]:
    cmap = TTFont(path).getBestCmap()
    missing = [f"U+{cp:04X} {ch}" for cp, ch in NEED.items() if cp not in cmap]
    print(path, "— нет:", ", ".join(missing) if missing else "все на месте")
```

  Сборка:

```bash
F=/tmp/reliqua-fonts; cd "$F/out"
set -f  # звёздочки в $SUB — значения опций, не маски файлов
UNI="U+0000-00FF,U+0100-017F,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0301,U+0304,U+0308,U+0329,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2000-206F,U+20AC,U+20BD,U+2116,U+2122,U+2191,U+2193,U+2212,U+2215,U+2300,U+2726,U+FEFF,U+FFFD"
SUB="--unicodes=$UNI --layout-features=* --name-IDs=* --name-legacy --name-languages=* --flavor=woff2"
"$F/venv/bin/fonttools" varLib.instancer "$F/src/Playfair.ttf" wght=400:700 -o "$F/out/playfair-400-700.ttf" \
  || cp "$F/src/Playfair.ttf" "$F/out/playfair-400-700.ttf"
"$F/venv/bin/python" -I "$F/tools/rename.py" "$F/out/playfair-400-700.ttf" "$F/out/reliqua-display.ttf"
"$F/venv/bin/pyftsubset" "$F/src/Manrope.ttf" $SUB --output-file="$F/out/manrope.woff2"
"$F/venv/bin/pyftsubset" "$F/out/reliqua-display.ttf" $SUB --output-file="$F/out/reliqua-display.woff2"
"$F/venv/bin/python" -I "$F/tools/check_cmap.py" "$F/out/manrope.woff2" "$F/out/reliqua-display.woff2"
ls -l "$F/out"/*.woff2
```

  Если инстансер упал и скопирован полный диапазон, в Step 6 у `reliquaDisplay` указать
  `weight: "400 900"`. Вывод `check_cmap.py` (каких символов нет) сохранить для отчёта. Сейчас
  символы ₽ и № в Manrope и Playfair не проверены. Если их нет, браузер возьмёт их из системного шрифта:
  это не ошибка, но отметить в отчёте.

```bash
cd /home/user/antik && mkdir -p app/fonts
cp /tmp/reliqua-fonts/out/manrope.woff2 /tmp/reliqua-fonts/out/reliqua-display.woff2 app/fonts/
cp /tmp/reliqua-fonts/src/Manrope-OFL.txt app/fonts/Manrope-OFL.txt
cp /tmp/reliqua-fonts/src/Playfair-OFL.txt app/fonts/PlayfairDisplay-OFL.txt
```

- [ ] **Step 6: layout** — в `app/layout.tsx` заменить `import { Manrope, Playfair_Display } from "next/font/google";`
  и оба объявления шрифтов:

```ts
import localFont from "next/font/local";
```

```ts
// Шрифты лежат в репозитории (app/fonts, OFL 1.1): сборка не зависит от Google Fonts.
// Body / UI — Manrope, вариативный 200–800.
const sans = localFont({
  src: "./fonts/manrope.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--ff-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

// Display — Playfair Display, переименованный в «Reliqua Display» (Reserved Font Name по OFL).
const display = localFont({
  src: "./fonts/reliqua-display.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--ff-display",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
```

  `className` у `<html>` не меняется. В комментарии-шапке `app/globals.css` слова «Playfair» и
  «Manrope» оставить: это описание дизайна.

- [ ] **Step 7:** `pnpm vitest run tests/unit/fonts.test.ts` → PASS.

- [ ] **Step 8: e2e** — в `tests/e2e/smoke.spec.ts`:

```ts
test("шрифты свои: заголовок и текст набраны загруженными гарнитурами, не запасными", async ({ page }) => {
  await page.goto("/");
  const r = await page.evaluate(async () => {
    await document.fonts.ready;
    const clean = (s: string) => s.replace(/["']/g, "").trim();
    const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => clean(f.family));
    const first = (el: Element) => clean(getComputedStyle(el).fontFamily.split(",")[0]);
    return { loaded, h1: first(document.querySelector("h1")!), body: first(document.body) };
  });
  for (const family of [r.h1, r.body]) {
    expect(family).not.toMatch(/Fallback/);
    expect(r.loaded).toContain(family);
  }
});
```

- [ ] **Step 9:** `pnpm lint && pnpm test && pnpm build`. Сборка больше не обращается к
  `fonts.googleapis.com`. Затем `pnpm test:e2e`. Если визуальные снимки разошлись больше порога:
  - открыть diff в `test-results/`;
  - сдвиги на единицы пикселей из-за метрик запасного шрифта (`adjustFontFallback`) допустимы — обновить
    снимки по одному;
  - другая гарнитура или вес — ошибка, искать причину.

- [ ] **Step 10: Commit:**
  - `git add app/fonts app/layout.tsx tests/unit/fonts.test.ts tests/e2e/smoke.spec.ts` (и снимки, если
    обновлялись);
  - сообщение «build(fonts): Manrope и Playfair (как Reliqua Display) из репозитория вместо Google Fonts».

---

### Task 3: Цели Метрики с параметрами; новые цели

**Files:**
- Modify: `lib/analytics.ts`, `components/analytics/TrackedLink.tsx`
- Test: `tests/unit/analytics-goals.test.ts`, `tests/unit/tracked-link.test.ts` (новый)

**Interfaces:**
- Produces:
  - `Goal` дополнен значениями `"share_click" | "sticky_cta_click" | "lightbox_open"`;
  - `type GoalParams = Record<string, string>`;
  - `reachGoal(goal: Goal, params?: GoalParams): void`;
  - у `TrackedLink` новый необязательный проп `params?: GoalParams`.

- [ ] **Step 1: Тест** — дописать в `describe("reachGoal")` файла `tests/unit/analytics-goals.test.ts`:

```ts
  it("передаёт параметры цели в Метрику и GA", () => {
    reachGoal("messenger_click", { channel: "telegram", place: "item" });
    expect(window.ym).toHaveBeenCalledWith(114910294, "reachGoal", "messenger_click", {
      channel: "telegram",
      place: "item",
    });
    expect(window.gtag).toHaveBeenCalledWith("event", "messenger_click", { channel: "telegram", place: "item" });
  });
  it("параметры тоже только с согласием", () => {
    localStorage.setItem("antik-cookie-consent", "necessary");
    reachGoal("share_click", { network: "vk" });
    expect(window.ym).not.toHaveBeenCalled();
  });
```

  Новый `tests/unit/tracked-link.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { TrackedLink } from "@/components/analytics/TrackedLink";

let root: Root;
let host: HTMLDivElement;
const stopNavigation = (e: Event) => e.preventDefault();

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  document.addEventListener("click", stopNavigation, true);
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.removeEventListener("click", stopNavigation, true);
});

describe("TrackedLink", () => {
  it("цель без параметров", () => {
    act(() => root.render(createElement(TrackedLink, { href: "tel:+70000000000", goal: "phone_click" }, "Позвонить")));
    host.querySelector("a")!.click();
    expect(reachGoal).toHaveBeenCalledWith("phone_click", undefined);
    expect(host.querySelector("a")!.getAttribute("target")).toBeNull();
  });

  it("цель с параметрами; внешняя ссылка — в новой вкладке", () => {
    const params = { channel: "telegram", place: "item" };
    act(() =>
      root.render(
        createElement(TrackedLink, { href: "https://t.me/test_channel", goal: "messenger_click", params }, "Telegram"),
      ),
    );
    const a = host.querySelector("a")!;
    a.click();
    expect(reachGoal).toHaveBeenCalledWith("messenger_click", params);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
```

- [ ] **Step 2: Запустить — должен упасть:** `pnpm vitest run tests/unit/analytics-goals.test.ts tests/unit/tracked-link.test.ts`
  Expected: FAIL. `ym` вызван без 4-го аргумента; `reachGoal` вызван с одним аргументом. TS-ошибки
  `"share_click"` vitest не ловит, их поймает `pnpm build`.

- [ ] **Step 3: Реализация.** В `lib/analytics.ts`:
  - тип `Goal`:

```ts
export type Goal =
  | "lead_cart" | "lead_offer" | "lead_media" | "lead_sell" | "lead_sourcing" | "lead_waitlist"
  | "subscribe" | "phone_click" | "email_click" | "messenger_click"
  | "share_click" | "sticky_cta_click" | "lightbox_open";

/** Параметры цели: канал, место на странице. Только служебные строки, без ПДн. */
export type GoalParams = Record<string, string>;
```

  - функцию `reachGoal` (JSDoc над ней оставить):

```ts
export function reachGoal(goal: Goal, params?: GoalParams): void {
  if (typeof window === "undefined" || readConsent() !== "all") return;
  const id = Number(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID);
  const extra = params ? [params] : [];
  try {
    if (id && window.ym) window.ym(id, "reachGoal", goal, ...extra);
    window.gtag?.("event", goal, ...extra);
  } catch {
    /* аналитика не должна ломать форму */
  }
}
```

  `components/analytics/TrackedLink.tsx` целиком:

```tsx
"use client";

import type { ReactNode } from "react";
import { reachGoal, type Goal, type GoalParams } from "@/lib/analytics";

export function TrackedLink(props: {
  href: string;
  goal: Goal;
  params?: GoalParams;
  className?: string;
  children: ReactNode;
}) {
  const external = props.href.startsWith("https://");
  return (
    <a
      href={props.href}
      className={props.className}
      onClick={() => reachGoal(props.goal, props.params)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {props.children}
    </a>
  );
}
```

- [ ] **Step 4:** `pnpm vitest run tests/unit/analytics-goals.test.ts tests/unit/tracked-link.test.ts` → PASS;
  `pnpm lint && pnpm build`.

- [ ] **Step 5: Commit:**
  - `git add lib/analytics.ts components/analytics/TrackedLink.tsx tests/unit/analytics-goals.test.ts tests/unit/tracked-link.test.ts`;
  - сообщение «feat(analytics): параметры целей; цели share_click, sticky_cta_click, lightbox_open».

---

### Task 4: RichText — списки, жирный, курсив, ссылки, цитаты; журнал через RichText

Текущий `RichText` превращает в `<h2>` весь блок, начинающийся с `## `. Если сразу под заголовком без
пустой строки идёт абзац, он попадает в заголовок. Так происходит в seed «Фарфор»:
`"## На что смотреть\n…"`, и в «Модерне». Журнал вообще рендерит тело простым `split` на абзацы:
заголовков и ссылок там нет.

Решение: разбор в чистую функцию, которая возвращает дерево. Рендер — только React-элементами, без
`dangerouslySetInnerHTML`. Ссылки пропускаются через белый список:
- внутренний путь;
- якорь;
- `http(s)`, `mailto`, `tel`.

Всё остальное (`javascript:`, `data:`, `//host`, `/\host`, пробелы, кавычки, управляющие символы)
остаётся просто текстом подписи.

**Files:**
- Create: `lib/content/rich-text.ts`
- Modify: `components/content/RichText.tsx` (целиком), `app/(storefront)/journal/[slug]/page.tsx`
  (тело статьи), `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`
- Test: `tests/unit/rich-text.test.ts`, `tests/unit/rich-text-render.test.ts`

**Interfaces:**
- Produces:
  - `parseRichText(text: string | null | undefined): Block[]`;
  - `parseInline(src: string): Inline[]`;
  - `safeHref(raw: string): { href: string; external: boolean } | null`;
  - типы `Block` и `Inline` из `@/lib/content/rich-text`;
  - компонент `RichText({ text, className? })` (сигнатура прежняя);
  - e2e-хелпер `firstJournalPath(page)`.

Синтаксис для владельца:

| Запись | Результат |
|---|---|
| `## …` / `### …` в начале строки | заголовок h2 / h3 |
| строки подряд | абзац, перевод строки → `<br>` |
| пустая строка | новый блок |
| `- …`, `* …` или `• …` в начале строки | маркированный список |
| `1. …` или `1) …` в начале строки | нумерованный список |
| `> …` в начале строки | цитата |
| `**жирный**`, `*курсив*` | выделение текста |
| `[подпись](https://example.org/)` | ссылка |

- [ ] **Step 1: Тест разбора** — `tests/unit/rich-text.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseInline, parseRichText, safeHref } from "@/lib/content/rich-text";

const t = (text: string) => ({ type: "text", text });

describe("parseRichText — блоки", () => {
  it("заголовок и абзац под ним без пустой строки — два блока (баг seed «Фарфор»)", () => {
    expect(parseRichText("## На что смотреть\nКлеймо, роспись и глазурь.")).toEqual([
      { type: "heading", level: 2, children: [t("На что смотреть")] },
      { type: "paragraph", lines: [[t("Клеймо, роспись и глазурь.")]] },
    ]);
  });

  it("### — заголовок третьего уровня", () => {
    expect(parseRichText("### Клейма")).toEqual([{ type: "heading", level: 3, children: [t("Клейма")] }]);
  });

  it("строки абзаца сохраняются, пустая строка начинает новый абзац; CRLF не мешает", () => {
    expect(parseRichText("Первая\r\nвторая\r\n\r\nТретья")).toEqual([
      { type: "paragraph", lines: [[t("Первая")], [t("вторая")]] },
      { type: "paragraph", lines: [[t("Третья")]] },
    ]);
  });

  it("маркированный и нумерованный списки", () => {
    expect(parseRichText("- Клеймо\n* Роспись\n• Глазурь\n\n1. Осмотр\n2) Атрибуция")).toEqual([
      { type: "list", ordered: false, items: [[t("Клеймо")], [t("Роспись")], [t("Глазурь")]] },
      { type: "list", ordered: true, items: [[t("Осмотр")], [t("Атрибуция")]] },
    ]);
  });

  it("цитата из нескольких строк; пустая строка цитаты пропускается", () => {
    expect(parseRichText("> Вещь живёт,\n>\n> пока её помнят")).toEqual([
      { type: "quote", lines: [[t("Вещь живёт,")], [t("пока её помнят")]] },
    ]);
  });

  it("год в начале строки — не список", () => {
    expect(parseRichText("1812. Пожар Москвы")).toEqual([{ type: "paragraph", lines: [[t("1812. Пожар Москвы")]] }]);
  });

  it("пусто — пустой массив", () => {
    expect(parseRichText(null)).toEqual([]);
    expect(parseRichText("  \n\n ")).toEqual([]);
  });
});

describe("parseInline", () => {
  it("жирный и курсив", () => {
    expect(parseInline("**Кузнецов** и *Гарднер*")).toEqual([
      { type: "strong", children: [t("Кузнецов")] },
      t(" и "),
      { type: "em", children: [t("Гарднер")] },
    ]);
  });

  it("звёздочки с пробелами — не курсив", () => {
    expect(parseInline("2 * 3 * 4")).toEqual([t("2 * 3 * 4")]);
  });

  it("внутренняя ссылка", () => {
    expect(parseInline("см. [каталог](/catalog?category=farfor)")).toEqual([
      t("см. "),
      { type: "link", href: "/catalog?category=farfor", external: false, children: [t("каталог")] },
    ]);
  });

  it("внешняя ссылка со скобками в адресе", () => {
    const raw = "https://ru.wikipedia.org/wiki/Гжель_(посёлок)";
    expect(parseInline(`[Гжель](${raw}).`)).toEqual([
      { type: "link", href: new URL(raw).href, external: true, children: [t("Гжель")] },
      t("."),
    ]);
  });

  it.each([
    "[клик](javascript:alert(1))",
    "[клик](//evil.example)",
    "[клик](data:text/html,x)",
  ])("опасный адрес — остаётся текст подписи: %s", (src) => {
    expect(parseInline(src)).toEqual([t("клик")]);
  });

  it("подпись со скобкой [ — не ссылка", () => {
    expect(parseInline("[[x]](/a)")).toEqual([t("[[x]](/a)")]);
  });
});

describe("safeHref", () => {
  it.each([
    ["/catalog", { href: "/catalog", external: false }],
    ["#provenance", { href: "#provenance", external: false }],
    ["mailto:hello@example.com", { href: "mailto:hello@example.com", external: false }],
    ["tel:+70000000000", { href: "tel:+70000000000", external: false }],
    ["https://example.com/a", { href: "https://example.com/a", external: true }],
  ])("пропускает %s", (raw, expected) => {
    expect(safeHref(raw)).toEqual(expected);
  });

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "vbscript:x",
    "data:text/html,x",
    "//evil.example",
    "/\\evil.example",
    "/a b",
    "/a\u0000b",
    "https://example.com/\"onmouseover=x",
    "catalog",
    "",
  ])("отклоняет %j", (raw) => {
    expect(safeHref(raw)).toBeNull();
  });
});
```

- [ ] **Step 2: Запустить — должен упасть:** `pnpm vitest run tests/unit/rich-text.test.ts`
  Expected: FAIL «Failed to resolve import "@/lib/content/rich-text"».

- [ ] **Step 3: Реализация** — `lib/content/rich-text.ts`:

```ts
/**
 * Разбор редакционного текста (журнал, лендинги) в дерево. Рендер — только
 * React-элементами (components/content/RichText.tsx), без HTML-строк.
 * Синтаксис — подмножество Markdown, см. docs/plans/2026-12-06-faza-3-vitrina.md, Task 4.
 */
export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; external: boolean; children: Inline[] };

export type Block =
  | { type: "heading"; level: 2 | 3; children: Inline[] }
  | { type: "paragraph"; lines: Inline[][] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "quote"; lines: Inline[][] };

const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^[-*•]\s+(.+)$/;
const ORDERED = /^\d{1,3}[.)]\s+(.+)$/;
const QUOTE = /^>\s?(.*)$/;

export function parseRichText(text: string | null | undefined): Block[] {
  if (!text) return [];
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/)) {
    let open: Block | null = null;
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;

      const heading = HEADING.exec(line);
      if (heading) {
        blocks.push({
          type: "heading",
          level: heading[1].length === 2 ? 2 : 3,
          children: parseInline(heading[2].trim()),
        });
        open = null;
        continue;
      }

      const bullet = BULLET.exec(line);
      const numbered = bullet ? null : ORDERED.exec(line);
      const listMatch = bullet ?? numbered;
      if (listMatch) {
        const ordered = !bullet;
        const item = parseInline(listMatch[1].trim());
        if (open && open.type === "list" && open.ordered === ordered) {
          open.items.push(item);
        } else {
          open = { type: "list", ordered, items: [item] };
          blocks.push(open);
        }
        continue;
      }

      const quote = QUOTE.exec(line);
      if (quote) {
        const body = quote[1].trim();
        if (!body) continue;
        if (open && open.type === "quote") {
          open.lines.push(parseInline(body));
        } else {
          open = { type: "quote", lines: [parseInline(body)] };
          blocks.push(open);
        }
        continue;
      }

      if (open && open.type === "paragraph") {
        open.lines.push(parseInline(line));
      } else {
        open = { type: "paragraph", lines: [parseInline(line)] };
        blocks.push(open);
      }
    }
  }
  return blocks;
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ type: "text", text: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ type: "strong", children: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    } else if (ch === "*") {
      const end = findEmEnd(src, i + 1);
      if (end > 0) {
        flush();
        out.push({ type: "em", children: parseInline(src.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    } else if (ch === "[") {
      const link = readLink(src, i);
      if (link) {
        flush();
        const children = parseInline(link.label);
        const safe = safeHref(link.href);
        if (safe) out.push({ type: "link", href: safe.href, external: safe.external, children });
        else out.push(...children); // опасный адрес — остаётся подпись
        i = link.end;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return mergeText(out);
}

/** Закрывающая * курсива: не после пробела и не часть **. Открывающая — не перед пробелом. */
function findEmEnd(src: string, from: number): number {
  if (from >= src.length || /\s/.test(src[from])) return -1;
  for (let j = from + 1; j < src.length; j++) {
    if (src[j] === "*" && src[j + 1] !== "*" && !/\s/.test(src[j - 1])) return j;
  }
  return -1;
}

/** [подпись](адрес); скобки в адресе считаются по глубине (адреса Википедии). */
function readLink(src: string, start: number): { label: string; href: string; end: number } | null {
  const close = src.indexOf("]", start + 1);
  if (close < 0 || src[close + 1] !== "(") return null;
  const label = src.slice(start + 1, close);
  if (!label.trim() || label.includes("[")) return null;
  let depth = 0;
  for (let j = close + 1; j < src.length; j++) {
    if (src[j] === "(") depth++;
    else if (src[j] === ")" && --depth === 0) {
      return { label, href: src.slice(close + 2, j).trim(), end: j + 1 };
    }
  }
  return null;
}

function mergeText(nodes: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const node of nodes) {
    const last = out[out.length - 1];
    if (node.type === "text" && last && last.type === "text") last.text += node.text;
    else out.push(node);
  }
  return out;
}

/**
 * Белый список адресов: внутренний путь (не //host и не /\host), якорь,
 * http(s), mailto, tel. Пробелы, кавычки, < > \ и управляющие символы — отказ.
 */
export function safeHref(raw: string): { href: string; external: boolean } | null {
  const href = raw.trim();
  if (!href) return null;
  for (let k = 0; k < href.length; k++) {
    const code = href.charCodeAt(k);
    if (code < 0x20 || code === 0x7f) return null;
  }
  if (/[\s\\<>"']/.test(href)) return null;
  if (/^\/(?![/\\])/.test(href)) return { href, external: false };
  if (/^#[\w-]+$/.test(href)) return { href, external: false };
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol === "https:" || url.protocol === "http:") return { href: url.href, external: true };
  if (url.protocol === "mailto:" || url.protocol === "tel:") return { href, external: false };
  return null;
}
```

  Почему `" JavaScript:alert(1)"` отклоняется: после `trim()` это `JavaScript:alert(1)`. Скобок,
  пробелов и кавычек нет, поэтому строка доходит до `new URL`. Там протокол приводится к нижнему
  регистру, `javascript:` не в белом списке → null.

- [ ] **Step 4:** `pnpm vitest run tests/unit/rich-text.test.ts` → PASS.

- [ ] **Step 5: Тест рендера** — `tests/unit/rich-text-render.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className, "data-next-link": "" }, props.children as never),
}));

import { RichText } from "@/components/content/RichText";

const html = (text: string | null) => renderToStaticMarkup(createElement(RichText, { text }));

describe("RichText", () => {
  it("заголовок не глотает абзац", () => {
    const out = html("## На что смотреть\nКлеймо, роспись и глазурь.");
    expect(out).toContain(">На что смотреть</h2>");
    expect(out).toContain("<p>Клеймо, роспись и глазурь.</p>");
  });

  it("строки абзаца — через <br/>", () => {
    expect(html("Первая\nвторая")).toContain("<p>Первая<br/>вторая</p>");
  });

  it("списки и цитата", () => {
    const out = html("- раз\n- два\n\n1. первый\n\n> цитата");
    expect(out).toMatch(/<ul class="[^"]*list-disc[^"]*"><li>раз<\/li><li>два<\/li><\/ul>/);
    expect(out).toMatch(/<ol class="[^"]*list-decimal[^"]*"><li>первый<\/li><\/ol>/);
    expect(out).toMatch(/<blockquote class="[^"]*">цитата<\/blockquote>/);
  });

  it("внутренняя ссылка — next/link, внешняя — новая вкладка, mailto — обычная", () => {
    const out = html("[каталог](/catalog) [вики](https://example.com/w) [почта](mailto:hello@example.com)");
    expect(out).toMatch(/<a href="\/catalog"[^>]*data-next-link=""/);
    expect(out).toContain('href="https://example.com/w"');
    expect(out).toMatch(/href="https:\/\/example.com\/w"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
    expect(out).toMatch(/<a href="mailto:hello@example.com" class="[^"]*">почта<\/a>/);
  });

  it("опасные ссылки и HTML не проходят", () => {
    const out = html("[клик](javascript:alert(1)) <script>alert(1)</script> **жир**");
    expect(out).not.toContain("javascript:");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
    expect(out).toContain("<strong");
  });

  it("пустой текст — ничего", () => {
    expect(html("   ")).toBe("");
    expect(html(null)).toBe("");
  });
});
```

- [ ] **Step 6: Запустить — должен упасть:** `pnpm vitest run tests/unit/rich-text-render.test.ts`
  Expected: FAIL. Абзац попадает в `<h2>`, списков и ссылок нет.

- [ ] **Step 7: Реализация** — `components/content/RichText.tsx` целиком:

```tsx
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { parseRichText, type Inline } from "@/lib/content/rich-text";

const LINK =
  "text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent";

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case "text":
        return <Fragment key={i}>{node.text}</Fragment>;
      case "strong":
        return (
          <strong key={i} className="font-semibold text-ink">
            {renderInline(node.children)}
          </strong>
        );
      case "em":
        return <em key={i}>{renderInline(node.children)}</em>;
      case "link":
        if (node.href.startsWith("/")) {
          return (
            <Link key={i} href={node.href} className={LINK}>
              {renderInline(node.children)}
            </Link>
          );
        }
        return (
          <a
            key={i}
            href={node.href}
            className={LINK}
            {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {renderInline(node.children)}
          </a>
        );
    }
  });
}

function renderLines(lines: Inline[][]): ReactNode[] {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {renderInline(line)}
    </Fragment>
  ));
}

/**
 * Редакционный текст (журнал, лендинги категорий и эпох). Разбор — lib/content/rich-text.ts;
 * здесь только React-элементы, HTML из базы в страницу не попадает.
 */
export function RichText({ text, className = "" }: { text: string | null | undefined; className?: string }) {
  const blocks = parseRichText(text);
  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-5 text-[1.02rem] leading-[1.85] text-ink/85 ${className}`}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={i} className="pt-2 font-display text-xl font-medium tracking-tight text-ink">
                {renderInline(block.children)}
              </h2>
            ) : (
              <h3 key={i} className="pt-1 font-display text-base font-medium tracking-tight text-ink">
                {renderInline(block.children)}
              </h3>
            );
          case "paragraph":
            return <p key={i}>{renderLines(block.lines)}</p>;
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={i}
                className={`${block.ordered ? "list-decimal" : "list-disc"} space-y-2 pl-6 marker:text-accent`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote
                key={i}
                className="border-l-2 border-accent/50 pl-5 font-display text-lg leading-relaxed text-ink"
              >
                {renderLines(block.lines)}
              </blockquote>
            );
        }
      })}
    </div>
  );
}
```

  `Fragment` в `renderLines` вокруг каждой строки нужен потому, что ключи `key={i}` внутри строк
  повторяются. Без обёртки React предупредит о дублях.

- [ ] **Step 8: Журнал** — `app/(storefront)/journal/[slug]/page.tsx`:
  - добавить `import { RichText } from "@/components/content/RichText";`;
  - удалить строку `const paragraphs = (post.body_ru ?? "").split(/\n\n+/).filter(Boolean);`;
  - блок

```tsx
      <div className="space-y-5 text-[1.02rem] leading-[1.85] text-ink/85">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
```

  заменить на `<RichText text={post.body_ru} />`. Проверить, что `paragraphs` больше нигде нет:
  `grep -n paragraphs "app/(storefront)/journal/[slug]/page.tsx"` → пусто.

- [ ] **Step 9: Проверить данные.** Строки, которые теперь станут списком, — осознанное изменение. Найти
  их: `grep -nE "(^|\\\\n)[0-9]{1,3}[.)] " supabase/seed.sql supabase/seed.test.sql | head`. Если в
  статьях есть строки вида `12. …`, которые не задумывались списком, записать их в отчёт: данные правит
  владелец.

- [ ] **Step 10: e2e.** В `tests/e2e/helpers.ts` добавить:

```ts
/** Первая статья журнала — тексты живые, slug не фиксируем. */
export async function firstJournalPath(page: Page): Promise<string> {
  await page.goto("/journal");
  const href = await page.locator('a[href^="/journal/"]').first().getAttribute("href");
  if (!href) throw new Error("В журнале нет ни одной статьи");
  return href;
}
```

  `tests/e2e/a11y.spec.ts` целиком. Тот же скан, вынесенный в `scan()`, плюс статья журнала. Задачи 6 и 7
  добавят сюда лайтбокс и липкую панель:

```ts
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { firstItemPath, firstJournalPath } from "./helpers";

// Automated WCAG 2 A/AA scan of key pages. Fails on serious/critical issues.
// Item and journal pages are resolved from live lists — slugs are live data.
const PAGES = ["/", "/catalog", "item", "journal", "/sell", "/faq"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

async function scan(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(
    serious,
    JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), null, 2),
  ).toEqual([]);
}

async function open(page: Page, path: string) {
  if (path === "item") return page.goto(await firstItemPath(page));
  if (path === "journal") return page.goto(await firstJournalPath(page));
  return page.goto(path);
}

for (const path of PAGES) {
  test(`a11y: ${path}`, async ({ page }) => {
    await open(page, path);
    await page.waitForLoadState("networkidle");
    await scan(page);
  });
}
```

- [ ] **Step 11:** `pnpm lint && pnpm test && pnpm build`. Затем
  `pnpm exec playwright test a11y cro visual`. Лендинги `category` и `era` рендерятся тем же
  компонентом, их визуальных снимков нет. Глазами проверить `/category/farfor`: под «На что смотреть»
  теперь отдельный абзац.

- [ ] **Step 12: Commit:**
  - `git add lib/content/rich-text.ts components/content/RichText.tsx "app/(storefront)/journal/[slug]/page.tsx" tests/unit/rich-text.test.ts tests/unit/rich-text-render.test.ts tests/e2e/helpers.ts tests/e2e/a11y.spec.ts`;
  - сообщение «feat(content): RichText — списки, жирный, курсив, ссылки, цитаты; журнал через RichText; заголовок больше не глотает абзац».

---

### Task 5: «Вес» и «Состояние» на карточке предмета

Поля `weight_g` и `condition_note_ru` есть в БД с `0001`, `getItemBySlug` уже их выбирает, `save_item` и
Zod (`optStr`) их сохраняют. Миграция не нужна.

Блок «Состояние» (оценка + описание) стоит между «Описанием» и «Провенансом». В нём ссылка «Запросить
фото и отчёт о состоянии»: она открывает форму `RequestMedia` и ставит фокус в поле «Имя». Ссылка и
форма — разные компоненты (серверный блок и клиентская форма), связь через событие окна. `secondaryLink`
переезжает из `MakeOffer.tsx` в общий `styles.ts`: на него ссылаются три формы и новая ссылка.

**Files:**
- Create: `components/item/anchors.ts`, `components/item/styles.ts`,
  `components/item/RequestMediaLink.tsx`, `components/item/ConditionReport.tsx`
- Modify:
  - `lib/format/index.ts` (`formatWeight`);
  - `components/item/MakeOffer.tsx`, `RequestMedia.tsx`, `WaitlistForm.tsx` (импорт `secondaryLink`);
  - `RequestMedia.tsx`: id, событие, фокус;
  - `app/(storefront)/item/[slug]/page.tsx`;
  - `components/admin/ItemForm.tsx`.
- Test: `tests/unit/format.test.ts`, `tests/unit/condition-report.test.ts`,
  `tests/unit/request-media.test.ts`, `tests/e2e/forms.spec.ts`

**Interfaces:**
- Produces:
  - `formatWeight(g: number | null | undefined): string | null`;
  - `REQUEST_MEDIA_ID = "zapros-media"`, `REQUEST_MEDIA_EVENT = "reliqua:request-media"` из
    `@/components/item/anchors`;
  - `secondaryLink` из `@/components/item/styles`;
  - `RequestMediaLink({ children })`;
  - `ConditionReport({ grade, note, status })`.

- [ ] **Step 1: Тесты.** В `tests/unit/format.test.ts`:
  - добавить `formatWeight` в импорт из `@/lib/format`;
  - дописать:

```ts
describe("formatWeight", () => {
  it.each([
    [850, "850 г"],
    [999, "999 г"],
    [1000, "1 кг"],
    [1234, "1,234 кг"],
    [2000, "2 кг"],
    [12500, "12,5 кг"],
  ])("%i г → %s", (g, expected) => {
    expect(formatWeight(g)).toBe(expected);
  });

  it("нет веса — null", () => {
    expect(formatWeight(null)).toBeNull();
    expect(formatWeight(undefined)).toBeNull();
    expect(formatWeight(0)).toBeNull();
  });
});
```

  `tests/unit/condition-report.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConditionReport } from "@/components/item/ConditionReport";

const html = (props: Parameters<typeof ConditionReport>[0]) => renderToStaticMarkup(createElement(ConditionReport, props));

describe("ConditionReport", () => {
  it("нет ни оценки, ни описания — блока нет", () => {
    expect(html({ grade: null, note: null, status: "in_stock" })).toBe("");
    expect(html({ grade: null, note: "   ", status: "in_stock" })).toBe("");
  });

  it("оценка, описание с переносами и ссылка на запрос фото", () => {
    const out = html({ grade: "good", note: "Скол на ножке.\nРеставрации нет.", status: "in_stock" });
    expect(out).toMatch(/<section aria-labelledby="sostoyanie"/);
    expect(out).toContain(">Состояние</h2>");
    expect(out).toContain("Скол на ножке.\nРеставрации нет.");
    expect(out).toContain("whitespace-pre-line");
    expect(out).toMatch(/<a href="#zapros-media"[^>]*>Запросить фото и отчёт о состоянии<\/a>/);
  });

  it("у проданного предмета ссылки на запрос нет", () => {
    expect(html({ grade: "good", note: null, status: "sold" })).not.toContain("zapros-media");
  });
});
```

  `tests/unit/request-media.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/app/(storefront)/leads", () => ({ requestInfo: vi.fn() }));
vi.mock("next/link", () => ({
  default: (props: { href: string; children?: unknown }) => createElement("a", { href: props.href }, props.children as never),
}));

import { RequestMedia } from "@/components/item/RequestMedia";
import { RequestMediaLink } from "@/components/item/RequestMediaLink";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "@/components/item/anchors";

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("RequestMedia", () => {
  it("закрытая форма — кнопка с якорем", () => {
    act(() => root.render(createElement(RequestMedia, { slug: "test-item" })));
    const button = host.querySelector(`#${REQUEST_MEDIA_ID}`)!;
    expect(button.tagName).toBe("BUTTON");
    expect(button.textContent).toBe("Запросить фото / видео");
  });

  it("событие окна открывает форму и ставит фокус в «Имя»", () => {
    act(() => root.render(createElement(RequestMedia, { slug: "test-item" })));
    act(() => {
      window.dispatchEvent(new Event(REQUEST_MEDIA_EVENT));
    });
    expect(host.querySelector(`form#${REQUEST_MEDIA_ID}`)).not.toBeNull();
    expect(document.activeElement?.getAttribute("name")).toBe("customer_name");
  });

  it("RequestMediaLink шлёт событие и ведёт на якорь формы", () => {
    const listener = vi.fn();
    window.addEventListener(REQUEST_MEDIA_EVENT, listener);
    act(() => root.render(createElement(RequestMediaLink, null, "Запросить фото и отчёт о состоянии")));
    const a = host.querySelector("a")!;
    expect(a.getAttribute("href")).toBe(`#${REQUEST_MEDIA_ID}`);
    act(() => a.click());
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(REQUEST_MEDIA_EVENT, listener);
  });
});
```

- [ ] **Step 2: Запустить — должны упасть:**
  `pnpm vitest run tests/unit/format.test.ts tests/unit/condition-report.test.ts tests/unit/request-media.test.ts`
  Expected: FAIL. `formatWeight` не экспортируется, модулей `ConditionReport`, `anchors` и
  `RequestMediaLink` нет.

- [ ] **Step 3: Реализация.** В `lib/format/index.ts` после `formatDimensions`:

```ts
/** Вес: до килограмма — в граммах, дальше — в килограммах с запятой: «850 г», «1,234 кг». */
export function formatWeight(g: number | null | undefined): string | null {
  if (!g || g <= 0) return null;
  if (g < 1000) return `${g.toLocaleString("ru-RU")} г`;
  return `${(g / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} кг`;
}
```

  `components/item/anchors.ts`:

```ts
/** id формы «Запросить фото / видео» — к ней ведёт ссылка из блока «Состояние». */
export const REQUEST_MEDIA_ID = "zapros-media";

/** Событие окна: открыть форму запроса фото (ссылка и форма — разные компоненты). */
export const REQUEST_MEDIA_EVENT = "reliqua:request-media";
```

  `components/item/styles.ts`:

```ts
/** Второстепенное действие под «Приобрести» — тихая ссылка, а не вторая кнопка. */
export const secondaryLink =
  "link-underline pb-0.5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink";
```

  `MakeOffer.tsx`:
  - удалить JSDoc и `export const secondaryLink = …`;
  - добавить `import { secondaryLink } from "./styles";`.

  `WaitlistForm.tsx` и `RequestMedia.tsx`: импорт `from "./MakeOffer"` заменить на `from "./styles"`.
  Проверить `grep -rn "secondaryLink" components app` — других источников импорта нет.

  `components/item/RequestMediaLink.tsx`:

```tsx
"use client";

import type { ReactNode } from "react";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "./anchors";
import { secondaryLink } from "./styles";

/** Ссылка на форму «Запросить фото / видео»: открывает её, браузер прокручивает к якорю. */
export function RequestMediaLink({ children }: { children: ReactNode }) {
  return (
    <a
      href={`#${REQUEST_MEDIA_ID}`}
      className={secondaryLink}
      onClick={() => window.dispatchEvent(new Event(REQUEST_MEDIA_EVENT))}
    >
      {children}
    </a>
  );
}
```

  `RequestMedia.tsx`:
  - импорт: `import { useActionState, useEffect, useState } from "react";` и
    `import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "./anchors";`;
  - после `useGoalOnSuccess(...)` добавить:

```tsx
  // Ссылка «Запросить фото и отчёт о состоянии» (блок «Состояние») открывает эту форму.
  useEffect(() => {
    const openForm = () => setOpen(true);
    window.addEventListener(REQUEST_MEDIA_EVENT, openForm);
    return () => window.removeEventListener(REQUEST_MEDIA_EVENT, openForm);
  }, []);
```

  - всем трём корневым элементам (кнопка, `<p>` успеха, `<form>`) — `id={REQUEST_MEDIA_ID}` и класс
    `scroll-mt-28`, чтобы липкая шапка не закрывала якорь:
    - кнопка: `className={`${secondaryLink} scroll-mt-28`}`;
    - `<p className="scroll-mt-28 w-full border …">`;
    - `<form className="ym-hide-content scroll-mt-28 w-full space-y-2.5 border border-line p-4">`;
  - полю `customer_name` — `autoFocus`: открытая форма сразу принимает ввод, и после клика по
    «Запросить фото / видео», и после ссылки из «Состояния».

  `components/item/ConditionReport.tsx`:

```tsx
import { conditionLabel } from "@/lib/format";
import type { ConditionGrade, ItemStatus } from "@/types/database";
import { RequestMediaLink } from "./RequestMediaLink";

/** «Состояние»: оценка и честное описание; у непроданного — запрос фото и отчёта. */
export function ConditionReport({
  grade,
  note,
  status,
}: {
  grade: ConditionGrade | null;
  note: string | null;
  status: ItemStatus;
}) {
  const text = note?.trim();
  if (!grade && !text) return null;
  return (
    <section aria-labelledby="sostoyanie" className="max-w-3xl">
      <h2 id="sostoyanie" className="mb-3 font-display text-xl font-medium tracking-tight">
        Состояние
      </h2>
      <div className="gold-rule mb-4 w-16" />
      {grade && <p className="eyebrow mb-3 text-accent">{conditionLabel[grade]}</p>}
      {text && <p className="whitespace-pre-line leading-relaxed text-ink/80">{text}</p>}
      {status !== "sold" && (
        <p className="mt-5">
          <RequestMediaLink>Запросить фото и отчёт о состоянии</RequestMediaLink>
        </p>
      )}
    </section>
  );
}
```

  `conditionLabel` в `lib/format/index.ts` уже имеет тип `Record<ConditionGrade, string>`, а
  `ItemDetail.condition` — `ConditionGrade | null`.

- [ ] **Step 4: Карточка предмета** — `app/(storefront)/item/[slug]/page.tsx`:
  - импорты: `formatWeight` в список из `@/lib/format`; `import { ConditionReport } from "@/components/item/ConditionReport";`;
  - после `const dating = formatDating(item);` добавить `const weight = formatWeight(item.weight_g);`;
  - в `specs` после строки «Размеры»: `weight && { label: "Вес", value: weight },`;
  - между секциями «Описание» и «Провенанс»:
    `<ConditionReport grade={item.condition} note={item.condition_note_ru} status={item.status} />`.

  Строка «Состояние» в `specs` остаётся: это короткая сводка рядом с кнопкой, а секция — подробности.

- [ ] **Step 5: Админка** — `components/admin/ItemForm.tsx`. Поле

```tsx
          <Field label="Заметка о состоянии">
            <input name="condition_note_ru" defaultValue={item?.condition_note_ru ?? ""} className={input} />
          </Field>
```

  заменить на

```tsx
          <Field label="Описание состояния (видно на витрине)">
            <textarea
              name="condition_note_ru"
              rows={3}
              aria-label="Описание состояния"
              defaultValue={item?.condition_note_ru ?? ""}
              className={input}
            />
          </Field>
```

  Если `optStr` в `lib/validation/item.ts` ограничивает длину, предел не менять: длинные описания
  владелец пишет в «Описании».

- [ ] **Step 6:** `pnpm vitest run tests/unit/format.test.ts tests/unit/condition-report.test.ts tests/unit/request-media.test.ts tests/unit/buy-button.test.ts tests/unit/forms-pii-keys.test.ts` → PASS.
  Тест `forms-pii-keys` из волны правок не должен измениться: поля форм те же.

- [ ] **Step 7: e2e** — в `tests/e2e/forms.spec.ts`:

```ts
test("«Состояние»: ссылка открывает запрос фото и ставит фокус в «Имя»", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  const section = page.getByRole("region", { name: "Состояние" });
  test.skip((await section.count()) === 0, "у первого предмета не заполнено состояние");
  await section.getByRole("link", { name: "Запросить фото и отчёт о состоянии" }).click();
  await expect(page.locator('#zapros-media input[name="customer_name"]')).toBeFocused();
});
```

- [ ] **Step 8:** `pnpm lint && pnpm test && pnpm build`, затем
  `pnpm exec playwright test forms a11y cro visual`. Снимок `item.png` изменится, если у первого
  предмета есть состояние или вес. Обновить его осознанно:
  `pnpm exec playwright test visual -g "item page" --update-snapshots`. Посмотреть diff.

- [ ] **Step 9: Commit:**
  - `git add lib/format/index.ts components/item "app/(storefront)/item/[slug]/page.tsx" components/admin/ItemForm.tsx tests/unit/format.test.ts tests/unit/condition-report.test.ts tests/unit/request-media.test.ts tests/e2e/forms.spec.ts`,
    плюс `tests/e2e/visual.spec.ts-snapshots/`, если снимок обновлялся;
  - сообщение «feat(item): «Вес» и блок «Состояние» со ссылкой на запрос фото; описание состояния в админке».

---

### Task 6: Галерея — порядок фото, свайп-лента, лайтбокс с зумом

Что не так сейчас:
- `getItemBySlug` выбирает фото без порядка, поэтому первым может оказаться не обложка: карточка, OG и
  «Недавно смотрели» берут `images[0]`.
- Галерея — одна картинка и сетка миниатюр: свайпа нет, во весь экран не открыть.

После задачи:
- фото идут по порядку: обложка (`is_primary`), затем `sort_order` — как в админке;
- лента листается свайпом (scroll-snap), на телефоне есть счётчик;
- клик по фото открывает лайтбокс на нативном `<dialog>`:
  - фото целиком (`object-contain` на `bg-surface`, §2.3), полное разрешение через загрузчик Task 1;
  - стрелки, свайп, Esc;
  - зум ×2,5 с прокруткой;
  - после закрытия фокус возвращается на слайд.

**Files:**
- Create: `lib/images/order.ts`, `lib/gallery.ts`, `components/item/Lightbox.tsx`
- Modify:
  - `types/database.ts` (`ItemImage`), `lib/queries/items.ts` (`getItemBySlug`);
  - `components/item/Gallery.tsx` (целиком), `app/globals.css`;
  - `tests/e2e/smoke.spec.ts`, `tests/e2e/a11y.spec.ts`.
- Test: `tests/unit/image-order.test.ts`, `tests/unit/gallery-helpers.test.ts`,
  `tests/unit/lightbox.test.ts`, `tests/unit/gallery.test.ts`

**Interfaces:**
- Consumes:
  - `imageUrl(path)` без `width` (адрес объекта; ширину выбирает загрузчик, Task 1);
  - `reachGoal("lightbox_open")` (Task 3).
- Produces:
  - `orderImages<T>(images: readonly T[]): T[]`;
  - `SWIPE_MIN_PX`, `wrapIndex(i, n)`, `swipeDirection(dx, dy): -1 | 0 | 1`;
  - `Lightbox({ images, title, index, onIndexChange, onClose })`, где `index: number | null`
    (`null` — закрыт);
  - разметка, на которую опираются e2e: `[data-slide="<i>"]` у слайдов, `dialog[data-lightbox]`,
    `[data-stage]` у сцены лайтбокса.

- [ ] **Step 1: Тесты чистых функций.** `tests/unit/image-order.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { orderImages } from "@/lib/images/order";

describe("orderImages", () => {
  it("обложка первой, остальные по sort_order", () => {
    const imgs = [
      { storage_path: "c", sort_order: 2, is_primary: false },
      { storage_path: "a", sort_order: 0, is_primary: false },
      { storage_path: "b", sort_order: 1, is_primary: true },
    ];
    expect(orderImages(imgs).map((i) => i.storage_path)).toEqual(["b", "a", "c"]);
  });

  it("без полей порядка — исходный порядок; вход не мутируется", () => {
    const imgs = [{ storage_path: "x" }, { storage_path: "y" }];
    const out = orderImages(imgs);
    expect(out.map((i) => i.storage_path)).toEqual(["x", "y"]);
    expect(out).not.toBe(imgs);
  });
});
```

  `tests/unit/gallery-helpers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { SWIPE_MIN_PX, swipeDirection, wrapIndex } from "@/lib/gallery";

describe("wrapIndex", () => {
  it.each([
    [0, 3, 0],
    [3, 3, 0],
    [-1, 3, 2],
    [7, 3, 1],
    [0, 0, 0],
  ])("wrapIndex(%i, %i) = %i", (i, n, expected) => {
    expect(wrapIndex(i, n)).toBe(expected);
  });
});

describe("swipeDirection", () => {
  it("влево — следующее, вправо — предыдущее", () => {
    expect(swipeDirection(-80, 5)).toBe(1);
    expect(swipeDirection(80, -5)).toBe(-1);
  });
  it("короткий или вертикальный жест — не свайп", () => {
    expect(swipeDirection(SWIPE_MIN_PX - 1, 0)).toBe(0);
    expect(swipeDirection(-60, 70)).toBe(0);
  });
});
```

- [ ] **Step 2: Запустить — должны упасть:** `pnpm vitest run tests/unit/image-order.test.ts tests/unit/gallery-helpers.test.ts`
  Expected: FAIL (модулей нет).

- [ ] **Step 3: Реализация.** `lib/images/order.ts`:

```ts
type Orderable = { is_primary?: boolean | null; sort_order?: number | null };

/** Порядок фото как в админке: обложка первой, затем sort_order. Сортировка устойчивая, вход не мутируется. */
export function orderImages<T extends Orderable>(images: readonly T[]): T[] {
  return [...images].sort(
    (a, b) => Number(!!b.is_primary) - Number(!!a.is_primary) || (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}
```

  `lib/gallery.ts`:

```ts
/** Минимальный горизонтальный сдвиг пальца, чтобы жест считался свайпом. */
export const SWIPE_MIN_PX = 50;

/** Индекс по кругу: после последнего фото — первое. */
export function wrapIndex(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0;
}

/** 1 — следующее фото (палец влево), -1 — предыдущее, 0 — не свайп (коротко или вертикально). */
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
}
```

  `types/database.ts`, в `interface ItemImage` после `blurhash`:

```ts
  /** Есть у фото карточки предмета (getItemBySlug); в списках не выбирается. */
  sort_order?: number;
  is_primary?: boolean;
```

  `lib/queries/items.ts`, `getItemBySlug`:
  - в select: `images:item_images(storage_path, alt_ru, width, height, blurhash, sort_order, is_primary)`;
  - `images: orderImages((row.images as ItemDetail["images"]) ?? []),`;
  - импорт `import { orderImages } from "@/lib/images/order";`.

- [ ] **Step 4:** `pnpm vitest run tests/unit/image-order.test.ts tests/unit/gallery-helpers.test.ts` → PASS.

- [ ] **Step 5: Тест лайтбокса** — `tests/unit/lightbox.test.ts`. В jsdom 29 у `HTMLDialogElement` нет
  `showModal` и `close`, поэтому их полифилим:

```ts
// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/image", () => ({
  default: (p: { src: string; alt: string }) => createElement("img", { src: p.src, alt: p.alt }),
}));

import { Lightbox } from "@/components/item/Lightbox";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const images = ["a", "b", "c"].map((p) => ({ storage_path: p, alt_ru: null, width: null, height: null, blurhash: null }));
let root: Root;
let host: HTMLDivElement;
const onIndexChange = vi.fn();
const onClose = vi.fn();

function render(index: number | null) {
  act(() => root.render(createElement(Lightbox, { images, title: "Ваза", index, onIndexChange, onClose })));
}
const dialog = () => host.querySelector("dialog")!;
const button = (name: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const key = (k: string) =>
  act(() => {
    dialog().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  });

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  onIndexChange.mockClear();
  onClose.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Lightbox", () => {
  it("закрыт, пока index = null", () => {
    render(null);
    expect(dialog().hasAttribute("open")).toBe(false);
  });

  it("открывается модально, фокус на «Закрыть просмотр», счётчик", () => {
    render(0);
    expect(dialog().hasAttribute("open")).toBe(true);
    expect(dialog().getAttribute("aria-label")).toBe("Фото: Ваза");
    expect(document.activeElement).toBe(button("Закрыть просмотр"));
    expect(host.textContent).toContain("Фото 1 из 3");
  });

  it("стрелки листают по кругу", () => {
    render(0);
    key("ArrowRight");
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    key("ArrowLeft");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("при зуме стрелки прокручивают фото, а не листают", () => {
    render(0);
    act(() => button("Увеличить фото").click());
    expect(button("Увеличить фото").getAttribute("aria-pressed")).toBe("true");
    key("ArrowRight");
    expect(onIndexChange).not.toHaveBeenCalled();
    key("-");
    expect(button("Увеличить фото").getAttribute("aria-pressed")).toBe("false");
  });

  it("свайп влево — следующее фото, клик после свайпа не включает зум", () => {
    render(0);
    const stage = host.querySelector<HTMLElement>("[data-stage]")!;
    act(() => {
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 300, clientY: 100, isPrimary: true }));
      stage.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: 200, clientY: 105, isPrimary: true }));
      stage.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(button("Увеличить фото").getAttribute("aria-pressed")).toBe("false");
  });

  it("«Закрыть просмотр» закрывает диалог и сообщает родителю", () => {
    render(1);
    act(() => button("Закрыть просмотр").click());
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 6: Тест галереи** — `tests/unit/gallery.test.ts`. Полифилы диалога и мок `next/image` те
  же, что в Step 5 (скопировать блоки `vi.mock("next/image", …)` и `beforeAll`):

```ts
// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));
vi.mock("next/image", () => ({
  default: (p: { src: string; alt: string }) => createElement("img", { src: p.src, alt: p.alt }),
}));

import { Gallery } from "@/components/item/Gallery";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const img = (p: string) => ({ storage_path: p, alt_ru: null, width: null, height: null, blurhash: null });
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = (images: ReturnType<typeof img>[]) =>
  act(() => root.render(createElement(Gallery, { images, title: "Ваза" })));

describe("Gallery", () => {
  it("лента слайдов и миниатюры с понятными подписями", () => {
    render([img("a"), img("b"), img("c")]);
    expect(host.querySelectorAll("[data-slide]")).toHaveLength(3);
    expect(host.querySelector('[aria-label="Показать фото 2 из 3"]')).not.toBeNull();
    expect(host.querySelector('[data-slide="0"]')!.getAttribute("tabindex")).toBe("0");
    expect(host.querySelector('[data-slide="1"]')!.getAttribute("tabindex")).toBe("-1");
  });

  it("миниатюра делает фото текущим", () => {
    render([img("a"), img("b")]);
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Показать фото 2 из 2"]')!.click());
    expect(host.querySelector('[aria-label="Показать фото 2 из 2"]')!.getAttribute("aria-current")).toBe("true");
    expect(host.querySelector('[aria-label="Показать фото 1 из 2"]')!.hasAttribute("aria-current")).toBe(false);
  });

  it("клик по фото открывает лайтбокс и шлёт цель; закрытие возвращает фокус на слайд", () => {
    render([img("a"), img("b")]);
    act(() => host.querySelector<HTMLButtonElement>('[data-slide="0"]')!.click());
    expect(host.querySelector("dialog")!.hasAttribute("open")).toBe(true);
    expect(reachGoal).toHaveBeenCalledWith("lightbox_open");
    act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Закрыть просмотр"]')!.click());
    expect(host.querySelector("dialog")!.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(host.querySelector('[data-slide="0"]'));
  });

  it("без фото — заглушка, без лайтбокса", () => {
    render([]);
    expect(host.querySelector("img")!.getAttribute("src")).toBe("/placeholder.svg");
    expect(host.querySelector("dialog")).toBeNull();
  });
});
```

- [ ] **Step 7: Запустить — должны упасть:** `pnpm vitest run tests/unit/lightbox.test.ts tests/unit/gallery.test.ts`
  Expected: FAIL. Модуля `Lightbox` нет, у старой галереи нет `[data-slide]`.

- [ ] **Step 8: Реализация** — `components/item/Lightbox.tsx`:

```tsx
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { imageUrl } from "@/lib/supabase/storage";
import { swipeDirection, wrapIndex } from "@/lib/gallery";
import type { ItemImage } from "@/types/database";

const ICON_BUTTON =
  "inline-flex size-11 items-center justify-center border border-line bg-bg text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ZOOM = 2.5;

/**
 * Просмотр фото во весь экран на нативном <dialog>: фокус заперт браузером, Esc
 * закрывает. Фото целиком (object-contain на bg-surface, CLAUDE.md §2.3), полное
 * разрешение подбирает загрузчик (lib/images/loader.ts) по sizes.
 */
export function Lightbox({
  images,
  title,
  index,
  onIndexChange,
  onClose,
}: {
  images: ItemImage[];
  title: string;
  index: number | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [zoom, setZoom] = useState(false);
  const open = index !== null;
  const i = index ?? 0;
  const n = images.length;
  const current = open ? images[i] : undefined;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      closeButton.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  const go = (delta: number) => {
    if (!open || n < 2) return;
    setZoom(false);
    onIndexChange(wrapIndex(i + delta, n));
  };

  /** Зум в точку нажатия: fx, fy — доли ширины и высоты сцены (0…1). */
  const toggleZoom = (fx = 0.5, fy = 0.5) => {
    if (zoom) {
      setZoom(false);
      return;
    }
    flushSync(() => setZoom(true));
    const el = stage.current;
    if (!el) return;
    el.scrollTo?.({
      left: (el.scrollWidth - el.clientWidth) * fx,
      top: (el.scrollHeight - el.clientHeight) * fy,
    });
    el.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (!zoom && e.key === "ArrowRight") go(1);
    else if (!zoom && e.key === "ArrowLeft") go(-1);
    else if (!zoom && (e.key === "+" || e.key === "=")) toggleZoom();
    else if (zoom && e.key === "-") toggleZoom();
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    start.current = zoom || e.isPrimary === false ? null : { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    start.current = null;
    if (!s || e.isPrimary === false) return;
    const dir = swipeDirection(e.clientX - s.x, e.clientY - s.y);
    if (dir !== 0) {
      swiped.current = true;
      go(dir);
    }
  };

  const onStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const fx = r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0.5;
    const fy = r.height ? Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) : 0.5;
    toggleZoom(fx, fy);
  };

  return (
    <dialog
      ref={dialog}
      data-lightbox
      aria-label={`Фото: ${title}`}
      onKeyDown={onKeyDown}
      onClose={() => {
        setZoom(false);
        start.current = null;
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 bg-surface p-0 text-ink"
    >
      {current && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
            <p aria-live="polite" className="text-xs uppercase tracking-[0.16em] text-muted">
              Фото {i + 1} из {n}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Увеличить фото"
                aria-pressed={zoom}
                onClick={() => toggleZoom()}
                className={ICON_BUTTON}
              >
                {zoom ? (
                  <ZoomOut className="size-5" strokeWidth={1.5} aria-hidden />
                ) : (
                  <ZoomIn className="size-5" strokeWidth={1.5} aria-hidden />
                )}
              </button>
              <button
                ref={closeButton}
                type="button"
                aria-label="Закрыть просмотр"
                onClick={() => dialog.current?.close()}
                className={ICON_BUTTON}
              >
                <X className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </div>

          <div
            ref={stage}
            data-stage
            role="group"
            aria-label={zoom ? "Увеличенное фото: прокрутите, чтобы рассмотреть" : "Фото предмета"}
            tabIndex={zoom ? 0 : -1}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              start.current = null;
            }}
            onClick={onStageClick}
            className={`relative min-h-0 flex-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
              zoom ? "cursor-zoom-out overflow-auto" : "cursor-zoom-in touch-pan-y touch-pinch-zoom overflow-hidden"
            }`}
          >
            <div className={zoom ? "relative h-[250%] w-[250%]" : "relative h-full w-full"}>
              <Image
                key={current.storage_path}
                src={imageUrl(current.storage_path)}
                alt={current.alt_ru ?? `${title} — фото ${i + 1}`}
                fill
                sizes={zoom ? `${ZOOM * 100}vw` : "100vw"}
                className="object-contain p-4 md:p-10"
              />
            </div>
          </div>

          {n > 1 && (
            <div className="flex items-center justify-center gap-6 border-t border-line px-4 py-3">
              <button type="button" aria-label="Предыдущее фото" onClick={() => go(-1)} className={ICON_BUTTON}>
                <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
              <button type="button" aria-label="Следующее фото" onClick={() => go(1)} className={ICON_BUTTON}>
                <ChevronRight className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
```

  Почему так:
  - Зум по `flushSync`: после включения сцена должна сразу иметь новые размеры, чтобы прокрутить её к
    точке нажатия.
  - `scrollTo?.` — в jsdom метода нет.
  - Сцена при зуме фокусируемая (`tabIndex 0`) с именем: это требование axe `scrollable-region-focusable`.
    Клавиатурой фото рассматривают стрелками.

  `components/item/Gallery.tsx` целиком:

```tsx
"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { imageUrl } from "@/lib/supabase/storage";
import { reachGoal } from "@/lib/analytics";
import { Lightbox } from "./Lightbox";
import type { ItemImage } from "@/types/database";

const SIZES = "(max-width: 768px) 100vw, 600px";

/**
 * Фото предмета: лента со scroll-snap (свайп на телефоне), миниатюры, лайтбокс.
 * Фото целиком — object-contain на bg-surface (CLAUDE.md §2.3).
 */
export function Gallery({ images, title }: { images: ItemImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const n = images.length;

  const slide = (i: number) => track.current?.querySelector<HTMLElement>(`[data-slide="${i}"]`) ?? null;

  const show = (i: number, behavior: ScrollBehavior = "smooth") => {
    setActive(i);
    const el = track.current;
    el?.scrollTo?.({ left: i * el.clientWidth, behavior });
  };

  // Текущий слайд — тот, что ближе к началу ленты после свайпа или прокрутки.
  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active && i >= 0 && i < n) setActive(i);
  };

  const onSlideKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null || next < 0 || next >= n) return;
    e.preventDefault();
    show(next);
    slide(next)?.focus({ preventScroll: true });
  };

  const openAt = (i: number) => {
    setActive(i);
    setLightbox(i);
    reachGoal("lightbox_open");
  };

  if (n === 0) {
    return (
      <div className="relative aspect-square bg-surface">
        <Image src="/placeholder.svg" alt="" fill preload sizes={SIZES} className="object-contain p-10" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <ul
          ref={track}
          onScroll={onScroll}
          aria-label={`Фото: ${title}`}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <li key={img.storage_path} className="w-full shrink-0 snap-center">
              <button
                type="button"
                data-slide={i}
                tabIndex={i === active ? 0 : -1}
                onClick={() => openAt(i)}
                onKeyDown={(e) => onSlideKey(e, i)}
                className="relative block aspect-square w-full cursor-zoom-in bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span className="sr-only">Открыть во весь экран: </span>
                <Image
                  src={imageUrl(img.storage_path)}
                  alt={img.alt_ru ?? `${title} — фото ${i + 1}`}
                  fill
                  preload={i === 0}
                  sizes={SIZES}
                  className="object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
        {n > 1 && (
          <p
            aria-hidden
            className="pointer-events-none absolute bottom-3 right-3 bg-bg/85 px-2 py-1 text-[0.65rem] uppercase tracking-[0.14em] text-muted md:hidden"
          >
            {active + 1} / {n}
          </p>
        )}
      </div>

      {n > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((img, i) => (
            <button
              key={img.storage_path}
              type="button"
              onClick={() => show(i)}
              aria-label={`Показать фото ${i + 1} из ${n}`}
              aria-current={i === active ? "true" : undefined}
              className={`relative aspect-square overflow-hidden bg-surface transition-colors ${
                i === active ? "border-2 border-accent" : "border border-line hover:border-muted"
              }`}
            >
              <Image src={imageUrl(img.storage_path)} alt="" fill sizes="120px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}

      <Lightbox
        images={images}
        title={title}
        index={lightbox}
        onIndexChange={(i) => {
          setLightbox(i);
          show(i, "instant");
        }}
        onClose={() => {
          setLightbox(null);
          slide(active)?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}
```

  Почему так:
  - Миниатюры получают `alt=""`: имя кнопки задаёт `aria-label`.
  - Счётчик ленты скрыт от скринридеров (`aria-hidden`): позицию объявляет лайтбокс, а у ленты есть
    подписи слайдов.

  Если `react-hooks/refs` отметит `onClose` или `onSlideKey` (функции читают `track.current`), это ложное
  срабатывание: ref читается только в обработчике события, не в рендере. Исправление — перенести чтение
  ref внутрь самого обработчика. `eslint-disable` не ставить.

  В `app/globals.css`, в конец:

```css
/* Пока открыт лайтбокс, страница под ним не прокручивается. */
html:has(dialog[data-lightbox][open]) {
  overflow: hidden;
}
```

- [ ] **Step 9:** `pnpm vitest run tests/unit/lightbox.test.ts tests/unit/gallery.test.ts tests/unit/image-order.test.ts tests/unit/gallery-helpers.test.ts tests/unit/client-bundle-guard.test.ts` → PASS.

- [ ] **Step 10: e2e** — в `tests/e2e/smoke.spec.ts`:

```ts
test("галерея: лайтбокс открывается, листается стрелками, Esc возвращает фокус на фото", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.locator('[data-slide="0"]').click();
  const box = page.locator("dialog[data-lightbox]");
  await expect(box).toBeVisible();
  await expect(box.getByRole("button", { name: "Закрыть просмотр" })).toBeFocused();
  const counter = box.getByText(/^Фото 1 из \d+$/);
  await expect(counter).toBeVisible();
  const total = Number((await counter.innerText()).split(" из ")[1]);
  if (total > 1) {
    await page.keyboard.press("ArrowRight");
    await expect(box.getByText(`Фото 2 из ${total}`)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(page.locator(`[data-slide="${total > 1 ? 1 : 0}"]`)).toBeFocused();
});
```

  В `tests/e2e/a11y.spec.ts` (после цикла по `PAGES`):

```ts
test("a11y: лайтбокс фото", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.locator('[data-slide="0"]').click();
  await expect(page.locator("dialog[data-lightbox]")).toBeVisible();
  await scan(page, "dialog[data-lightbox]");
  await page.getByRole("button", { name: "Увеличить фото" }).click();
  await scan(page, "dialog[data-lightbox]");
});
```

- [ ] **Step 11:** `pnpm lint && pnpm test && pnpm build`, затем `pnpm test:e2e`.
  - Снимок `item.png` изменится: появились лента и подписи. Обновить его одним тестом и посмотреть diff.
  - Вручную на 390×844 (`pnpm dev`, DevTools): свайп ленты, счётчик, лайтбокс, зум касанием, свайп в
    лайтбоксе, Esc.

- [ ] **Step 12: Commit:**
  - `git add lib/images/order.ts lib/gallery.ts types/database.ts lib/queries/items.ts components/item/Lightbox.tsx components/item/Gallery.tsx app/globals.css tests/unit/image-order.test.ts tests/unit/gallery-helpers.test.ts tests/unit/lightbox.test.ts tests/unit/gallery.test.ts tests/e2e/smoke.spec.ts tests/e2e/a11y.spec.ts`
    и снимок;
  - сообщение «feat(item): галерея со свайпом и лайтбоксом (зум, клавиши, свайп); фото по порядку из админки».

---

### Task 7: Липкая кнопка «Приобрести» на телефоне

На телефоне кнопка «Приобрести» уходит за экран после галереи и характеристик. Внизу экрана появляется
панель, когда блок CTA прокручен вверх и скрылся. Состав панели по статусу предмета:
- `in_stock`: название и «Приобрести»;
- `reserved`: неактивная «В резерве» и ссылка «Сообщить, если освободится» к форме листа ожидания;
- `sold` и прочие статусы: панели нет.

Поведение:
- На `md` и шире панели нет.
- Пока открыт cookie-баннер (он тоже прижат к низу, `z-50`), панель скрыта CSS-правилом `:has()`, без
  связи компонентов.
- Нижний отступ учитывает `safe-area-inset-bottom`.

Логика «в корзину и на оформление» выносится в хук, общий с `BuyButton`.

**Files:**
- Create: `lib/hooks/useBuyNow.ts`, `components/item/StickyItemCta.tsx`
- Modify:
  - `components/item/BuyButton.tsx`, `components/item/anchors.ts`;
  - `app/(storefront)/item/[slug]/page.tsx`, `app/globals.css`;
  - `components/marketing/CookieBanner.tsx` — только атрибут `data-cookie-banner` у корневого `<div>`;
  - `tests/e2e/helpers.ts`, `tests/e2e/cro.spec.ts`, `tests/e2e/a11y.spec.ts`.
- Test: `tests/unit/sticky-cta.test.ts`

**Interfaces:**
- Consumes: `components/item/anchors.ts` (Task 5), `reachGoal("sticky_cta_click")` (Task 3).
- Produces:
  - `useBuyNow(item: CartItem): () => void`;
  - `ITEM_CTA_ID = "item-cta"`;
  - `StickyItemCta({ item, status })`;
  - разметка `[data-sticky-cta]`, `[data-cookie-banner]`;
  - e2e-хелпер `scrollPastItemCta(page)`.

- [ ] **Step 1: Тест** — `tests/unit/sticky-cta.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync } from "node:fs";
import path from "node:path";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { push, add, reachGoal } = vi.hoisted(() => ({ push: vi.fn(), add: vi.fn(), reachGoal: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/cart/store", () => ({ useCart: (sel: (s: { add: typeof add }) => unknown) => sel({ add }) }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { StickyItemCta } from "@/components/item/StickyItemCta";

class FakeObserver {
  static last: FakeObserver | null = null;
  constructor(public cb: IntersectionObserverCallback) {
    FakeObserver.last = this;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  fire(isIntersecting: boolean, top: number) {
    act(() => this.cb([{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry], this as never));
  }
}

const item = { slug: "test-item", title: "Ваза «Ирис»", price: null, currency: "RUB", price_on_request: true } as const;
let root: Root;
let host: HTMLDivElement;
let cta: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  cta = document.createElement("div");
  cta.id = "item-cta";
  document.body.appendChild(cta);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  push.mockClear();
  add.mockClear();
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  cta.remove();
  vi.unstubAllGlobals();
});

const bar = () => host.querySelector<HTMLElement>("[data-sticky-cta]");
const render = (status: "in_stock" | "reserved" | "sold") =>
  act(() => root.render(createElement(StickyItemCta, { item: { ...item }, status })));

describe("StickyItemCta", () => {
  it("видна, только когда блок CTA ушёл вверх за экран", () => {
    render("in_stock");
    expect(bar()!.className).toContain("invisible");
    FakeObserver.last!.fire(false, -240);
    expect(bar()!.className).not.toContain("invisible");
    FakeObserver.last!.fire(true, 120);
    expect(bar()!.className).toContain("invisible");
    FakeObserver.last!.fire(false, 900); // CTA ещё ниже экрана — панель не нужна
    expect(bar()!.className).toContain("invisible");
  });

  it("«Приобрести»: цель, корзина, оформление", () => {
    render("in_stock");
    expect(bar()!.textContent).toContain("Ваза «Ирис»");
    act(() => bar()!.querySelector("button")!.click());
    expect(reachGoal).toHaveBeenCalledWith("sticky_cta_click");
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ slug: "test-item" }));
    expect(push).toHaveBeenCalledWith("/cart");
  });

  it("в резерве — неактивная кнопка и ссылка к листу ожидания", () => {
    render("reserved");
    const button = bar()!.querySelector("button")!;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe("В резерве");
    expect(bar()!.querySelector("a")!.getAttribute("href")).toBe("#item-cta");
  });

  it("проданный — панели нет", () => {
    render("sold");
    expect(bar()).toBeNull();
  });

  it("панель прячется под cookie-баннером (правило в globals.css и атрибут баннера)", () => {
    const repo = path.resolve(__dirname, "../..");
    const css = readFileSync(path.join(repo, "app/globals.css"), "utf8");
    expect(css).toMatch(/html:has\(\[data-cookie-banner\]\)\s+\[data-sticky-cta\]\s*\{\s*display:\s*none;?\s*\}/);
    expect(readFileSync(path.join(repo, "components/marketing/CookieBanner.tsx"), "utf8")).toContain("data-cookie-banner");
  });
});
```

- [ ] **Step 2: Запустить — должен упасть:** `pnpm vitest run tests/unit/sticky-cta.test.ts`
  Expected: FAIL «Failed to resolve import "@/components/item/StickyItemCta"».

- [ ] **Step 3: Реализация.** `lib/hooks/useBuyNow.ts`:

```ts
import { useRouter } from "next/navigation";
import { useCart, type CartItem } from "@/lib/cart/store";

/**
 * «Приобрести»: предмет в корзину и сразу на оформление. Количество всегда 1 —
 * повторный клик позицию не дублирует. Общий для BuyButton и липкой панели.
 */
export function useBuyNow(item: CartItem): () => void {
  const router = useRouter();
  const add = useCart((s) => s.add);
  return () => {
    add(item);
    router.push("/cart");
  };
}
```

  `components/item/BuyButton.tsx`:
  - удалить импорт `useRouter` и строки `const router = useRouter();` и `const add = useCart((s) => s.add);`;
  - импорт `useCart, type CartItem` заменить на `import type { CartItem } from "@/lib/cart/store";` и
    `import { useBuyNow } from "@/lib/hooks/useBuyNow";`;
  - первой строкой тела: `const buyNow = useBuyNow(item);` (до ранних `return`, как раньше хуки);
  - `onClick` кнопки: `onClick={buyNow}`.

  `components/item/anchors.ts`, дописать:

```ts
/** id блока кнопок на карточке — сюда ведёт «Сообщить, если освободится» из липкой панели. */
export const ITEM_CTA_ID = "item-cta";
```

  `components/item/StickyItemCta.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/cart/store";
import type { ItemStatus } from "@/types/database";
import { reachGoal } from "@/lib/analytics";
import { useBuyNow } from "@/lib/hooks/useBuyNow";
import { ITEM_CTA_ID } from "./anchors";

/**
 * Липкая панель «Приобрести» на телефоне. Появляется, когда блок кнопок карточки
 * ушёл вверх за экран; на md+ не нужна. Под открытым cookie-баннером скрыта
 * правилом в app/globals.css.
 */
export function StickyItemCta({ item, status }: { item: CartItem; status: ItemStatus }) {
  const [visible, setVisible] = useState(false);
  const buyNow = useBuyNow(item);
  const shown = status === "in_stock" || status === "reserved";

  useEffect(() => {
    if (!shown) return;
    const target = document.getElementById(ITEM_CTA_ID);
    if (!target || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(target);
    return () => io.disconnect();
  }, [shown]);

  if (!shown) return null;

  return (
    <section
      data-sticky-cta
      aria-label="Быстрое действие"
      className={`sticky bottom-0 z-30 -mx-5 border-t border-line bg-bg/95 px-5 pt-3 pb-[calc(0.75rem_+_env(safe-area-inset-bottom))] backdrop-blur transition-[transform,visibility] duration-300 motion-reduce:transition-none md:hidden ${
        visible ? "" : "invisible translate-y-full"
      }`}
    >
      {status === "in_stock" ? (
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 truncate font-display text-base text-ink">{item.title}</p>
          <button
            type="button"
            onClick={() => {
              reachGoal("sticky_cta_click");
              buyNow();
            }}
            className="shrink-0 bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-bg transition-colors hover:bg-ink/85"
          >
            Приобрести
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled
            className="shrink-0 cursor-not-allowed border border-line px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-faint"
          >
            В резерве
          </button>
          <a
            href={`#${ITEM_CTA_ID}`}
            className="min-w-0 flex-1 text-right text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent"
          >
            Сообщить, если освободится
          </a>
        </div>
      )}
    </section>
  );
}
```

  Почему так:
  - `setVisible` вызывается в колбэке наблюдателя, а не синхронно в теле эффекта, поэтому правило
    `react-hooks/set-state-in-effect` не нарушено.
  - `invisible` (`visibility: hidden`) убирает скрытую панель из дерева доступности и из порядка Tab.

  `app/(storefront)/item/[slug]/page.tsx`:
  - импорты: `import type { CartItem } from "@/lib/cart/store";`,
    `import { StickyItemCta } from "@/components/item/StickyItemCta";`,
    `import { ITEM_CTA_ID } from "@/components/item/anchors";`;
  - после `const row: ItemListRow = {…};`:

```tsx
  const cartItem: CartItem = {
    slug: item.slug,
    title: item.title_ru,
    price: item.price,
    currency: item.currency,
    price_on_request: item.price_on_request,
    image: item.images[0] ? imageUrl(item.images[0].storage_path, { width: 200 }) : null,
  };
```

  - `<BuyButton status={item.status} item={{…}} />` → `<BuyButton status={item.status} item={cartItem} />`;
  - `<div className="space-y-4">` блока CTA → `<div id={ITEM_CTA_ID} className="scroll-mt-28 space-y-4">`.
    Шапка липкая, поэтому якорь с отступом;
  - `return (<article className="space-y-16">…</article>);` обернуть во фрагмент и добавить панель
    последней. Она ложится в конец `<main>` и прилипает к низу экрана, пока виден `<main>`:

```tsx
  return (
    <>
      <article className="space-y-16">
        {/* …без изменений… */}
      </article>
      <StickyItemCta item={cartItem} status={item.status} />
    </>
  );
```

  `components/marketing/CookieBanner.tsx`: к корневому `<div ref={region} role="region" …>` добавить
  атрибут `data-cookie-banner`. Больше в файле ничего не менять: баннер принадлежит волне правок.

  `app/globals.css`, в конец:

```css
/* Cookie-баннер тоже прижат к низу экрана: пока он открыт, липкая панель карточки не нужна. */
html:has([data-cookie-banner]) [data-sticky-cta] {
  display: none;
}
```

- [ ] **Step 4:** `pnpm vitest run tests/unit/sticky-cta.test.ts tests/unit/buy-button.test.ts tests/unit/client-bundle-guard.test.ts` → PASS.

- [ ] **Step 5: e2e.** В `tests/e2e/helpers.ts`:

```ts
/** Прокрутить карточку предмета так, чтобы блок кнопок (#item-cta) ушёл вверх за экран. */
export async function scrollPastItemCta(page: Page): Promise<void> {
  await page.locator("#item-cta").evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 200);
  });
}
```

  В `tests/e2e/cro.spec.ts`:
  - импорт: `import { firstItemPath, scrollPastItemCta } from "./helpers";`;
  - в конец файла:

```ts
test.describe("липкая панель на телефоне", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("появляется, когда «Приобрести» ушла за экран, и ведёт в корзину", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "all"));
    await page.goto(await firstItemPath(page));
    test.skip((await page.locator("#item-cta").getByRole("button", { name: "Приобрести" }).count()) === 0, "первый предмет не в наличии");
    const bar = page.locator("[data-sticky-cta]");
    await expect(bar).toBeHidden();
    await scrollPastItemCta(page);
    await expect(bar).toBeVisible();
    await bar.getByRole("button", { name: "Приобрести" }).click();
    await page.waitForURL("**/cart");
  });

  test("не перекрывает cookie-баннер: появляется после выбора", async ({ page }) => {
    await page.goto(await firstItemPath(page));
    test.skip((await page.locator("[data-sticky-cta]").count()) === 0, "первый предмет продан");
    await scrollPastItemCta(page);
    const bar = page.locator("[data-sticky-cta]");
    await expect(page.getByRole("button", { name: "Только необходимые" })).toBeVisible();
    await expect(bar).toBeHidden();
    await page.getByRole("button", { name: "Только необходимые" }).click();
    await expect(bar).toBeVisible();
  });
});
```

  В `tests/e2e/a11y.spec.ts`:
  - импорт `scrollPastItemCta` из `./helpers`;
  - тест:

```ts
test("a11y: липкая панель на телефоне", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(await firstItemPath(page));
  test.skip((await page.locator("[data-sticky-cta]").count()) === 0, "первый предмет продан");
  await scrollPastItemCta(page);
  await expect(page.locator("[data-sticky-cta]")).toBeVisible();
  await scan(page, "[data-sticky-cta]");
});
```

  Строгий режим Playwright не ломается: на десктопе панель `display: none` (`md:hidden`), на телефоне до
  прокрутки она `visibility: hidden`. `getByRole("button", { name: "Приобрести" })` в существующих тестах
  находит одну кнопку.

- [ ] **Step 6:** `pnpm lint && pnpm test && pnpm build`, затем `pnpm test:e2e`. Визуальные снимки:
  - десктоп не меняется;
  - `home-mobile` не затронут;
  - мобильный снимок карточки добавит Task 11.

  Вручную в DevTools (iPhone 12, 390×844) проверить:
  - панель не закрывает подвал на последнем экране;
  - сама панель не выезжает поверх контента при `overscroll`.

- [ ] **Step 7: Commit:**
  - `git add lib/hooks/useBuyNow.ts components/item/StickyItemCta.tsx components/item/BuyButton.tsx components/item/anchors.ts "app/(storefront)/item/[slug]/page.tsx" app/globals.css components/marketing/CookieBanner.tsx tests/unit/sticky-cta.test.ts tests/e2e/helpers.ts tests/e2e/cro.spec.ts tests/e2e/a11y.spec.ts`;
  - сообщение «feat(item): липкая кнопка «Приобрести» на телефоне; не перекрывает cookie-баннер».

---

### Task 8: Мессенджеры — Telegram, WhatsApp, MAX с готовым текстом

Сейчас в `lib/site.ts` есть `telegram`, `telegramHref`, `whatsappHref` — готовые ссылки без текста. Их
заменяет `site.channels`: исходные данные (имя в Telegram, номер WhatsApp, ссылка на MAX), из которых
строятся ссылки. На карточке предмета под кнопками появляется блок «Спросить о предмете»: ссылки
открывают чат с готовым сообщением «Здравствуйте! Интересует предмет: … — <адрес>».

Ограничения:
- У MAX нет публичного способа предзаполнить текст: ссылка ведёт в профиль без текста.
- Все каналы `null`, пока владелец не дал настоящие (§2.4). Блок и ссылки появляются сами, когда поле
  заполнено.

**Files:**
- Create: `lib/messengers.ts`, `components/item/MessengerButtons.tsx`
- Modify:
  - `lib/site.ts` (тип `Site`, объект `site`, `ContactLink`, `contactLinks`);
  - `lib/seo/jsonld.ts` (`sameAs`);
  - `components/marketing/ContactChannels.tsx`;
  - `app/(storefront)/item/[slug]/page.tsx`.
- Test: `tests/unit/messengers.test.ts`, `tests/unit/messenger-buttons.test.ts`,
  `tests/unit/site-contacts.test.ts`, `tests/unit/jsonld.test.ts`

**Interfaces:**
- Consumes: `TrackedLink` с `params` (Task 3).
- Produces:
  - типы `MessengerKind = "telegram" | "whatsapp" | "max"`, `MessengerChannels`, `MessengerLink`;
  - `MESSENGER_LABEL`;
  - функции `telegramHref(name, text?)`, `whatsappHref(phone, text?)`, `maxHref(url)`,
    `messengerLinks(channels, text?)`, `itemMessage(title, url)`;
  - поле `site.channels: MessengerChannels`;
  - `ContactLink.kind: "phone" | "email" | MessengerKind`;
  - компонент `MessengerButtons({ title, path })`.

- [ ] **Step 1: Тест** — `tests/unit/messengers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { itemMessage, maxHref, messengerLinks, telegramHref, whatsappHref } from "@/lib/messengers";

const text = "Здравствуйте! Интересует предмет: Ваза — https://example.com/item/vaza";

describe("telegramHref", () => {
  it("имя с @ или без, текст закодирован", () => {
    expect(telegramHref("@test_channel", text)).toBe(`https://t.me/test_channel?text=${encodeURIComponent(text)}`);
    expect(telegramHref("test_channel")).toBe("https://t.me/test_channel");
  });
  it.each(["", "abc", "1abcde", "test channel", "https://t.me/test_channel", null])("неверное имя %j — null", (v) => {
    expect(telegramHref(v)).toBeNull();
  });
});

describe("whatsappHref", () => {
  it("номер с кодом страны, лишние символы убираются", () => {
    expect(whatsappHref("+7 (000) 000-00-00", text)).toBe(`https://wa.me/70000000000?text=${encodeURIComponent(text)}`);
  });
  it.each(["", "123", "0123456789", "+7 000 abc", null])("неверный номер %j — null", (v) => {
    expect(whatsappHref(v)).toBeNull();
  });
});

describe("maxHref", () => {
  it("только https://max.ru/<путь>", () => {
    expect(maxHref("https://max.ru/test")).toBe("https://max.ru/test");
  });
  it.each(["http://max.ru/test", "https://max.ru/", "https://evil.example/max.ru", "https://max.ru.evil.example/x", "max.ru/test", null])(
    "%j — null",
    (v) => {
      expect(maxHref(v)).toBeNull();
    },
  );
});

describe("messengerLinks", () => {
  it("только заполненные каналы, порядок Telegram → WhatsApp → MAX; у MAX нет текста", () => {
    const links = messengerLinks({ telegram: "test_channel", whatsapp: "70000000000", max: "https://max.ru/test" }, text);
    expect(links.map((l) => l.kind)).toEqual(["telegram", "whatsapp", "max"]);
    expect(links.map((l) => l.label)).toEqual(["Telegram", "WhatsApp", "MAX"]);
    expect(links[2].href).toBe("https://max.ru/test");
    expect(messengerLinks({ telegram: null, whatsapp: null, max: null })).toEqual([]);
  });
});

describe("itemMessage", () => {
  it("название и адрес предмета", () => {
    expect(itemMessage("Ваза", "https://example.com/item/vaza")).toBe(text);
  });
});
```

  `tests/unit/messenger-buttons.test.ts`:

```ts
import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { site } from "@/lib/site";
import { MessengerButtons } from "@/components/item/MessengerButtons";

const empty = { ...site.channels };
afterEach(() => {
  site.channels = { ...empty };
});

const html = () => renderToStaticMarkup(createElement(MessengerButtons, { title: "Ваза", path: "/item/vaza" }));

describe("MessengerButtons", () => {
  it("без каналов блока нет (каналы заполняет владелец)", () => {
    expect(html()).toBe("");
  });

  it("с каналами — ссылки с готовым текстом про предмет", () => {
    site.channels = { telegram: "test_channel", whatsapp: "70000000000", max: null };
    const out = html();
    expect(out).toContain("Спросить о предмете");
    const message = encodeURIComponent(`Здравствуйте! Интересует предмет: Ваза — ${new URL("/item/vaza", site.url).href}`);
    expect(out).toContain(`href="https://t.me/test_channel?text=${message}"`);
    expect(out).toContain(`href="https://wa.me/70000000000?text=${message}"`);
    expect(out).toContain('target="_blank"');
  });
});
```

  В `tests/unit/site-contacts.test.ts`:
  - импорт `import { messengerLinks } from "@/lib/messengers";`;
  - в первом тесте строку `const filled = …` заменить на

```ts
    const filled = [site.phoneHref, site.emailHref].filter(Boolean).length + messengerLinks(site.channels).length;
    expect(contactLinks()).toHaveLength(filled);
```

    и удалить следующую за ней старую строку `expect(contactLinks()).toHaveLength(filled.length);`;
  - во втором тесте массив `JSON.stringify([...])` заменить на

```ts
    const contacts = JSON.stringify([
      site.phone, site.phoneHref, site.email, site.emailHref, site.channels, site.address, site.hours,
    ]);
```

  - дописать тест:

```ts
  it("каналы мессенджеров пока не заполнены — выдуманных нет (§2.4)", () => {
    expect(site.channels).toEqual({ telegram: null, whatsapp: null, max: null });
  });
```

  В `tests/unit/jsonld.test.ts`:
  - импорт `site` из `@/lib/site`, если его там нет;
  - в `describe("buildOrganizationJsonLd")`:

```ts
  it("sameAs — профили Telegram и MAX; WhatsApp — не профиль, в sameAs не идёт", () => {
    const saved = { ...site.channels };
    try {
      site.channels = { telegram: "test_channel", whatsapp: "70000000000", max: "https://max.ru/test" };
      const org = buildOrganizationJsonLd() as Record<string, any>;
      expect(org.sameAs).toEqual(["https://t.me/test_channel", "https://max.ru/test"]);
    } finally {
      site.channels = saved;
    }
  });
```

- [ ] **Step 2: Запустить — должны упасть:**
  `pnpm vitest run tests/unit/messengers.test.ts tests/unit/messenger-buttons.test.ts tests/unit/site-contacts.test.ts tests/unit/jsonld.test.ts`
  Expected: FAIL (нет `@/lib/messengers`, нет `site.channels`).

- [ ] **Step 3: Реализация** — `lib/messengers.ts`:

```ts
/** Мессенджеры галереи: из исходных данных владельца строим ссылки с готовым текстом. */
export type MessengerKind = "telegram" | "whatsapp" | "max";

/** null — канала нет. Заполняет владелец (CLAUDE.md §2.4: никаких выдуманных контактов). */
export type MessengerChannels = {
  /** Имя пользователя в Telegram, можно с @. Личный или бизнес-аккаунт: в канал написать нельзя. */
  telegram: string | null;
  /** Номер WhatsApp с кодом страны; скобки, пробелы, дефисы и + допустимы. */
  whatsapp: string | null;
  /** Полная ссылка на профиль в MAX: https://max.ru/… */
  max: string | null;
};

export type MessengerLink = { kind: MessengerKind; label: string; href: string };

export const MESSENGER_LABEL: Record<MessengerKind, string> = {
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  max: "MAX",
};

const TELEGRAM_NAME = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
const WHATSAPP_NUMBER = /^[1-9]\d{9,14}$/;

const withText = (base: string, text?: string) => (text ? `${base}?text=${encodeURIComponent(text)}` : base);

export function telegramHref(name: string | null | undefined, text?: string): string | null {
  const clean = (name ?? "").trim().replace(/^@/, "");
  return TELEGRAM_NAME.test(clean) ? withText(`https://t.me/${clean}`, text) : null;
}

export function whatsappHref(phone: string | null | undefined, text?: string): string | null {
  const digits = (phone ?? "").replace(/[\s()+-]/g, "");
  return WHATSAPP_NUMBER.test(digits) ? withText(`https://wa.me/${digits}`, text) : null;
}

/** MAX не принимает текст в ссылке — только профиль. */
export function maxHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" && u.hostname === "max.ru" && u.pathname.length > 1 ? u.href : null;
  } catch {
    return null;
  }
}

/** Только заполненные и корректные каналы: Telegram → WhatsApp → MAX. */
export function messengerLinks(channels: MessengerChannels, text?: string): MessengerLink[] {
  const hrefs: [MessengerKind, string | null][] = [
    ["telegram", telegramHref(channels.telegram, text)],
    ["whatsapp", whatsappHref(channels.whatsapp, text)],
    ["max", maxHref(channels.max)],
  ];
  return hrefs.flatMap(([kind, href]) => (href ? [{ kind, label: MESSENGER_LABEL[kind], href }] : []));
}

/** Готовое сообщение о предмете: название и адрес страницы. */
export function itemMessage(title: string, url: string): string {
  return `Здравствуйте! Интересует предмет: ${title} — ${url}`;
}
```

  `lib/site.ts`:
  - импорт `import { messengerLinks, type MessengerChannels, type MessengerKind } from "@/lib/messengers";`;
  - в типе `Site` три поля `telegram`, `telegramHref`, `whatsappHref` заменить на
    `channels: MessengerChannels;`;
  - в объекте `site` строки `telegram: null, telegramHref: null, whatsappHref: null,` заменить на:

```ts
  // Мессенджеры: имя в Telegram, номер WhatsApp, ссылка на профиль MAX. Набор выбирает владелец.
  channels: { telegram: null, whatsapp: null, max: null },
```

  - `ContactLink` и `contactLinks`:

```ts
export type ContactLink = {
  kind: "phone" | "email" | MessengerKind;
  label: string;
  href: string;
};

/** Только заполненные каналы связи. */
export function contactLinks(): ContactLink[] {
  const out: ContactLink[] = [];
  if (site.phone && site.phoneHref) out.push({ kind: "phone", label: site.phone, href: site.phoneHref });
  if (site.email && site.emailHref) out.push({ kind: "email", label: site.email, href: site.emailHref });
  return [...out, ...messengerLinks(site.channels)];
}
```

  `lib/seo/jsonld.ts`:
  - импорт `import { messengerLinks } from "@/lib/messengers";`;
  - строку `...(site.telegramHref ? { sameAs: [site.telegramHref] } : {}),` заменить на:

```ts
    // Профили галереи. WhatsApp — номер, а не страница профиля, поэтому не в sameAs.
    ...(() => {
      const profiles = messengerLinks(site.channels)
        .filter((l) => l.kind !== "whatsapp")
        .map((l) => l.href);
      return profiles.length > 0 ? { sameAs: profiles } : {};
    })(),
```

  `components/marketing/ContactChannels.tsx` целиком:

```tsx
import { Mail, MessageCircle, MessageSquare, Phone, Send, type LucideIcon } from "lucide-react";
import { contactLinks, type ContactLink } from "@/lib/site";
import type { Goal } from "@/lib/analytics";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const ICONS: Record<ContactLink["kind"], LucideIcon> = {
  phone: Phone,
  email: Mail,
  telegram: Send,
  whatsapp: MessageCircle,
  max: MessageSquare,
};

const GOALS: Record<ContactLink["kind"], Goal> = {
  phone: "phone_click",
  email: "email_click",
  telegram: "messenger_click",
  whatsapp: "messenger_click",
  max: "messenger_click",
};

export function ContactChannels({ className = "" }: { className?: string }) {
  const links = contactLinks();
  if (links.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {links.map(({ kind, label, href }) => {
        const Icon = ICONS[kind];
        const messenger = kind !== "phone" && kind !== "email";
        return (
          <TrackedLink
            key={kind}
            href={href}
            goal={GOALS[kind]}
            params={messenger ? { channel: kind, place: "contacts" } : undefined}
            className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <Icon className="size-4" strokeWidth={1.5} aria-hidden />
            {label}
          </TrackedLink>
        );
      })}
    </div>
  );
}
```

  Если в lucide-react 1.22 тип называется не `LucideIcon`, проверить:
  `grep -n "LucideIcon" node_modules/lucide-react/dist/lucide-react.d.ts | head`. Взять экспортируемое
  имя типа.

  `components/item/MessengerButtons.tsx`:

```tsx
import { MessageCircle, MessageSquare, Send } from "lucide-react";
import { itemMessage, messengerLinks, type MessengerKind } from "@/lib/messengers";
import { site } from "@/lib/site";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const ICONS: Record<MessengerKind, typeof Send> = { telegram: Send, whatsapp: MessageCircle, max: MessageSquare };

/** «Спросить о предмете» в мессенджере: чат открывается с названием и адресом предмета. */
export function MessengerButtons({ title, path }: { title: string; path: string }) {
  const links = messengerLinks(site.channels, itemMessage(title, new URL(path, site.url).href));
  if (links.length === 0) return null;
  return (
    <div className="space-y-3">
      <p className="eyebrow">Спросить о предмете</p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const Icon = ICONS[l.kind];
          return (
            <TrackedLink
              key={l.kind}
              href={l.href}
              goal="messenger_click"
              params={{ channel: l.kind, place: "item" }}
              className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <Icon className="size-4" strokeWidth={1.5} aria-hidden />
              {l.label}
            </TrackedLink>
          );
        })}
      </div>
    </div>
  );
}
```

  `app/(storefront)/item/[slug]/page.tsx`:
  - импорт `import { MessengerButtons } from "@/components/item/MessengerButtons";`;
  - в блоке CTA после `{item.status !== "sold" && (… MakeOffer / RequestMedia …)}`:

```tsx
            {item.status !== "sold" && (
              <MessengerButtons title={item.title_ru} path={`/item/${item.slug}`} />
            )}
```

- [ ] **Step 4:** `grep -rn "telegramHref\|whatsappHref\|site\.telegram\b" app components lib tests scripts` → пусто.
  Затем `pnpm vitest run` целиком → PASS.

- [ ] **Step 5:** `pnpm lint && pnpm build`, `pnpm check:launch`. Последняя команда по-прежнему падает
  только на контактах, реквизитах и адресе сайта: каналы мессенджеров для запуска не обязательны. Затем
  `pnpm exec playwright test smoke cro a11y`. Пока каналов нет, вёрстка не меняется.

- [ ] **Step 6: Commit:**
  - `git add lib/messengers.ts lib/site.ts lib/seo/jsonld.ts components/marketing/ContactChannels.tsx components/item/MessengerButtons.tsx "app/(storefront)/item/[slug]/page.tsx" tests/unit/messengers.test.ts tests/unit/messenger-buttons.test.ts tests/unit/site-contacts.test.ts tests/unit/jsonld.test.ts`;
  - сообщение «feat(contacts): мессенджеры Telegram / WhatsApp / MAX из site.channels; «Спросить о предмете» с готовым текстом».

---

### Task 9: «Поделиться» на карточке и в журнале; OG-картинка без цены и без обрезки

Кнопки «Поделиться» работают так:
- Где есть системное меню (`navigator.share`, обычно телефон), одна кнопка «Отправить ссылку».
- Иначе — ссылки на Telegram и ВКонтакте.
- Всегда есть «Скопировать ссылку».
- В ссылку добавляется `utm_source=share&utm_medium=<telegram|vk|native|copy>`: переходы по ним видны в
  Метрике и в атрибуции заявок. Для Яндекса `utm_*` уже в Clean-param.

OG-картинка предмета сейчас нарушает правила:
- показывает `formatPrice` у предмета в наличии: все цены «по запросу», цена не должна утекать даже
  теоретически;
- обрезает фото (`objectFit: "cover"`, против §2.3).

Исправление: строка статуса без цены, фото целиком на светлом паспарту.

**Files:**
- Create: `lib/share.ts`, `components/item/ShareButtons.tsx`, `lib/seo/og.ts`
- Modify:
  - `app/(storefront)/item/[slug]/page.tsx`, `app/(storefront)/journal/[slug]/page.tsx` (подвал статьи);
  - `app/(storefront)/item/[slug]/opengraph-image.tsx`;
  - `tests/e2e/smoke.spec.ts`.
- Test: `tests/unit/share.test.ts`, `tests/unit/share-buttons.test.ts`, `tests/unit/og.test.ts`

**Interfaces:**
- Consumes: `reachGoal("share_click", { network })` (Task 3); порядок фото — обложка первой (Task 6).
- Produces:
  - `type ShareChannel = "telegram" | "vk" | "native" | "copy"`;
  - `sharedUrl(url, channel): string`;
  - `shareLinks(url, title): { network: "telegram" | "vk"; label: string; href: string }[]`;
  - `ShareButtons({ url, title })`;
  - `ogStatusLine(status): string | null`.

- [ ] **Step 1: Тесты.** `tests/unit/share.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { sharedUrl, shareLinks } from "@/lib/share";

const URL_ITEM = "https://example.com/item/vaza";

describe("sharedUrl", () => {
  it("метка share и канал; прежние параметры сохраняются", () => {
    const u = new URL(sharedUrl(`${URL_ITEM}?x=1`, "copy"));
    expect(u.searchParams.get("utm_source")).toBe("share");
    expect(u.searchParams.get("utm_medium")).toBe("copy");
    expect(u.searchParams.get("x")).toBe("1");
    expect(u.pathname).toBe("/item/vaza");
  });
});

describe("shareLinks", () => {
  it("Telegram и ВКонтакте с адресом, названием и своей меткой", () => {
    const [tg, vk] = shareLinks(URL_ITEM, "Ваза «Ирис»");
    expect(tg.label).toBe("Поделиться в Telegram");
    const tgUrl = new URL(tg.href);
    expect(tgUrl.origin + tgUrl.pathname).toBe("https://t.me/share/url");
    expect(tgUrl.searchParams.get("url")).toBe(sharedUrl(URL_ITEM, "telegram"));
    expect(tgUrl.searchParams.get("text")).toBe("Ваза «Ирис»");

    expect(vk.label).toBe("Поделиться во ВКонтакте");
    const vkUrl = new URL(vk.href);
    expect(vkUrl.origin + vkUrl.pathname).toBe("https://vk.com/share.php");
    expect(vkUrl.searchParams.get("url")).toBe(sharedUrl(URL_ITEM, "vk"));
    expect(vkUrl.searchParams.get("title")).toBe("Ваза «Ирис»");
  });
});
```

  `tests/unit/share-buttons.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { ShareButtons } from "@/components/item/ShareButtons";

const props = { url: "https://example.com/item/vaza", title: "Ваза" };
let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("ShareButtons", () => {
  it("без системного меню — Telegram, ВКонтакте и копирование", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    expect(host.querySelector('a[aria-label="Поделиться в Telegram"]')).not.toBeNull();
    expect(host.querySelector('a[aria-label="Поделиться во ВКонтакте"]')).not.toBeNull();

    const copy = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Скопировать ссылку"))!;
    await act(async () => copy.click());
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("utm_medium=copy"));
    expect(reachGoal).toHaveBeenCalledWith("share_click", { network: "copy" });
    expect(host.querySelector('[role="status"]')!.textContent).toBe("Ссылка скопирована");
  });

  it("с системным меню — одна кнопка «Отправить ссылку»", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    expect(host.querySelector('a[aria-label="Поделиться в Telegram"]')).toBeNull();
    const send = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Отправить ссылку"))!;
    await act(async () => send.click());
    expect(share).toHaveBeenCalledWith({ title: "Ваза", url: expect.stringContaining("utm_medium=native") });
    expect(reachGoal).toHaveBeenCalledWith("share_click", { network: "native" });
  });
});
```

  `tests/unit/og.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ogStatusLine } from "@/lib/seo/og";

describe("ogStatusLine", () => {
  it.each([
    ["in_stock", "В наличии"],
    ["reserved", "В резерве"],
    ["sold", "Продано"],
    ["draft", null],
    ["archived", null],
    [null, null],
  ] as const)("%s → %s", (status, expected) => {
    expect(ogStatusLine(status)).toBe(expected);
  });
});

describe("OG-картинка предмета", () => {
  const src = readFileSync(path.resolve(__dirname, "../../app/(storefront)/item/[slug]/opengraph-image.tsx"), "utf8");
  it("без цены: все цены «по запросу» (§2.4, миграция 0020)", () => {
    expect(src).not.toContain("formatPrice");
    expect(src).not.toMatch(/\.price\b/);
  });
  it("фото не обрезается (§2.3)", () => {
    expect(src).not.toContain('objectFit: "cover"');
    expect(src).toContain('objectFit: "contain"');
  });
});
```

- [ ] **Step 2: Запустить — должны упасть:** `pnpm vitest run tests/unit/share.test.ts tests/unit/share-buttons.test.ts tests/unit/og.test.ts`
  Expected: FAIL. Модулей нет, в OG есть `formatPrice` и `cover`.

- [ ] **Step 3: Реализация** — `lib/share.ts`:

```ts
export type ShareChannel = "telegram" | "vk" | "native" | "copy";

/** Адрес, которым делятся: utm_source=share, канал — в utm_medium (видно в Метрике и атрибуции). */
export function sharedUrl(url: string, channel: ShareChannel): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "share");
  u.searchParams.set("utm_medium", channel);
  return u.href;
}

export function shareLinks(url: string, title: string): { network: "telegram" | "vk"; label: string; href: string }[] {
  const tg = new URL("https://t.me/share/url");
  tg.searchParams.set("url", sharedUrl(url, "telegram"));
  tg.searchParams.set("text", title);
  const vk = new URL("https://vk.com/share.php");
  vk.searchParams.set("url", sharedUrl(url, "vk"));
  vk.searchParams.set("title", title);
  return [
    { network: "telegram", label: "Поделиться в Telegram", href: tg.href },
    { network: "vk", label: "Поделиться во ВКонтакте", href: vk.href },
  ];
}
```

  `components/item/ShareButtons.tsx`:

```tsx
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Link2, Share2 } from "lucide-react";
import { reachGoal } from "@/lib/analytics";
import { sharedUrl, shareLinks } from "@/lib/share";

const LINK =
  "inline-flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink";

const noSubscribe = () => () => {};
const hasNativeShare = () => typeof navigator.share === "function";

/** «Поделиться»: системное меню, где оно есть, иначе Telegram и ВКонтакте; всегда — копирование. */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  // На сервере меню нет; после гидратации — как в браузере, без setState в эффекте.
  const native = useSyncExternalStore(noSubscribe, hasNativeShare, () => false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    reachGoal("share_click", { network: "copy" });
    const link = sharedUrl(url, "copy");
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Скопируйте ссылку", link);
    }
  };

  const nativeShare = async () => {
    reachGoal("share_click", { network: "native" });
    try {
      await navigator.share({ title, url: sharedUrl(url, "native") });
    } catch {
      /* посетитель закрыл меню — не ошибка */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <span className="eyebrow">Поделиться</span>
      {native ? (
        <button type="button" onClick={nativeShare} className={LINK}>
          <Share2 className="size-3.5" strokeWidth={1.5} aria-hidden />
          Отправить ссылку
        </button>
      ) : (
        shareLinks(url, title).map((l) => (
          <a
            key={l.network}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={l.label}
            onClick={() => reachGoal("share_click", { network: l.network })}
            className={LINK}
          >
            {l.network === "telegram" ? "Telegram" : "ВКонтакте"}
          </a>
        ))
      )}
      <button type="button" onClick={copy} className={LINK}>
        <Link2 className="size-3.5" strokeWidth={1.5} aria-hidden />
        Скопировать ссылку
      </button>
      <span role="status" className="text-xs text-accent">
        {copied ? "Ссылка скопирована" : ""}
      </span>
    </div>
  );
}
```

  `setCopied(false)` вызывается в таймере, а не синхронно в эффекте: правило
  `react-hooks/set-state-in-effect` соблюдено.

  `lib/seo/og.ts`:

```ts
import type { ItemStatus } from "@/types/database";

/**
 * Строка статуса на OG-картинке предмета. Цены нет никогда: все цены «по запросу»
 * (CLAUDE.md §5, миграция 0020), картинка не должна стать каналом утечки.
 */
export function ogStatusLine(status: ItemStatus | null | undefined): string | null {
  switch (status) {
    case "in_stock":
      return "В наличии";
    case "reserved":
      return "В резерве";
    case "sold":
      return "Продано";
    default:
      return null;
  }
}
```

  `app/(storefront)/item/[slug]/opengraph-image.tsx`:
  - импорт `formatPrice` заменить на `import { ogStatusLine } from "@/lib/seo/og";`;
  - блок `const price = …;` заменить на `const status = ogStatusLine(item?.status);`;
  - `{price && (<div style={{ marginTop: 28, fontSize: 34, color: "#8a6e49" }}>{price}</div>)}` →

```tsx
            {status ? <div style={{ marginTop: 28, fontSize: 34, color: "#8a6e49" }}>{status}</div> : null}
```

  - блок `{cover && (<img … objectFit: "cover" … />)}` →

```tsx
        {cover ? (
          // Фото целиком на светлом паспарту (CLAUDE.md §2.3), без обрезки.
          <div
            style={{
              width: 500,
              height: 630,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#faf8f2",
            }}
          >
            <img src={cover} alt="" width={436} height={566} style={{ width: 436, height: 566, objectFit: "contain" }} />
          </div>
        ) : null}
```

  В Satori у элемента может быть только один текстовый узел (CLAUDE.md §8): строка статуса — один узел.

  `app/(storefront)/item/[slug]/page.tsx`:
  - импорты `import { ShareButtons } from "@/components/item/ShareButtons";`,
    `import { site } from "@/lib/site";`;
  - в правой колонке после `<dl>` характеристик (`{specs.length > 0 && (…)}`):

```tsx
          <ShareButtons url={new URL(`/item/${item.slug}`, site.url).href} title={item.title_ru} />
```

  `app/(storefront)/journal/[slug]/page.tsx`:
  - импорты `import { ShareButtons } from "@/components/item/ShareButtons";`,
    `import { site } from "@/lib/site";`;
  - подвал статьи:

```tsx
      <footer className="flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
        <Link href="/journal" className="text-xs uppercase tracking-[0.16em] text-accent link-underline pb-0.5">
          ← Все статьи
        </Link>
        <ShareButtons url={new URL(`/journal/${post.slug}`, site.url).href} title={post.title_ru} />
      </footer>
```

- [ ] **Step 4:** `pnpm vitest run tests/unit/share.test.ts tests/unit/share-buttons.test.ts tests/unit/og.test.ts tests/unit/client-bundle-guard.test.ts` → PASS.

- [ ] **Step 5: e2e** — в `tests/e2e/smoke.spec.ts`:

```ts
test("«Поделиться»: ссылки Telegram и ВКонтакте несут метку share", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  test.skip(await page.evaluate(() => typeof navigator.share === "function"), "в браузере есть системное меню");
  for (const [name, medium] of [["Поделиться в Telegram", "telegram"], ["Поделиться во ВКонтакте", "vk"]]) {
    const href = await page.getByRole("link", { name }).getAttribute("href");
    const shared = new URL(new URL(href!).searchParams.get("url")!);
    expect(shared.pathname).toMatch(/^\/item\//);
    expect(shared.searchParams.get("utm_source")).toBe("share");
    expect(shared.searchParams.get("utm_medium")).toBe(medium);
  }
});

test("OG-картинка предмета отдаётся", async ({ page, request }) => {
  const path = await firstItemPath(page);
  const res = await request.get(`${path}/opengraph-image`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});
```

- [ ] **Step 6:** `pnpm lint && pnpm test && pnpm build`, затем `pnpm test:e2e`. Снимок `item.png`
  изменится (блок «Поделиться») — обновить осознанно. Открыть `/item/<slug>/opengraph-image` локально:
  - фото целиком на паспарту;
  - статус без цены;
  - `pnpm build` не упал на Satori.

- [ ] **Step 7: Commit:**
  - `git add lib/share.ts components/item/ShareButtons.tsx lib/seo/og.ts "app/(storefront)/item/[slug]/opengraph-image.tsx" "app/(storefront)/item/[slug]/page.tsx" "app/(storefront)/journal/[slug]/page.tsx" tests/unit/share.test.ts tests/unit/share-buttons.test.ts tests/unit/og.test.ts tests/e2e/smoke.spec.ts`
    и снимок;
  - сообщение «feat(share): «Поделиться» на карточке и в журнале; OG предмета без цены и без обрезки фото».

---

### Task 10: Плитки разделов на главной → лендинги категорий

Плитки «Разделы коллекции» ведут на `/catalog?category=<slug>`. Это фильтр каталога: для Яндекса там
`noindex`-подобный дубль (Clean-param не чистит `category`). У разделов есть SEO-лендинги
`/category/<slug>` с вводным текстом. Ведём туда.

Ссылки шапки (`NAV_LEFT` в `components/layout/SiteHeader.tsx`: Живопись, Иконы, Фарфор) в задачу не
входят. Решает владелец (см. «Выкатка»): в шапке посетитель может ждать именно фильтр.

**Files:**
- Modify: `app/(storefront)/page.tsx` (блок «Разделы коллекции»)
- Test: `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: маршрут `app/(storefront)/category/[slug]` (есть).

- [ ] **Step 1: e2e** — в `tests/e2e/smoke.spec.ts`:

```ts
test("плитки «Разделы коллекции» ведут на лендинги категорий", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section").filter({ hasText: "Разделы коллекции" });
  await expect(section.locator('a[href^="/catalog?category="]')).toHaveCount(0);
  const tile = section.locator('a[href^="/category/"]').first();
  await expect(tile).toBeVisible();
  const href = await tile.getAttribute("href");
  await tile.click();
  await page.waitForURL(`**${href}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
```

- [ ] **Step 2: Запустить — должен упасть:**
  `pnpm build && pnpm exec playwright test smoke -g "Разделы коллекции"`
  Expected: FAIL. Найдены ссылки `/catalog?category=…`, а `/category/` нет.

- [ ] **Step 3: Реализация** — в `app/(storefront)/page.tsx`
  `href={`/catalog?category=${c.slug}`}` → `href={`/category/${c.slug}`}`.

- [ ] **Step 4:** `pnpm lint && pnpm build && pnpm exec playwright test smoke visual -g "home|Разделы"`.
  Снимки главной не меняются: ссылки не видны.

- [ ] **Step 5: Commit:**
  - `git add "app/(storefront)/page.tsx" tests/e2e/smoke.spec.ts`;
  - сообщение «feat(home): плитки разделов ведут на лендинги категорий».

---

### Task 11: Дизайн-ревью витрины по скриншотам и правки

Скриншоты главной, каталога, карточки и статьи журнала (десктоп 1440×900 и телефон 390×844), плюс
лайтбокс и липкая панель. Ревью — `design:design-critique` и агент `ecc:a11y-architect` (CLAUDE.md §16).

Правки вносятся только в рамках существующей дизайн-системы: токены и утилиты `app/globals.css`,
компоненты фазы. Две правки известны заранее:
- склонение «1 предметов» → «1 предмет»;
- фокус в поле суммы при открытии «Предложи свою цену», как у остальных форм.

Остальное определяет ревью по протоколу в Step 5.

**Files:**
- Modify:
  - `lib/format/index.ts` (`formatItemCount`);
  - `app/(storefront)/catalog/page.tsx`, `app/(storefront)/category/[slug]/page.tsx`,
    `app/(storefront)/era/[slug]/page.tsx`, `components/marketing/MakerSpotlight.tsx`;
  - `components/item/MakeOffer.tsx`;
  - `tests/e2e/visual.spec.ts` и снимки.
- Test: `tests/unit/format.test.ts`

**Interfaces:**
- Produces: `formatItemCount(n: number): string` («1 предмет», «2 предмета», «5 предметов»).

- [ ] **Step 1: Скриншоты.** Нужна сборка с настоящими картинками. В `.env.local` задать
  `NEXT_PUBLIC_SUPABASE_STORAGE_URL` на боевой Storage (CLAUDE.md §13, «Локально», п. 6).

```bash
cd /home/user/antik && pnpm build && (pnpm exec next start -p 4190 > /tmp/reliqua-review-server.log 2>&1 &)
mkdir -p /tmp/reliqua-review
```

  `/tmp/reliqua-review/shots.cjs`. Скрипт вне репозитория, запускается из корня репозитория, чтобы найти
  `@playwright/test`:

```js
const { createRequire } = require("node:module");
const { existsSync, mkdirSync } = require("node:fs");
const { chromium } = createRequire(process.cwd() + "/package.json")("@playwright/test");

const BASE = "http://127.0.0.1:4190";
const OUT = "/tmp/reliqua-review";
const EXE = ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"].find((p) => existsSync(p));

(async () => {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});
  for (const [vp, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: vp === "mobile" ? 2 : 1 });
    await ctx.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
    const page = await ctx.newPage();
    await page.goto(BASE + "/catalog");
    const item = await page.locator('a[href^="/item/"]').first().getAttribute("href");
    await page.goto(BASE + "/journal");
    const post = await page.locator('a[href^="/journal/"]').first().getAttribute("href");
    for (const [name, path] of [["home", "/"], ["catalog", "/catalog"], ["item", item], ["journal", post]]) {
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      await page.screenshot({ path: `${OUT}/${vp}-${name}.png`, fullPage: true });
    }
    await page.goto(BASE + item, { waitUntil: "networkidle" });
    await page.locator('[data-slide="0"]').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${vp}-lightbox.png` });
    await page.keyboard.press("Escape");
    if (vp === "mobile") {
      await page.locator("#item-cta").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 200));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${vp}-sticky.png` });
    }
    await ctx.close();
  }
  await browser.close();
})();
```

```bash
cd /home/user/antik && node /tmp/reliqua-review/shots.cjs && ls /tmp/reliqua-review/*.png
```

  Ожидается 14 файлов: 2 × (4 страницы + лайтбокс) + `mobile-sticky.png`.

- [ ] **Step 2: Ревью.**
  - Вызвать скилл `design:design-critique`, передать скриншоты из `/tmp/reliqua-review/`. Контекст:
    - бренд RELIQUA, светлая редакционная галерея;
    - правила §2.3 (фото целиком) и §2.6 (галерея, не магазин);
    - цены «по запросу».
  - Параллельно агент `ecc:a11y-architect`: прогон по тем же экранам и по `components/item/Lightbox.tsx`,
    `Gallery.tsx`, `StickyItemCta.tsx`, `ShareButtons.tsx`.
  - Итог — список замечаний с приоритетом.

- [ ] **Step 3: Известная правка 1 — склонение.** Тест в `tests/unit/format.test.ts`:
  - добавить `formatItemCount` в импорт;
  - дописать:

```ts
describe("formatItemCount", () => {
  it.each([
    [0, "0 предметов"],
    [1, "1 предмет"],
    [2, "2 предмета"],
    [4, "4 предмета"],
    [5, "5 предметов"],
    [11, "11 предметов"],
    [21, "21 предмет"],
    [22, "22 предмета"],
    [112, "112 предметов"],
  ])("%i → %s", (n, expected) => {
    expect(formatItemCount(n)).toBe(expected);
  });
});
```

  `pnpm vitest run tests/unit/format.test.ts` → FAIL (нет экспорта). Реализация в `lib/format/index.ts`:

```ts
const ITEM_FORMS = { one: "предмет", few: "предмета", many: "предметов", other: "предметов" } as const;

/** «1 предмет», «2 предмета», «5 предметов» — по правилам русского (Intl.PluralRules). */
export function formatItemCount(n: number): string {
  const rule = new Intl.PluralRules("ru-RU").select(n) as keyof typeof ITEM_FORMS;
  return `${n} ${ITEM_FORMS[rule] ?? ITEM_FORMS.many}`;
}
```

  Заменить:
  - `{total} предметов` в `catalog/page.tsx`, `category/[slug]/page.tsx`, `era/[slug]/page.tsx` на
    `{formatItemCount(total)}` (импорт из `@/lib/format`);
  - в `MakerSpotlight.tsx` `` `${m.item_count} предметов →` `` на `` `${formatItemCount(m.item_count)} →` ``.

  `grep -rn "} предметов" app components` → пусто. `pnpm vitest run tests/unit/format.test.ts` → PASS.

- [ ] **Step 4: Известная правка 2 — фокус в форме предложения.** В `components/item/MakeOffer.tsx`
  полю `offer_amount` добавить `autoFocus`. После клика «Предложи свою цену» фокус в поле суммы, как у
  «Запросить фото / видео» (Task 5) и листа ожидания. Если у `WaitlistForm` первого поля без `autoFocus`,
  добавить тоже.

  `pnpm vitest run tests/unit/forms-pii-keys.test.ts` → PASS. Поля те же, меняется только фокус.

- [ ] **Step 5: Замечания ревью — протокол.** Каждое замечание из Step 2 разобрать одним из трёх
  способов:
  1. **Править в этой задаче** — если правка затрагивает только файлы этой фазы или вёрстку витрины,
     использует существующие токены `globals.css` и не трогает:
     - правила §2;
     - юридические тексты;
     - список вне рамок фазы (Global Constraints).

     Каждая такая правка — отдельный коммит: «fix(design): <что> — по дизайн-ревью». Если поведение
     проверяемо, добавить тест (юнит или e2e).
  2. **Владельцу** — тексты, позиционирование, навигация шапки, новые разделы, фото. Записать в отчёт,
     не править.
  3. **Отклонить** — с одной строкой причины в отчёте. Например, противоречит §2.3: «обрезать фото в
     карточке для ровной сетки».

  Итог задачи — таблица «замечание → решение → коммит» в отчёте контроллеру.

- [ ] **Step 6: Визуальные снимки новых экранов** — в `tests/e2e/visual.spec.ts`:
  - импорт `import { firstItemPath, firstJournalPath } from "./helpers";`;
  - тесты:

```ts
test("visual: item page (mobile)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(await firstItemPath(page));
  // Липкая панель на полностраничном снимке встаёт в произвольное место — убираем.
  await page.addStyleTag({ content: "[data-sticky-cta]{display:none!important}" });
  await snapshot(page, "item-mobile.png");
});

test("visual: journal post", async ({ page }) => {
  await page.goto(await firstJournalPath(page));
  await snapshot(page, "journal.png");
});
```

  `pnpm exec playwright test visual -g "item page \(mobile\)|journal post" --update-snapshots`. Затем
  `pnpm exec playwright test visual` целиком → PASS. Новые PNG просмотреть глазами.

- [ ] **Step 7:** `pnpm lint && pnpm test && pnpm build && pnpm test:e2e`. Остановить сервер ревью:
  `pkill -f "next start -p 4190"`.

- [ ] **Step 8: Commit** (известные правки и снимки; правки по ревью — своими коммитами из Step 5):
  - `git add lib/format/index.ts "app/(storefront)/catalog/page.tsx" "app/(storefront)/category/[slug]/page.tsx" "app/(storefront)/era/[slug]/page.tsx" components/marketing/MakerSpotlight.tsx components/item/MakeOffer.tsx components/item/WaitlistForm.tsx tests/unit/format.test.ts tests/e2e/visual.spec.ts tests/e2e/visual.spec.ts-snapshots`;
  - сообщение «fix(design): склонение «предмет/предмета/предметов», фокус в форме предложения; снимки карточки на телефоне и статьи».

---

### Task 12: Документация 0.15.0

**Files:**
- Modify: `CLAUDE.md`, `package.json` (`version`), `docs/plans/2026-12-06-vitrina-roadmap.md`

- [ ] **Step 1: `CLAUDE.md`.**
  - Шапка: `Текущая версия: **0.15.0** (<дата выкатки>)`.
  - §2.3: после «…любых превью в журнале.» добавить: «Сюда же лайтбокс (`components/item/Lightbox.tsx`)
    и OG-картинка предмета: фото целиком на паспарту.»
  - §3, таблица: две строки.

    | Слой | Технология | Версия |
    |---|---|---|
    | Шрифты | `next/font/local`: Manrope и Reliqua Display (Playfair Display, OFL, переименован) — `app/fonts/` | — |
    | Картинки | `next/image` + `images.loaderFile` (`lib/images/loader.ts`): фото из Supabase render, `/_next/image` только для `public/` | — |

  - §4:
    - `components/item` — добавить `Lightbox`, `StickyItemCta`, `ConditionReport`, `RequestMediaLink`,
      `MessengerButtons`, `ShareButtons`, `anchors.ts`, `styles.ts`;
    - `lib/` — добавить `images/` (loader, storage-url, order), `content/rich-text.ts`, `messengers.ts`,
      `share.ts`, `gallery.ts`, `hooks/useBuyNow.ts`, `seo/og.ts`;
    - в `app/` — `fonts/`.
  - §4: в описании `proxy.ts` добавить «+ 308 для путей с обратным слэшем (`lib/backslash-path.ts`)».
  - §8:
    - новый пункт: «Пути с `\` или `%5C` — 308 на путь без них (`proxy.ts`, отдельная запись
      `matcher`). На Vercel такие адреса давали 500 (`MODULE_NOT_FOUND` в лаунчере) или дубль страницы.»;
    - пункт «OG-картинки» дополнить: «у предмета — без цены, фото целиком»;
    - новый пункт: «Ссылки „Поделиться“ несут `utm_source=share&utm_medium=<канал>`; `utm_*` в Clean-param».
  - §9:
    - в абзац «Цели Метрики» добавить `share_click` (`network`), `sticky_cta_click`, `lightbox_open`;
    - у `messenger_click` указать параметры `{ channel, place }`.

    Новый абзац: «**Мессенджеры.** `site.channels` (`telegram` — имя, `whatsapp` — номер, `max` —
    ссылка на профиль) — `null`, пока владелец не дал настоящие. На карточке блок „Спросить о
    предмете“ с готовым текстом (`lib/messengers.ts`); у MAX текст не предзаполняется.»
  - §10, «Предметы»: «Описание состояния (многострочное) видно на витрине в блоке „Состояние“.»
  - §14:
    - удалить пункт «Известная нестабильность сборки: `next/font/google`…»;
    - добавить пункт «Каналы мессенджеров (`site.channels`) — `null`; владелец выбирает набор и даёт
      данные»;
    - добавить пункт «Ссылки шапки „Живопись / Иконы / Фарфор“ ведут в фильтр каталога, а не на
      лендинги — решение владельца».
  - §15: пункт 8 — ✅ с кратким итогом и (0.15.0).
  - «История версий», сверху:

```markdown
### [0.15.0] — <ГГГГ-ММ-ДД> · <хэши>
Фаза 3: витрина уровня топ-галерей. Миграций нет.
- **Фото предмета.** Лента со свайпом, лайтбокс на `<dialog>` с зумом, клавишами и свайпом; фото по
  порядку из админки (обложка первой). Картинки берутся прямо из Supabase render (`images.loaderFile`),
  без второй трансформации на Vercel; `/_next/image` больше не проксирует Storage.
- **Карточка.** «Вес», блок «Состояние» со ссылкой на запрос фото; на телефоне липкая «Приобрести»
  (не перекрывает cookie-баннер); «Поделиться» (системное меню / Telegram / ВК / копирование);
  мессенджеры с готовым текстом — появятся, когда владелец даст каналы.
- **Журнал и лендинги.** RichText: списки, жирный, курсив, ссылки (белый список адресов), цитаты;
  заголовок больше не глотает абзац; журнал рендерится через RichText.
- **SEO.** OG-картинка предмета без цены и без обрезки; плитки разделов на главной ведут на лендинги.
- **Сборка.** Шрифты в репозитории (`next/font/local`), Playfair переименован в Reliqua Display по OFL.
- **Дизайн-ревью.** <итог из отчёта Task 11 — 2–4 пункта>.
```

    Хэши: `git log --format=%h --reverse origin/main..HEAD`. Дата — день мержа. Итог ревью — из таблицы
    Task 11, Step 5.

- [ ] **Step 2:** `package.json`: `"version": "0.15.0"`.

- [ ] **Step 3: Дорожная карта.** В `docs/plans/2026-12-06-vitrina-roadmap.md` номера миграций фазы 4
  сдвигаются: 0023 занята листом ожидания.
  - `0023_media.sql` → `0024_media.sql`;
  - `0024_reservations.sql` → `0025_reservations.sql`.

  Заголовок «Фаза 3 …» отметить «✅ (0.15.0)». Проверка: `grep -n "0023_media\|0024_reservations" docs/plans/2026-12-06-vitrina-roadmap.md` → пусто.

  История версий начинается с 0.14.1 — запись 0.15.0 ставится над ней. Если Task 0 выкатывался
  раньше фазы отдельным релизом, у него своя запись `[0.14.2]` (её делает контроллер при выкатке), и в
  0.15.0 он не повторяется.

- [ ] **Step 4:** `pnpm lint && pnpm test && pnpm build`. Код не менялся, это проверка, что документация
  не задела ничего лишнего.

- [ ] **Step 5: Commit:**
  - `git add CLAUDE.md package.json docs/plans/2026-12-06-vitrina-roadmap.md`;
  - сообщение «docs: CLAUDE.md и дорожная карта — 0.15.0».

---

## Выкатка (контроллер, после итогового ревью)

0. **Task 0 можно выкатить раньше фазы.** Это прод-баг: отдельный коммит, без миграций, проверка —
   Task 0, Step 9.
1. **CI и ревью.** CI зелёный на ветке. Итоговое ревью:
   - агент `reliqua-guardian` (правила §2: фото целиком в лайтбоксе и OG, цены нет в OG, нет «магазина»,
     каналы не выдуманы);
   - `ecc:security-reviewer`: `safeHref` в RichText, `messengers.ts`, `/_next/image` без
     `remotePatterns`, внешние ссылки с `rel="noopener noreferrer"`.

   CI гоняет только `smoke`, `a11y`, `forms`, `cro`. Визуальные снимки контроллер прогоняет локально:
   `pnpm exec playwright test visual`.
2. **БД.** Миграций в фазе нет: `git diff origin/main --stat -- supabase/` → пусто. MCP
   `apply_migration` не вызывается.
3. **Preview-деплой Vercel** (ветка). Проверить:
   - на карточке фото грузятся с `…supabase.co/storage/v1/render/image/public/…?width=…&resize=contain`
     (DevTools → Network), а не с `/_next/image`;
   - `/_next/image?url=%2Fhero-gallery.jpg&w=640&q=75` → 200;
   - `/_next/image?url=<адрес Storage>&w=640&q=75` → 400;
   - шрифты — `/_next/static/media/*.woff2`, запросов к `fonts.gstatic.com` нет;
   - лайтбокс, свайп и липкая панель на телефоне;
   - `/item/<slug>/opengraph-image` — без цены, фото целиком.
4. **Lighthouse** через chrome-devtools MCP (`lighthouse_audit`, мобильный профиль) на preview: главная и
   карточка предмета, до и после (прод `main` против preview). Ожидается:
   - LCP карточки не хуже;
   - CLS ≤ 0,1 (`adjustFontFallback` держит метрики);
   - нет ошибок консоли.

   Цифры — в отчёт владельцу.
5. **Если `loaderFile` на Vercel ведёт себя иначе**, чем локально (битые картинки, 4xx от Storage, нет
   AVIF/WebP там, где ждали): `git revert` коммита Task 1. Остальные задачи от него не зависят. Галерея
   передаёт адрес объекта Storage, и с возвращёнными `remotePatterns` встроенный оптимизатор берёт его
   сам. Разбор причин — отдельной задачей.
6. **Мерж.** Fast-forward `main` → прод-деплой. MCP Vercel `get_runtime_errors` за первый час — пусто.
   Повторить проверку `curl` из Task 0, Step 9 на https://reliqua.ru: `308`, не `500`.
   Цели в Метрике сейчас не придут: аналитика выключена `NEXT_PUBLIC_ANALYTICS_OFF=1`, пока в политике
   нет абзаца. Новые цели начнут поступать после снятия флага. Флаг снимает владелец вместе с абзацем,
   не эта фаза.
7. **Решения владельца** (передать списком):
   - **Мессенджеры:**
     - какие каналы показывать (Telegram / WhatsApp / MAX), сами данные;
     - для Telegram — личный или бизнес-аккаунт, а не канал: в канал написать нельзя;
     - у MAX текст не предзаполняется.

     Данные — в `site.channels` (`lib/site.ts`).
   - **Цели Метрики:** создать в интерфейсе «JavaScript-событие» с идентификаторами `share_click`,
     `sticky_cta_click`, `lightbox_open`. У `messenger_click` теперь есть параметры визита `channel` и
     `place` — отчёт «Параметры визитов».
   - **Шрифт заголовков:** Playfair Display распространяется в изменённом виде (подмножество), поэтому
     по OFL переименован в «Reliqua Display»; глазами не отличается. Альтернатива — полный файл без
     подмножества под исходным именем: больше вес, OFL-FAQ это допускает. Подтвердить вариант.
   - **Шапка:** ссылки «Живопись / Иконы / Фарфор» вести на лендинги `/category/…` (как плитки) или
     оставить фильтр каталога.
   - **Дизайн-ревью:** пункты «владельцу» из отчёта Task 11.
   - **Тексты:** строки статей, которые после Task 4 стали нумерованными списками без умысла (если
     нашлись в Task 4, Step 9).

## Риски и что проверено заранее

| Риск | Что делаем |
|---|---|
| matcher proxy на Vercel сопоставляется с путём не в том виде (сырой `%5C` или раскодированный `\`) | запись matcher и `hasBackslash` покрывают оба вида; проверка `curl` на preview до мержа (Task 0, Step 9) |
| `images.loaderFile` при `loader: "default"` на Vercel. Локально проверено по исходникам Next 16.2.9; поведение адаптера Vercel не проверено | проверка на preview (Выкатка, п. 3), откат одним `git revert` (п. 5) |
| `raw.githubusercontent.com` закрыт прокси окружения | Task 2, Step 5: остановиться и доложить, окружение не менять |
| Глифы ₽, №, ⌀, ✦ в подмножествах не проверены | `check_cmap.py` печатает недостающие; браузер возьмёт их из системного шрифта; в отчёт |
| Переименование Playfair | решение владельца (Выкатка, п. 7); запасной вариант — полный WOFF2 под исходным именем |
| `env(safe-area-inset-bottom)` равен 0 без `viewport-fit=cover` (его нет в `app/layout.tsx`) | отступ `0.75rem` остаётся; `viewport-fit` не меняем — это затронет весь сайт |
| Telegram `?text=` для `t.me/<имя>` поддерживают не все клиенты | ссылка всё равно открывает чат; владельцу — в списке решений |
| Конфликт с волной правок (баннер, `lib/analytics.ts`, e2e-спеки) | старт после мержа волны (Global Constraints); в `CookieBanner` только атрибут; в спеки — только дописывать |
| CI гоняет 4 спека из 5 (`visual` — нет) | снимки прогоняет исполнитель задачи и контроллер локально |
| jsdom 29 без `showModal`/`close`, `IntersectionObserver`, `Element.scrollTo` | полифилы и фейки в тестах, `?.` в коде |

## Самопроверка плана

**Покрытие спецификации** (фаза 3 в `docs/plans/2026-12-06-vitrina-roadmap.md`):

| Пункт дорожной карты | Задача |
|---|---|
| `Lightbox.tsx` на `<dialog>`: `object-contain` на `bg-surface`, зум, клавиши/свайп, полное разрешение | 6 (+1 — полное разрешение через загрузчик) |
| scroll-snap свайп в `Gallery` на мобильном | 6 |
| «Вес» (`formatWeight`), секция «Состояние» со ссылкой на `RequestMedia` | 5 |
| `StickyItemCta` (IntersectionObserver, safe-area, не перекрывает cookie-баннер, скрыт для sold) | 7 |
| мессенджеры `site.channels`, только заполненные, набор выбирает владелец, текст с названием и URL | 8 |
| `ShareButtons`: `navigator.share`, Telegram, VK, копирование, `utm_source=share` — предмет и журнал | 9 |
| журнал через `RichText`; списки, жирный, ссылки, цитаты без `dangerouslySetInnerHTML` | 4 |
| плитки категорий → `/category/${slug}` | 10 |
| `images.loaderFile` вместо двойной трансформации | 1 |
| Lighthouse через chrome-devtools MCP на preview | Выкатка, п. 4 |
| диалог и sticky CTA в `a11y.spec.ts` | 6, 7 |
| дизайн-ревью: скриншоты → `design:design-critique` + `ecc:a11y-architect`, правки в рамках дизайн-системы | 11 |

Сверх дорожной карты, по находкам исследования:
- прод-баг 500 на `/catalog%5C` (Task 0, запрос координатора), с юнит-тестом, e2e и проверкой `curl`
  после деплоя;
- шрифты локально (Task 2): закрывает хвост §14;
- порядок фото (Task 6);
- OG без цены и обрезки (Task 9): нарушения §2.3 и §2.4 в текущем коде;
- баг заголовка в `RichText` (Task 4);
- сторож клиентского бандла (Task 1): правило координатора.

**Плейсхолдеры.** В шагах нет «TBD», «добавить обработку ошибок», «по аналогии». Три места заполняются
по ходу работы, способ указан явно:
- хэши и дата в истории версий (Task 12, Step 1 — команда `git log`);
- итог дизайн-ревью (Task 11, Step 5 — протокол и таблица в отчёте);
- вес шрифта, если инстансер не сработал (Task 2, Step 5 — точное значение `"400 900"`).

**Согласованность типов и имён:**
- `hasBackslash` и `stripBackslashes` (Task 0) используются только в `proxy.ts`. Проверка стоит до
  `isSupabaseConfigured`, поэтому работает и без env (юнит-тест).
- `reachGoal(goal, params?)` и `GoalParams` (Task 3) используются в Tasks 6, 7, 8, 9 с целями
  `lightbox_open`, `sticky_cta_click`, `messenger_click`, `share_click` — все в `Goal`.
- `TrackedLink.params` (Task 3) используют `ContactChannels` и `MessengerButtons` (Task 8).
- `anchors.ts`: `REQUEST_MEDIA_ID`, `REQUEST_MEDIA_EVENT` (Task 5) и `ITEM_CTA_ID` (Task 7). e2e
  опираются на `#zapros-media` и `#item-cta`.
- `ItemImage.sort_order?`, `is_primary?` (Task 6) — необязательные, `ItemListRow.image` не ломается.
  `orderImages` принимает любые объекты с этими полями.
- `CartItem` — один объект `cartItem` на странице для `BuyButton` и `StickyItemCta`; `useBuyNow(item)`
  общий.
- `site.channels: MessengerChannels` (Task 8) заменяет `telegram` / `telegramHref` / `whatsappHref`. Все
  потребители перечислены и проверяются `grep` (Task 8, Step 4).
- `ConditionReport` принимает `ConditionGrade | null` — тип `ItemDetail.condition`.
- Разметка для тестов: `[data-slide]`, `dialog[data-lightbox]`, `[data-stage]`, `[data-sticky-cta]`,
  `[data-cookie-banner]` — одинаково в компонентах, CSS и тестах.
- Клиентские модули фазы (`loader.ts`, `Lightbox`, `Gallery`, `StickyItemCta`, `RequestMediaLink`,
  `ShareButtons`, `TrackedLink`) импортируют только `lib/images/*`, `lib/gallery`, `lib/analytics`,
  `lib/share`, `lib/hooks/useBuyNow`, `lib/cart/store`, `lib/supabase/storage` и `./anchors` / `./styles`.
  Ни `zod`, ни `lib/validation` — это проверяет сторож из Task 1.
