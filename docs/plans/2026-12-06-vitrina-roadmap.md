# План: RELIQUA → лучшая антикварная витрина России

> Исторический план до переезда. Для новой задачи сверяй [текущую сводку](../WORKSTATE.md) и [порядок выпуска на REG.RU](2026-12-16-reg-ru.md). Команды старого размещения здесь сохранены для истории.

## Контекст

Запрос владельца: «подключай все нужные скиллы и агенты и давай сделаем лучший проект в России»,
уточнение: «уберём „онлайн-магазин“, сделаем лучшую антикварную витрину в России».
Ответы: делаем **всё, кроме онлайн-покупки** (запуск + витрина топ-уровня + удобство админки);
**все цены «по запросу»** (галерейная модель, конверсия — через заявки); домен — **reliqua.ru**;
«магазин» убираем **только из формулировок** — механика «Приобрести» → корзина → заявка остаётся.

Разведка (6 дек 2026) показала: продукт технически сильный, но **не запущен**:
- сессионная ветка стоит на старом `5a6c40d`; прод = `origin/main` `bfe4ae0` (0.10.0);
  не влиты `08c2e84` (единый CLAUDE.md 0.11.0 + хуки) и `4ceda37` (20 vendored-скиллов);
- прод только на `antik-one.vercel.app`; reliqua.ru к Vercel не привязан, NS/A-записей нет;
- 82 предмета (36 в продаже, 46 черновиков, 0 продано), у реальных нет цен; 3 заявки — все тестовые;
- 10 демо-отзывов питают `aggregateRating` (риск санкций); контакты/ИНН в `lib/site.ts` — заглушки;
- **утечка цены**: у отдельных предметов «по запросу» в БД заполнено поле `price` — оно читается через
  публичный REST (RLS не скрывает колонку), а facet и сортировка цены в `search_items` игнорируют
  `price_on_request`;
- on-demand ревалидация не работает: вебхуков в БД нет, а `app/api/revalidate/route.ts` ждёт
  `body.slug`, тогда как Supabase шлёт `{type, table, record, old_record}`;
- миграции в проде — с timestamp-версиями (применялись через MCP) → **никогда не `supabase db push` в прод**;
- аналитики в проде нет (env не заданы); в коде Метрика грузится до согласия на cookie;
- локальные `pnpm test:e2e` (`forms.spec`, `cro.spec`) пишут строки в боевые `inquiries`/`subscribers`;
- `deleteItem` удаляет жёстко; смена slug без редиректа; сохранение предмета не транзакционно;
  `object-cover` на миниатюрах админки (`ImageUploader.tsx:123`, `admin/items/page.tsx:101`).

Цель: довести до запуска на reliqua.ru с работающей воронкой заявок, честным контентом и
SEO под Яндекс, затем поднять витрину и админку до уровня лучших галерей.

## Как работаем (скиллы и агенты)

Каждая фаза — отдельный шипуемый инкремент:
`superpowers:writing-plans` (детальный план фазы) → `superpowers:subagent-driven-development`
(свежий субагент на задачу) → ревью (`reliqua-guardian` + ecc `code-reviewer`/`react-reviewer`/
`security-reviewer`/`database-reviewer` по профилю) → `superpowers:verification-before-completion`
→ коммит + запись в «Историю версий» CLAUDE.md → push в `claude/festive-gauss-isjsci` (Vercel preview).
В прод (`main`) — только по решению владельца в конце фазы. PR — только по запросу.

---

## Фаза 0 — синхронизация, скиллы, агенты (0.12.0)

1. Ветка (ничего не теряется: локальная = origin, дерево чистое; push будет fast-forward):
   `git fetch origin && git checkout -B claude/festive-gauss-isjsci origin/main`,
   `git merge --ff-only origin/claude/review-changes-plan-s9syvf`,
   `git merge origin/claude/add-skills-to-projects-koogjf` (конфликт только `.gitignore` — оставить оба блока).
2. `pnpm install`; читать `node_modules/next/dist/docs/` по темам фаз (`permanentRedirect`, `after()`,
   route handlers, `proxy.ts`, `images.loaderFile`).
3. Создать `docs/plans/`, `docs/specs/` (пути vendored-скиллов).
4. Проектные агенты в `.claude/agents/*.md` (frontmatter name/description/tools/model):
   - `reliqua-guardian` — ревью диффа против правил CLAUDE.md §2: нет `object-cover` на фото предметов,
     нет удаления опубликованного, нет выдуманных фактов, нет обещаний доставки/страховки,
     нет утечки цены POR-предметов, qty=1. Tools: Read, Grep, Glob, Bash(git diff*).
   - `supabase-migrator` — миграции RLS-first + pgTAP, `supabase db reset` локально, регенерация
     `types/database.ts`; в прод — только через MCP `apply_migration` после «да» владельца.
   - `seo-ru` — Яндекс/Google: canonical, Clean-param, IndexNow, sitemap, Product JSON-LD без цены, Вебмастер.
   - `lead-funnel-qa` — Playwright + axe только против локального стека: все формы лидов, цели Метрики, атрибуция.
5. CLAUDE.md §16 «Задача → скилл/агент»: фича → brainstorming → writing-plans → subagent-driven-development;
   баг → systematic-debugging; БД → supabase-migrator + supabase-postgres-best-practices + ecc database-reviewer;
   UI → react-best-practices + web-design-guidelines + ecc a11y-architect; SEO → seo-ru + searchfit-seo;
   перед мержем → reliqua-guardian + ecc security-reviewer + verification-before-completion;
   красный CI → gh-fix-ci. Правило: при дубле vendored vs глобальный плагин — берём проектный.
6. **Позиционирование «витрина», не «магазин»** (только слова, механика не меняется):
   - `grep -rn "магазин"` по `app/ components/ lib/` после синхронизации; пользовательские тексты, `metadata`
     (`app/layout.tsx`, страницы), `app/manifest.ts` — «галерея»/«витрина» вместо «магазин»/«интернет-магазин»;
     бренд-термин на сайте — «галерея» (уже используется), «витрина» — в документах проекта;
   - `lib/seo/jsonld.ts`: `"@type": "Store"` → `"ArtGallery"` (подтип LocalBusiness — поддерживает адрес,
     телефон, рейтинг); юнит-тест `tests/unit/jsonld.test.ts` обновить;
   - CLAUDE.md (заголовок и §1), AGENTS.md, README, `package.json` description — «антикварная витрина»;
   - юридические тексты (`oferta`, `politika-konfidencialnosti`) **не трогаем** — терминология по закону;
   - правило в CLAUDE.md §2: «RELIQUA — витрина/галерея; слово „магазин“ в интерфейсе не используем».

## Фаза 1 — безопасность и целостность данных (0.13.0)

1.1 **Тесты отрезаны от боевой БД** — локальный Supabase в GitHub Actions (бесплатно, проверяет реальные RLS/RPC):
- `supabase init` → `supabase/config.toml`, seed = `seed.sql`, `seed_catalog.sql`, новый `seed.test.sql`;
- `scripts/dump-fixtures.ts` один раз собирает `seed.test.sql` из прода (таксономии, 20 мастеров,
  журнал, без ПДн) + предметы во всех статусах + owner в `auth.users`/`profiles`;
- `.github/workflows/ci.yml`: `supabase/setup-cli@v1`, `supabase start`, env из `supabase status -o env`,
  все спеки кроме `visual.spec.ts`;
- `tests/e2e/global-setup.ts` (+ `globalSetup` в `playwright.config.ts`): abort, если хост `*.supabase.co`
  и не задан `E2E_ALLOW_REMOTE`;
- `next.config.ts`: remote pattern `127.0.0.1:54321`;
- `.env.production` убрать из git **только после** того, как URL/anon key заведены в Vercel env (иначе пустой каталог).

1.2 **Мягкое удаление** — `0017_items_archive.sql`: `archived_at`; триггер `before delete` запрещает удалять
опубликованное (`published_at is not null`); триггер проставляет `published_at`/`sold_at` при первом входе
в статус (убрать дубли из `saveItem`/`setItemStatus` в `app/(admin)/admin/actions.ts`).
`deleteItem` → `archiveItem` (sold — отказ); жёсткое удаление только для никогда не публиковавшихся черновиков
+ чистка `items/{id}/` в Storage. `components/admin/DeleteItemButton.tsx`: «В архив» / «Удалить черновик».

1.3 **Редиректы slug** — `0018_slug_redirects.sql`: `slug_redirects(old_path pk, new_path)`, триггеры
`after update of slug` на items/categories/eras/makers/journal_posts (со схлопыванием цепочек); архив предмета →
редирект на его категорию. `lib/queries/redirects.ts#getRedirect`; в страницах `item/category/era/maker/journal [slug]`
перед `notFound()` → `permanentRedirect()`.

1.4 **Транзакционное сохранение** — `0019_save_item_rpc.sql`: `save_item(p_id, p_item jsonb, p_materials uuid[],
p_techniques uuid[])`, security invoker, `search_path=public`, только `authenticated`; `saveItem` вызывает RPC,
23505 → существующий `slugError`. `setPrimaryImage` — один update `is_primary = (id = $1)`.

1.5 **Закрыть утечку цены** — `0020_price_on_request.sql`: check `not price_on_request or price is null`,
default `price_on_request = true`; `search_items` исключает POR из price-facet/сортировки; Zod-refine в
`lib/validation/item.ts`. Обнуление двух существующих цен — после подтверждения владельца.

1.6 Мелочи правил: `object-cover` → `object-contain` на `bg-surface` в `ImageUploader.tsx`, `admin/items/page.tsx`;
`BuyButton` не предлагает «Приобрести» для `reserved`; метка `sourcing` в `admin/inquiries/page.tsx`.

Тесты: pgTAP (`supabase/tests/`: запрет удаления, редиректы, откат `save_item`, POR-check); Vitest (refine);
e2e с админ-фикстурой: архив → 301, смена slug → 301.

## Фаза 2 — запуск на reliqua.ru (0.14.0)

- **Домен**: после делегирования DNS владельцем — `reliqua.ru` + `www` (308 → apex) в Vercel-проект `antik`;
  `NEXT_PUBLIC_SITE_URL=https://reliqua.ru` (читается в `lib/env.ts`); в `proxy.ts` прод-хост `*.vercel.app` → 308
  на домен; тест абсолютного canonical на домене; `lib/site.ts` email на домене сайта.
- **Ревалидация**: `app/api/revalidate/route.ts` принимает payload Supabase (`record`/`old_record`, секрет в
  заголовке); вебхуки на `items`, `journal_posts` (по «да» владельца).
- **IndexNow**: `lib/indexnow.ts` → `yandex.com/indexnow` через `after()` из админ-экшенов и revalidate,
  только prod + `INDEXNOW_KEY`; ключ — `app/indexnow-key.txt/route.ts`.
- **robots**: `app/robots.ts` → `app/robots.txt/route.ts` с `Clean-param` (utm_*, yclid, gclid; sort для /catalog),
  disallow `/search`, `/favorites`.
- **Честный контент**: `0021_testimonials_verified.sql` (`is_verified`, `source`); демо-отзывы снять с публикации;
  `aggregateRating` в `lib/seo/jsonld.ts` только при ≥5 верифицированных (`MIN_REVIEWS_FOR_RATING`).
  6 предметов от 29 июня — уточнить у владельца, реальные ли (если нет → draft/archived, не удалять).
- **Заглушки**: поля контактов в `lib/site.ts` → `string | null`, рендер только заполненных
  (`ContactChannels`, `SiteFooter`, JSON-LD); `scripts/check-launch.mjs` + `pnpm check:launch` — падает на
  `000000`, «Фамилия Имя Отчество», чужом домене email, отсутствующих env, неверифицированных отзывах;
  блокирует сборку только при `LAUNCH_STRICT=1`.
- **Аналитика по согласию**: `CookieBanner` — «Принять» / «Только необходимые» (старое `"1"` = всё);
  `lib/consent.ts` + клиентский `components/analytics/Analytics.tsx` монтирует `YandexMetrica`/`GoogleAnalytics`
  только после согласия; Вебвизор — только с согласием, `ym-hide-content` на полях контактов.
- **Цели Метрики**: `lib/analytics.ts#reachGoal` при `state.ok` в `CartView`, `MakeOffer`, `RequestMedia`,
  `SellForm`, `SourcingForm`, `Newsletter`; цели `lead_cart|lead_offer|lead_media|lead_sell|lead_sourcing|
  lead_waitlist|subscribe|messenger_click|phone_click`.
- **Атрибуция first-touch**: `0022_attribution.sql` (`attribution jsonb` в `inquiries`/`subscribers` с лимитом
  размера в insert-policy; тип заявки `waitlist` — отдельной транзакцией от его использования);
  `components/analytics/AttributionCapture.tsx` (cookie: utm, yclid, gclid, referrer, landing);
  `lib/attribution.ts` (Zod) — во все insert'ы `app/(storefront)/leads.ts`, `cart/actions.ts`; показ в админке
  и в Telegram (`lib/notify.ts`).
- **CTA и цена «по запросу»** (механика 0.10.0 сохраняется — главная кнопка «Приобрести» → корзина → заявка):
  `components/item/BuyButton.tsx` для `reserved` — вместо «Приобрести» «Сообщить, если освободится» (тип заявки
  `waitlist`); `SortSelect` скрывает сортировку по цене без price-facet; `item/[slug]/opengraph-image.tsx` — вместо
  цены «Единственный экземпляр», мастер, датировка.
- **Редактор отзывов** (нужен, чтобы заменить демо-отзывы реальными): `app/(admin)/admin/testimonials/page.tsx`,
  инлайн-редактор по образцу `components/admin/TaxonomyEditor.tsx`; поля `source`, `is_verified`.

## Фаза 3 — витрина уровня топ-галерей (0.15.0) ✅

- `components/item/Lightbox.tsx` на `<dialog>`: `object-contain` на `bg-surface`, зум, клавиши/свайп, полное разрешение;
  в `Gallery` — scroll-snap свайп на мобильном.
- Карточка предмета: «Вес» (`formatWeight` в `lib/format/index.ts`), секция «Состояние» (`condition_note_ru`) со ссылкой
  на `RequestMedia`.
- `components/item/StickyItemCta.tsx` (IntersectionObserver, safe-area, не перекрывает cookie-баннер, скрыт для sold).
- Мессенджеры: `site.channels` (рендер только заполненных; набор — Telegram/WhatsApp/MAX — выбирает владелец),
  предзаполненный текст с названием и URL предмета.
- `components/item/ShareButtons.tsx`: `navigator.share`, Telegram, VK, копировать ссылку (`utm_source=share`) — предмет и журнал.
- Журнал: `journal/[slug]` рендерит через `RichText`; расширить `components/content/RichText.tsx` (списки, жирный, ссылки,
  цитаты) без `dangerouslySetInnerHTML`.
- Главная: плитки категорий → `/category/${slug}`.
- Перф: убрать двойную трансформацию картинок (Supabase render + next/image) через `images.loaderFile`;
  Lighthouse через chrome-devtools MCP на preview; новые диалог и sticky CTA — в `a11y.spec.ts`.
- Дизайн-ревью витрины: скриншоты главной/каталога/карточки/журнала (десктоп + мобильный) → `design:design-critique`
  + ecc `a11y-architect`; правки по итогам в рамках существующей дизайн-системы (`app/globals.css`).

## Фаза 4 — админка владельца (0.16.0) ✅

- **Журнал**: `app/(admin)/admin/journal/{page,new/page,[id]/edit/page,actions}`, `components/admin/JournalForm.tsx`,
  `lib/validation/journal.ts`; markdown с превью через `RichText`, обложка в Storage `journal/{id}/`,
  черновик/публикация через `published_at`, ревалидация + IndexNow. `ensureAdmin` вынести в `lib/supabase/auth.ts`.
- **Подписчики и заявки**: список + `export/route.ts` (CSV с BOM, `;`), удаление подписчика (отзыв согласия по 152-ФЗ).
- **Мастера**: расширить `TaxonomyEditor`/`updateTaxonomyTerm`/`getTaxonomyFull` полями `name_en, country, founded,
  tagline_ru, bio_ru, is_featured`; ревалидация `/maker/[slug]`, `/brands`.
- **Пагинация**: `.range()` + `count:'exact'` в `listAdminItems`, `listInquiries`, подписчиках; фильтры заявок по
  статусу/типу; вынести каталожную пагинацию в `components/ui/Pagination.tsx`.
- **Фото**: в `ImageUploader` ресайз на клиенте ≤2560px (canvas, WebP 0.85, без кропа), лимит 25 МБ, blur-плейсхолдер;
  `0024_media.sql` (`item_images.blur_data_url`, лимиты bucket); `scripts/backfill-blur.mjs` для 342 фото (без сборки TypeScript, как `scripts/check-launch.mjs`).
- **Подписчики**: добавлена `0026_subscribers_delete.sql` — в 0006 у подписчиков нет политики удаления.
- **Заявка → резерв**: `0025_reservations.sql`, RPC `reserve_from_inquiry` (предметы → reserved, заявка → in_progress)
  + действия «Продано» и «Снять резерв» в карточке заявки; снапшот корзины хранит `item_id`.

---

## Подтверждения у владельца (спрошу в момент выполнения, не заранее)

Каждое изменение прод-БД и Vercel: применение миграций 0017+ через MCP; вебхуки; снятие демо-отзывов;
судьба 6 предметов от 29 июня; обнуление двух цен; удаление 3 тестовых заявок и тестового подписчика;
привязка домена; удаление `.env.production` из git.

## Действия владельца (не код)

- Делегировать DNS reliqua.ru у регистратора (записи дам после привязки к Vercel).
- Vercel env: Supabase URL/anon key, `NEXT_PUBLIC_SITE_URL`, `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`,
  `REVALIDATE_SECRET`, `NEXT_PUBLIC_YANDEX_METRICA_ID`, коды верификации, `INDEXNOW_KEY`
  (список env через API недоступен — 403, проверим `vercel env ls` или вы).
- Реальные контакты и реквизиты; юрист — абзац политики про cookie/аналитику/атрибуцию.
- Реальные отзывы с источником (Яндекс Карты, Авито и т.п.).
- Цели в Метрике, ресурсы в Яндекс Вебмастере и GSC.

## Проверка (каждая фаза)

- `pnpm lint && pnpm test && pnpm build`;
- `supabase start && supabase test db` (pgTAP);
- `pnpm test:e2e` против локального стека (guard запрещает боевую БД); визуальные снимки обновлять осознанно;
- ручной прогон в Chromium (Playwright, скриншоты ключевых экранов: главная, каталог, карточка, корзина, админка);
- `reliqua-guardian` + профильные ecc-ревьюеры по диффу; Vercel preview-деплой зелёный;
- после выкатки в прод: `get_runtime_errors`/логи Vercel, Supabase advisors (`get_advisors`).

## Риски

- Дрейф истории миграций repo↔prod — применяем точечно через MCP, фиксируем в CLAUDE.md.
- `ALTER TYPE … ADD VALUE` нельзя использовать в той же транзакции — разносим миграции.
- Удаление `.env.production` до заведения env в Vercel обнулит каталог — строгий порядок.
- Локальный Supabase добавит ~2 мин в CI.
- First-touch cookie требует строки в политике конфиденциальности (152-ФЗ).
