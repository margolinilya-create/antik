# RELIQUA — антикварная витрина (рынок РФ)

Справочник по архитектуре, правилам галереи и истории выпусков. Для начала
сессии читай [AGENTS.md](AGENTS.md) и [краткую сводку](docs/WORKSTATE.md).
История версий содержит решения прежних площадок. Для операций на рабочем
сайте используй [инструкцию REG.RU](docs/plans/2026-12-16-reg-ru.md).
Порядок обновления справочника — в [регламенте](#регламент-работы-с-этим-файлом).

Текущая версия: **0.49.2** (2026-12-30).

Текущее состояние и следующий шаг — [docs/WORKSTATE.md](docs/WORKSTATE.md).
Настройка Codex — [docs/CODEX.md](docs/CODEX.md); состав восстановления данных —
[docs/RECOVERY.md](docs/RECOVERY.md). Эти документы дополняют справочник, не заменяя его историю.

---

## 1. Что это

Курируемая витрина антиквариата: подбор и продажа уникальных предметов в
наличии. Бренд — RELIQUA, рынок — РФ, язык интерфейса и контента — русский.
Цель — лучшая антикварная витрина России.

Бизнес-модель: не классический e-commerce, а галерея. Посетитель оставляет
заявку, дальше сделка ведётся вручную (телефон, Telegram, почта). Онлайн-оплаты
нет и не планируется. Цена бывает открытой или по запросу. Скрытую цену не раскрывать.

## 2. Правила, которые нельзя нарушать

### 2.1. Это не тот Next.js, который вы знаете

Next.js 16 содержит ломающие изменения — API, конвенции и структура файлов
могут отличаться от того, что вы помните. **Перед написанием кода читайте
нужный гайд в `node_modules/next/dist/docs/`.** Обращайте внимание на пометки
об устаревании.

### 2.2. Каждый предмет уникален

`qty = 1` всегда. **Нет** таблиц склада, SKU, остатков и вариантов.
Доступность — это поле `items.status`: `draft | in_stock | reserved | sold |
archived`. Проданные предметы **не удаляем** — они ценны для SEO и как
портфолио галереи. На уровне БД опубликованный предмет удалить нельзя (триггер,
SQLSTATE P0001) — только перевести в статус «Архив».

### 2.3. Фотографии предметов никогда не обрезаем

`object-cover` для фото предметов **запрещён** — предмет всегда виден целиком:
`object-contain` на спокойном фоне. По выбору владельца (2026-12-13, вариант 2 «Белая галерея») все товарные блоки витрины используют белый фон: `ItemCard`, разделы коллекции и предмет в фокусе на главной, галерея предмета и миниатюры, корзина, полноэкранный просмотр и OG-превью предмета. У фото нет декоративных рамок и дополнительного внутреннего паспарту. Белый фон заполняет соответствующую страницу или блок; соседние блоки коллекции на главной образуют непрерывное белое поле. Активная миниатюра отмечена подчёркиванием, клавиатурный фокус сохранён. Редакционные обложки журнала и справочные изображения клейм сохраняют свою подачу; правило полного показа действует и для них. Размытое превью (`placeholder="blur"`) тоже не режет: у `next/image` ему нужен `style={{ objectFit: "contain" }}`.

Единственное исключение — атмосферный фуллскрин-герой (`hero-gallery.jpg`): это
не фото предмета.

В `ItemCard` параметр `grid` выбирает размеры фото для обычной сетки, новых
поступлений или каталога с фильтрами. При изменении колонок сверять `sizes`
с фактической шириной ячейки. Tailwind ищет классы в `app`, `components` и `lib`.

**Уточнение 0.24.0 — навигационные разделы.** После UX/UI-аудита владелец выбрал «Тонкую сетку» (2026-12-13) для блока «Разделы коллекции». Общая линия 1 px объединяет фото и подпись; ячейки равной ширины, 3 колонки на десктопе и 2 на телефоне. Нечётный последний раздел не растягивается: на телефоне рядом ссылка «Весь каталог». Навигационные ячейки имеют внутренние поля; эта сетка не переносится на `ItemCard` и фото предметов по-прежнему видны целиком.

**Витрина 0.35.0 от 16 декабря 2026 года.** Главная и карточка следуют варианту Б, каталог — А, навигация — В. На белом фоне основной акцент и обводка фокуса бордовые (#602438). В админке в том же цвете оформлены действия и выбранные пункты. Зелёный цвет означает наличие и успешное действие, охра обозначает резерв.

- Главный предмет, его первый ракурс и подписи выбирает сотрудник в `/admin/showcase`. Начальная настройка — «Marguerites» Lalique, вид сверху. Фото закрепляем по ID. Изменение порядка фотографий не меняет этот ракурс на главной и в карточке. После удаления выбранного снимка показываем обложку каталога. Корзина, каталог и OG всегда берут основное фото. Смена предмета сбрасывает подписи. Если короткой подписи нет, телефон показывает полную.
- В фокус попадает только доступный предмет с фотографиями. В противном случае остаётся атмосферная обложка. В новых поступлениях нет дубля предмета в фокусе.
- В шапке на компьютере есть ссылка «Разделы». На телефоне та же страница доступна из блока «Коллекция» на главной. В мобильном меню сохранены пять пунктов. Полоса преимуществ расположена перед подвалом.
- Видимость и порядок разделов берём из справочника категорий. На главной и на странице разделов показываем названия без счётчиков. В ссылках «Все разделы» и «Весь каталог» числа не выводим. Миграция 0041 меняет исходный порядок первых шести разделов, если он ещё стандартный. Первыми идут живопись, фарфор, стекло, скульптура и серебро. Обложку можно выбрать вручную. Автоматически используем последнее поступление в наличии с фото в этом же разделе. При отсутствии подходящей фотографии показываем знак галереи. Плитки ведут на страницы категорий.
- В каталоге две колонки на телефоне и три от 640 px. Боковая панель фильтров появляется от 1024 px. При ширине страницы от 1280 px размер фото в строке из трёх предметов составляет около 315 px.

### 2.4. Никаких выдуманных фактов о галерее

Год основания, стаж, число сделок, регалии — только то, что подтверждено
владельцем. Однажды выдуманный «1999 год» уже пришлось вычищать (см. версию
0.8.0). Телефон и почта галереи указаны владельцем 23 декабря 2026 года в
`lib/site.ts`. Неуказанные каналы, часы и адрес остаются `null`. В шапке
на компьютере показываем только иконки телефона и письма. В мобильной панели
контакты с копированием идут отдельно после пяти пунктов навигации.
Публичные регистрационные данные ИП в том же файле взяты из
карточки, указанной владельцем. Регион регистрации не даёт оснований указывать
адрес галереи или приём посетителей. Подвал выводит реквизиты после проверки
`isLegalStub` в `scripts/launch-markers.mjs`. У ИП номер подписан «ОГРНИП».
Для `pnpm check:launch` нужен также действующий email и верный `NEXT_PUBLIC_SITE_URL`.

### 2.5. Условия заявок и услуг

Владелец подтвердил 15.12.2026, что заявка нужна для обсуждения. Цена, резерв,
оплата и доставка согласуются отдельно. Не обещать страхование, конкретную
географию, сроки доставки и автоматическое бронирование. Галерея гарантирует
подлинность. Оценка бесплатная, подбор бесплатный при покупке через галерею,
экспертное заключение предоставляют по согласованию. В FAQ видимые ответы и
JSON-LD формируются из общего массива. Оферта и политика пока имеют статус
проектов. Перед утверждением проверить контакты, порядок работы с данными
и тексты с юристом. При изменении интеграций и аналитики обновлять политику (§9).

### 2.6. RELIQUA — витрина и галерея, не магазин

В интерфейсе, мета-тегах и разметке слово «магазин» / «интернет-магазин» не
используем: на сайте — «галерея», в документах проекта — «витрина». Тип
организации в JSON-LD — `ArtGallery`. Механика «Приобрести» → корзина → заявка
при этом остаётся (решение владельца, 2026-12-06). Юридические тексты
(оферта, политика) — исключение: там терминология по закону.

### 2.7. Отзывы — только с источником

Отзыв без источника (`testimonials.source`) на витрине не показываем; под
отзывом выводится «Источник: …» (со ссылкой, если есть `source_url`, только https).
`aggregateRating` в JSON-LD строится лишь по опубликованным и проверенным
(`is_verified`) отзывам и только когда их не меньше пяти
(`MIN_REVIEWS_FOR_RATING`). Выдуманные отзывы и рейтинг запрещены так же, как
выдуманные факты (§2.4): в боевой БД все старые демо-отзывы сняты с публикации.
Правило держат три слоя: CHECK в БД (0021: опубликованный или проверенный отзыв — только с
непустым источником), Zod-схема отзыва в админке и фильтр в `listTestimonials`.

## 3. Стек

| Слой | Технология | Версия |
|---|---|---|
| Фреймворк | Next.js (App Router, Server Components) | 16.4.6 |
| UI | React / React DOM | 19.2.4 |
| Язык | TypeScript | 5.x |
| Стили | Tailwind CSS | 4.x (через `@tailwindcss/postcss`) |
| БД / Auth / Storage | Supabase (`@supabase/ssr`, `supabase-js`) | 0.12 / 2.108 |
| Состояние клиента | Zustand | 5.x |
| Валидация | Zod | 4.x |
| Иконки | lucide-react | 1.22 |
| Шрифты | `next/font/local`: Manrope и Reliqua Display (Playfair Display, OFL, переименован) — `app/fonts/` | — |
| Картинки | `next/image` + `images.loaderFile` (`lib/images/loader.ts`): фото — с домена сайта `/media/w<ширина>/<путь>` (route handler берёт Supabase render), `/_next/image` только для `public/` | — |
| Rate limit | Nginx и локальный счётчик Next.js | на REG.RU |
| Юнит-тесты | Vitest + jsdom | 4.x |
| E2E / визуальные | Playwright + axe-core | 1.61 |
| Хостинг | REG.RU, Nginx и Next.js, собственный Supabase | [Выпуск и проверка](docs/plans/2026-12-16-reg-ru.md) |
| Пакетный менеджер | pnpm | — |

## 4. Структура

```
app/
  (storefront)/          публичная витрина (SSG/ISR)
    page.tsx             главная
    collection.css       адаптивные стили галереи и разделов
    sections/            навигация по коллекции
    catalog/             каталог с фасетами
    item/[slug]/         карточка предмета (+ opengraph-image)
    category/[slug]/     SEO-лендинг категории
    era/[slug]/          SEO-лендинг эпохи
    maker/[slug]/        страница мастера/мануфактуры
    brands/              список брендов
    collectors/          вход для коллекционера, signatures/ — подписи художников (§7)
    search/              поиск по предметам и базе знаний, включая журнал
    cart/                корзина и оформление заявки
    favorites/           избранное (выбор в localStorage, актуальные сведения через публичный RLS-запрос)
    journal/             журнал (+ [slug], opengraph-image)
    marki/               справочник марок фарфора: хаб-определитель, strana/[country], [maker] (фабрика),
                         [maker]/[mark] (марка), priznaki/ (датирующие надписи) — §8
    slovar/              словарь терминов фарфора: список с поиском и [term] (DefinedTerm) — §8
    about/ faq/ guarantees/ concierge/ sell/   контентные страницы
    oferta/ politika-konfidencialnosti/        юридические страницы
    leads.ts             server actions лидов (цена, фото, подбор, продажа, подписка,
                         лист ожидания `waitlistRequest`)
  (admin)/admin/         админка (защищена proxy.ts)
    showcase/            главный предмет, первый ракурс, подписи и обложки разделов
    items/ taxonomy/ inquiries/ interests/ testimonials/ journal/ subscribers/
                         CRUD предметов, справочники, заявки, интересанты, отзывы, статьи журнала, подписчики
    marks/ factories/ clues/ sources/ glossary/
                         справочник марок (§10): марки, справочные поля фабрик, датирующие надписи,
                         источники; items/marks-actions.ts — марки предмета и флажок «фото клейма»
    inquiries/actions.ts резерв из заявки; inquiries/export/route.ts и
                         subscribers/export/route.ts — CSV (только `owner`)
    actions.ts           все server actions админки
                         (loading.tsx в админке нет и не будет — §10; индикатор перехода — в AdminNav)
    error.tsx            экран «Не удалось загрузить данные» при сбое чтения из БД (меню остаётся) — §10
    not-found.tsx [...missing]/  404 админки внутри её layout (меню остаётся) — §10
    layout.tsx           гейт роли (`getAdminGate`): без роли — «нет доступа», сбой — «Не удалось загрузить»
  (auth)/login/          вход сотрудников, показ пароля, возврат через safeNextPath
  (auth)/layout.tsx      страж счётчиков (AnalyticsGuard) для /login
  api/revalidate/        on-demand ISR по Supabase DB-webhook (секрет в x-revalidate-secret)
  robots.txt/route.ts    robots.txt (текст собирает lib/seo/robots.ts)
  media/[...path]/route.ts  фото с домена сайта: /media/w<ширина>/<путь в bucket> (логика — lib/images/media-proxy.ts)
  indexnow-key.txt/route.ts  файл ключа IndexNow
  sitemap.ts manifest.ts opengraph-image.tsx
  favicon.ico icon.svg icon.png apple-icon.png   иконки по конвенции Next (16/32/48, SVG, 512, 180 без
                         прозрачности; `scripts/generate-icons.mjs`; PNG 192 для манифеста — public/icon-192.png)
  error.tsx not-found.tsx globals.css layout.tsx   (корневого loading.tsx нет — §8)
  fonts/                 локальные шрифты (WOFF2) для `next/font/local`

components/
  catalog/   ItemCard, CollectionSections, CatalogSearch, FacetSidebar, SortSelect
  item/      Gallery, BuyButton, MakeOffer, RequestMedia, WaitlistForm,
             FavoriteButton, RelatedItems, RecentlyViewed, Lightbox, StickyItemCta,
             ConditionReport, RequestMediaLink, MessengerButtons, ShareButtons,
             useFormToggle,
             item-specs.tsx (`itemSpecs`: строки характеристик, «Датировка» → /era/<slug>),
             anchors.ts, styles.ts
  search/    SearchOverlay (лупа в шапке)
  layout/    SiteHeader, SiteFooter, FooterNewsletter, TrustBar, CartLink, FavoritesLink
  marketing/ GuaranteesStrip, TrustBadges, Testimonials, Newsletter,
             MakerSpotlight, SellForm, SourcingForm, ContactChannels,
             CookieBanner, CookieSettingsButton, ConsentCheckbox, Honeypot (ловушка для ботов)
  journal/   JournalCard, JournalRow, JournalCover
  knowledge/ KnowledgeNav, SignatureSearch
  reference/ MarkCard, MarkTimeline, TimelineChart, MarkFacts, MarkGallery (увеличение и атрибуция),
             ConfidenceBadge, SourcesList, MarkFinder (GET-форма определителя)
  admin/     ShowcaseEditor, AdminWordmark (общий знак входа и админки), AnalyticsGuard (счётчики витрины не пишут админку и вход),
             ItemForm, InterestDesk, ImageUploader, TaxonomyEditor, AddTermForm,
             TestimonialEditor, AddTestimonialForm,
             InquiryStatusSelect, InquiryNote,
             JournalForm, JournalCoverUploader, InquiryFilters, InquiryReservation, InquiryCard,
             DeleteSubscriberButton, LoadErrorBox, GateRetry, ItemMarks (марки предмета), ...
  admin/reference/  справочник марок: form-kit (`useAdminForm`, поля, `ActionButton`), MarkForm,
             MarkPanels (публикация, фото с атрибуцией, надписи, заметки), SourceLinks (источник +
             место + что подтверждает), SourceEditor, ClueForm, FactoryPanels (поля, история, связи),
             GlossaryForm (термин словаря и его публикация)
  seo/       JsonLd, Breadcrumbs
  analytics/ Analytics (шлюз согласия), YandexMetrica, GoogleAnalytics,
             AttributionCapture, TrackedLink
  ui/        PageSpinner (индикатор загрузки каталога и поиска; role="status"),
             Pagination (каталог и админка)
  content/   RichText
  forms/     lead-form.tsx (`useLeadForm`, `FormError`: общая механика семи форм заявок и подписки — §9),
             FormSuccess (успех: role="status" и фокус)

lib/
  supabase/  server.ts (RLS), client.ts (браузер),
             static.ts (сборка, таймаут запроса 8 с), storage.ts (URL картинок),
             auth.ts (`ensureAdmin` / `ensureOwner` для actions и route handlers)
  queries/   items.ts, content.ts, taxonomy.ts, makers.ts, knowledge.ts, signatures.ts, admin.ts, interests.ts, admin-journal.ts,
             admin-subscribers.ts, admin-reference.ts (справочник марок в админке); result.ts — «сбой или строки нет» (`must`, `mustMaybe`, `mustPage`,
             `QueryError`, `bestEffort` для необязательных блоков layout) и пейджер `fetchAllRows` (sitemap, выгрузки CSV; читает до пустой страницы,
             ровно `max` строк — полный список, `max + 1` — отказ `ROW_LIMIT`) — §8
  validation/ item.ts, interests.ts, inquiry.ts (корзина), lead.ts (формы заявок и подписки: лимиты, телефон, сумма,
             источник подписки — §9), journal.ts, taxonomy.ts (поля мастера), text.ts (Zod-схемы,
             `fieldErrorsOf`), slug.ts (правило адреса: `SLUG_PATTERN`, `SLUG_MAX`, транслит и нормализация — §10),
             reference.ts (марка, источник, ссылка на источник, надпись, фабрика, связь фабрик, фото марки)
  cart/store.ts, favorites/store.ts   (Zustand + localStorage); favorites/refresh.ts — обновление опубликованных предметов; cart/estimate.ts — сумма корзины (§9)
  client-storage.ts  localStorage без падений (запрет, квота, испорченные записи): корзина, избранное,
                   «Вы недавно смотрели»
  lead-form.ts     состояние форм заявок (`LeadState`, `leadFailure`, `LEAD_LIMITS`; без zod — тянет клиент)
  item-status.ts   `LIVE_STATUSES` (в наличии, в резерве, продано), `isLiveStatus` — один список на весь код
  admin/     revalidate, labels, ids, search, access, journal, reservation, public-page, inquiry-csv,
             subscriber-csv, errors (человекочитаемые ошибки сохранения: предмет 23505/23514/42501,
             статья, резерв RQ001–RQ004), storage (`removeStorageFiles`: удаление файлов с проверкой
             ответа и логом без путей — §9), reference (пути ревалидации и IndexNow справочника: `markPaths`,
             `cluePaths`, `factoryPaths`, `makerTermPaths`, причины закрытия от индекса), reference-server (сессия
             админа, `applyPaths` — шаблоны с `"page"`, ошибки действий справочника), form-key (`formKey`:
             ключ перемонтирования формы справочника — из её полей, §10)
  pagination.ts  csv.ts   общая пагинация списков; CSV для Excel (BOM, `;`, CRLF)
  safe-next-path.ts  `safeNextPath`: адрес возврата после входа — только этот сайт
  admin/request-path.ts  заголовок `x-admin-path` (путь страницы админки от proxy.ts для `next`);
  supabase/auth-errors.ts  `isSignedOut`: 4xx Auth — «не вошёл», остальное — сбой (и для proxy.ts)
  revalidate/webhook.ts  схема DB-webhook, пути для ревалидации, сравнение секрета
  indexnow.ts      пинг IndexNow (Яндекс) после изменений витрины
  consent.ts       выбор согласия «Принять все» / «Только необходимые», «Настройки cookie»
  reload.ts        перезагрузка документа (отзыв согласия, страж админки; подменяется в тестах)
  analytics-cookies.ts  удаление кук и ключей хранилища Метрики и GA при «Только необходимых»
  analytics.ts     цели Метрики (`reachGoal`, `useGoalOnSuccess`)
  attribution.ts attribution-server.ts  first-touch атрибуция заявок (attribution.ts —
                   без zod, его тянет клиент)
  honeypot.ts lead-guard.ts log-code.ts  ловушка для ботов (имя поля `extra_info`; без зависимостей,
                   его тянет клиент), её серверная проверка `honeypotTripped` и `errorCode` для журнала (§9)
  attribution-schema.ts  server-only: Zod-схемы куки атрибуции и сохранённой атрибуции
  security-headers.ts  заголовки безопасности для next.config.ts (§8)
  seo/robots.ts    текст robots.txt (Clean-param), noindex для *.vercel.app
  seo/reference.ts  справочник марок: `isMarkIndexable` (published, описание ≥ 300, ≥ 1 источник),
                  `markTitle`, `markDescription`, `factoryTitle`, `countryTitle`, `clueTitle`
  reference/       справочник марок: types, vocab (типы, цвета, мотивы), countries (код ISO ↔ slug),
                  years (`formatYears`, таймлайн), filters (определитель → RPC), map (строки → типы,
                  источники, фото, соседние марки); запросы — lib/queries/marks.ts;
                  glossary (словарь: типы, `isTermIndexable`, `termTitle`, `termDescription`, `groupByLetter`;
                  запросы — lib/queries/glossary.ts);
                  commons (server-only: импорт фото марки с Wikimedia Commons по ссылке — имя файла, лицензия,
                  автор, скачивание только с upload.wikimedia.org)
  seo/meta.ts      `pageMeta()`: title, description, canonical и Open Graph страницы (og:url = canonical),
                   `SITE_TITLE` / `SITE_DESCRIPTION`, `DEFAULT_OG_IMAGE` (§8)
  validation/testimonial.ts  Zod-схема отзыва
  redirects.ts     карта старых адресов → новые для 308 в proxy.ts (кеш 5 мин)
  seo/jsonld.ts   Product (без Offer), BreadcrumbList, Organization, FAQ
  seo/item-meta.ts  `<title>` и мета-описание карточки предмета (`itemMetaTitle`, `itemMetaDescription`,
                  `truncateMeta`);  seo/title.ts  `stripBrand` — бренд в конце `seo_title` (§8)
  seo/landing.ts  лендинги раздела, эпохи, мастера: `landingRobots` (noindex без предметов,
                  `MIN_LANDING_ITEMS`) и `landingMetadata` (title через шаблон, canonical) — §8
  seo/catalog-meta.ts  `catalogMetadata(sp, total)`: canonical и robots `/catalog` по адресу (§8)
  format/index.ts цена, размеры, подписи состояний и статусов
  site.ts env.ts notify.ts ratelimit.ts logger.ts
  journal-art.ts journal-covers.ts
  images/    loader, storage-url, order (загрузчик картинок, адреса Storage и `IMAGE_BUCKET`, порядок фото),
             media (адреса /media: ширины, проверка пути), media-proxy (server-only: /media → Storage),
             blur, prepare, browser-codec, upload (сжатие в браузере, размытое превью, загрузка;
             `registerUpload` удаляет загруженный файл, если действие его не приняло)
  content/rich-text.ts  разбор текста для RichText (синтаксис для владельца — §8);  messengers.ts  ссылки мессенджеров
  share.ts   ссылки «Поделиться»;  gallery.ts  логика ленты и лайтбокса
  hooks/useBuyNow.ts, useMounted.ts  общий «Приобрести» для кнопки и липкой панели;  seo/og.ts  OG предмета

supabase/
  config.jsonc       локальный стек (Supabase CLI 3.5; bucket item-images создаётся сам)
  migrations/        0001…0031 (см. раздел 6)
  seed.sql           таксономии и примеры предметов (для БД «с нуля»)
  seed.test.sql      публичный снимок витрины для локальной БД (`pnpm fixtures:dump`)
  seed.fixtures.sql  только локально: владелец, вошедший без роли (viewer), e2e-фикстура редиректа
  tests/database/    pgTAP: RLS, жизненный цикл, редиректы, save_item, цена «по запросу», отзывы, атрибуция, лист ожидания, фото, подписчики, резерв, видимость Storage, защита удаления справочников,
                     роли (`profiles`), белый список редиректов, slug, правила анонимных заявок, пути Storage,
                     справочник марок (видимость, CHECK, `search_marks`)

scripts/       dump-fixtures.mjs — выгрузка публичных данных в seed.test.sql;
               check-launch.mjs — проверка готовности к запуску (`pnpm check:launch`);
               launch-markers.mjs — маркеры заглушек и `isLegalStub` (общие для check-launch, подвала и тестов);
               generate-icons.mjs — иконки сайта из app/icon.svg (§12);
               backfill-blur.mjs + blur-lib.mjs — размытые превью для старых фото (§12);
               cleanup-orphan-images.mjs + orphan-images-lib.mjs — удаление файлов-сирот из Storage (§12);
               build-reference-content.mjs + reference-content-lib.mjs — конвейер контента справочника и
               словаря: проверка supabase/content/**/*.json и сборка идемпотентного SQL (§12)

supabase/content/  факты справочника (marks/<страна>/<фабрика>.json, clues.json) и словаря (glossary.json)
               с источниками и цитатами-основаниями; формат — README.md там же; build/ — собранный SQL

.claude/       skills/ (vendored-скиллы), agents/ (проектные агенты), hooks/, settings.json
docs/plans/    планы работ (общий — 2026-12-06-vitrina-roadmap.md); docs/specs/ — спеки

vercel.json    отключает сборки старого проекта из Git
scripts/ops/    выпуск на REG.RU, контроль состояния, копии и проверка восстановления
proxy.ts       сессия Supabase + гейт /admin + 308 со старых slug + 308 для путей с обратным
               слэшем (`lib/backslash-path.ts`) (Next 16 proxy)
next.config.ts редиректы (/checkout → /cart, /prodano → /catalog), заголовки безопасности и noindex
tests/         unit (Vitest) и e2e (Playwright, включая визуальные снимки);
               tests/e2e/env-guard.ts не пускает e2e в удалённую БД
```

## 5. Модель данных

Таблицы (`supabase/migrations/0001_init.sql`, далее по номерам):

| Таблица | Назначение |
|---|---|
| `items` | предметы; статус, цена, размеры, провенанс, SEO-поля |
| `categories` `eras` `materials` `techniques` `makers` | справочники |
| `item_materials` `item_techniques` | связи многие-ко-многим |
| `slug_redirects` | старые адреса → новые (308), RLS: чтение публично, запись админом; CHECK (0029): адрес — `/item\|category\|era\|maker\|journal/<slug>`, цель — такая же страница или ровно `/catalog`, `/journal` |
| `storefront_slots` | Главный предмет (`home`) или обложка категории. Ссылки на предмет и фото, две подписи, версия. Публичный RPC `storefront_covers()` возвращает доступные обложки с учётом RLS. |
| `item_images` | фото предмета: `storage_path`, `alt_ru`, размеры, `blur_data_url` — размытое превью ≤ 4 КБ (data URL), CHECK в БД |
| `item_reservations` | резерв предмета по заявке: не больше одного активного на предмет; закрывается продажей или снятием через заявку |
| `item_interests` | Контакт, предмет, необязательная исходная заявка, состояние, дата следующего контакта и заметка. Уникальна пара `item_id` и `contact_key`. |
| `inquiries` | `inquiry_no` — постоянный номер для сотрудников с 0040. Заявки покупателей (все типы лидов, включая `waitlist`); `attribution` jsonb — источник первого визита |
| `profiles` | роли пользователей: `owner`, `manager` (оба — админы, `is_admin()`), `viewer` (CHECK, 0029). Читают все профили оба админа, пишет только `owner`; свою роль не меняет и свой профиль не удаляет никто (`PR002`), последнего владельца не понизить и не удалить — даже из SQL и каскадом из `auth.users` (`PR001`; триггер `internal.profiles_role_guard`) |
| `subscribers` | подписка на новинки; `attribution` jsonb; владелец удаляет подписчика по отзыву согласия (0026) |
| `testimonials` | отзывы: `source`, `source_url` (только https), `is_verified`, рейтинг 1–5 (констрейнт); проверенные питают рейтинг в JSON-LD (§2.7) |
| `journal_posts` | статьи журнала |
| `marks` | марки фабрик (справочник `/marki`): надпись, перевод, транслит, тип, цвета, мотивы, годы, `confidence`, тексты разделов, `status` (`draft \| review \| published`) |
| `mark_images` `mark_sources` `mark_dating_clues` `mark_private_notes` | изображения марки (`source` — `commons` с автором и лицензией, `book` с книгой, страницей и ссылкой на скан из общественного достояния (0033), `museum` с указанием авторства, прав и страницы экспоната (0034), `own_upload` для своих фото и редакционных схем), источники фактов (`locator`, `supports`), надписи, заметки владельца (только админ) |
| `reference_sources` `maker_sources` `maker_relations` `maker_reference_texts` | источники справочника, источники фабрики, владельцы и преемники фабрик, история фабрики (не в `makers`: строки `makers` читает кто угодно, а черновик до проверки владельцем публичным быть не должен) |
| `dating_clues` `clue_sources` | датирующие надписи («Made in Germany», «Bavaria»…) и их источники |
| `item_marks` | марка предмета галереи (аноним видит только у опубликованного предмета, 0031; набор пишет RPC `set_item_marks`); `item_images.shows_mark` — фото клейма, оно же фото марки на справочнике |
| `glossary_terms` `glossary_sources` | словарь `/slovar` (0032): термин, оригинальное название, краткое определение, текст, материал и техника каталога, `status` (`draft \| review \| published`), отметка проверки; источники — общие `reference_sources` |
| `collections` `collection_items` | **не используются** — код подборок удалён в 0.10.0, таблицы остались в БД |

Используемую запись справочника (на неё ссылается хоть один предмет, любого статуса) удалить нельзя: триггер
`before delete` (0028) отказывает с `23503`, а `detail` несёт число предметов; внешние ключи остались `set null` / `cascade`.
Так же (0031): источник справочника, на который ссылается марка, фабрика или надпись, — `23503` с числом ссылок;
фабрику с марками не удалить — `RF001` с числом марок (каскад молча удалял бы марки).
Функции триггеров лежат в схеме `internal`: её нет в API, и добавлять её в открытые схемы (`schemas` в `config.jsonc`, Exposed schemas в Supabase) нельзя.

`slug` предметов, справочников и статей — одно правило в коде и в БД: `^[a-z0-9]+(-[a-z0-9]+)*$`, не длиннее
100 символов (`SLUG_PATTERN` / `SLUG_MAX` в `lib/validation/slug.ts`; CHECK `<таблица>_slug_check`, 0029; совпадение
держит `tests/unit/db-rules-sync.test.ts`). Админка переводит отказ этих CHECK в «адрес (slug) — только латинские
буквы, цифры и дефисы».

Ключевые поля `items`: `slug`, `title_ru`, `subtitle_ru`, `description_ru`,
`provenance_ru`, `condition`, `year_made_text` / `year_made_from` /
`year_made_to`, размеры `height_mm` `width_mm` `depth_mm` `length_mm`
`diameter_mm` `weight_g`, `price` `currency` `price_on_request`, `status`,
`is_featured`, `published_at`, `sold_at`, `archived_at`, `seo_title` `seo_description`.

Даты статусов (`published_at`, `sold_at`, `archived_at`) ставит триггер БД, не код.
Время согласия для новых записей форм в обеих таблицах хранит поле `consent_at` (0042). Старые записи остаются с NULL.
`attribution` (в `inquiries` и `subscribers`) — объект не больше 2 КБ только со строковыми
значениями (проверяют insert-политики). Дополнительно к подтверждению сервера (0042) insert-политики (0022, 0029) пропускают только то,
что пишет сайт: без `status` кроме `new`, без `admin_note`; дата — последние 5 минут (сайт её не передаёт,
срабатывает `default now()`); снимок корзины — массив до 32 КБ, `source` — до 200 символов. Заявка (0029):
непустое имя, хотя бы один непустой контакт (телефон, почта, Telegram), почта — по форме `x@y.z`; тип — из
тех, что пишет сайт (`reserve`, `offer`, `question`, `sell`, `sourcing`, `waitlist`; не `buy`); `offer_amount`
только у `offer` и больше нуля; `items_snapshot` и `total_estimate` только у `reserve`; `waitlist` только с
`item_id`; `item_id` — пусто или опубликованный предмет (`in_stock`, `reserved`, `sold`). Подписка (0029): почта по
форме, дата — последние 5 минут. Админка всё равно нормализует `attribution` и
`items_snapshot` при чтении (`lib/queries/admin.ts`): строки, записанные мимо сайта, не роняют инбокс.
Обложка предмета = первое фото (`sort_order`): порядок и обложку меняют только RPC
`reorder_item_images` / `set_primary_image`.
Файлы — в публичном bucket `item-images` (`items/<id>/`, `journal/<id>/`); по URL их читает кто угодно,
список объектов — только админ (0027): Storage выполняет `remove()` как `DELETE … RETURNING` под RLS и
без SELECT-политики не удаляет ничего. Загрузка и переименование (0029) — только по путям админки
`^(items|journal)/<uuid>/<файл>$`; удаление путём не ограничено (файл с чужим путём можно убрать).

Предметы заявки определяет `inquiry_linked_items`. Состав корзины хранит UUID. Для старых
корзин с адресом вместо UUID используется закрытая таблица `internal.legacy_inquiry_items`.
Неоднозначные старые связи требуют сверки. Новый владелец адреса не наследует заявку.
Карточка и запись сверяют состав через `internal.inquiry_composition`. Когда
`admin_inbox_items` не подтверждает состав, новый резерв, продажу и отмену
не предлагаем. Снять действующий резерв можно с показанных занятых предметов.
Текущую продажу отличаем от старой по `internal.current_item_sales`. Для новой ручной продажи
`reservation_id` пуст. Отсутствие записи у проданного предмета требует сверки до возврата.
Порядок и обложку фото пишут RPC и сами действия `addItemImage` (новое фото — в конец; первое становится обложкой) и `deleteItemImage` (после удаления порядок выравнивается через `reorder_item_images`).

Инвариант: `price_on_request = true` ⇒ `price is null` (check-констрейнт, Zod-refine,
по умолчанию новые предметы «по запросу») — цена скрытого предмета не хранится вовсе.

RLS включён везде (RLS-first). Публично читаются только опубликованные записи;
запись — через server actions с проверкой роли (`ensureAdmin`).

Флаг `categories.is_visible` (0015) отделяет «раздел существует» от «раздел
показан на витрине»: Самовары и Монеты скрыты, но их предметы и лендинги
работают.

## 6. Миграции

| Файл | Что вносит |
|---|---|
| `0001_init.sql` | схема, RLS, FTS, индексы |
| `0002_search.sql` | RPC `search_items` |
| `0003_storage.sql` | политики bucket `item-images` |
| `0004_advisor_fixes.sql` | правки по Supabase advisors |
| `0005_makers_brand_fields.sql` | поля брендов у мастеров |
| `0006_cro_content.sql` | `subscribers`, `testimonials`, `journal_posts` |
| `0007_harden_insert_policies.sql` | ужесточение insert-политик |
| `0009_taxonomy_intro.sql` | вводные тексты лендингов |
| `0010_journal_featured.sql` | признак «в топе журнала» |
| `0011_collections.sql` | подборки (сейчас не используются) |
| `0012_landing_body.sql` | развёрнутые тексты лендингов |
| `0013_concierge.sql` | заявки консьержа |
| `0014_item_length.sql` | `items.length_mm` |
| `0015_categories_visibility.sql` | `categories.is_visible` + новые разделы |
| `0016_journal_search.sql` | tsvector и триграммный индекс для журнала |
| `0017_items_lifecycle.sql` | `items.archived_at`, триггер дат статусов, бэкфилл дат, запрет удаления опубликованного |
| `0018_slug_redirects.sql` | `slug_redirects`, `record_slug_redirect`, триггеры смены slug, занятия адреса, архива и удаления |
| `0019_save_item_rpc.sql` | RPC `save_item` (предмет + материалы + техники в одной транзакции), `set_primary_image` |
| `0020_price_on_request.sql` | обнуление цены у «по запросу», констрейнт `items_price_on_request_hides_price` |
| `0021_testimonials_verified.sql` | `testimonials.source`, `source_url`, `is_verified`, констрейнт рейтинга 1–5, CHECK «опубликован/проверен ⇒ непустой источник» |
| `0022_attribution.sql` | `inquiries.attribution`, `subscribers.attribution`; insert-политики через `alter policy`: атрибуция — объект ≤ 2 КБ из строк, статус `new`, без заметки и даты из будущего, снимок ≤ 32 КБ, `source` ≤ 200 |
| `0023_inquiry_waitlist.sql` | значение `waitlist` в `inquiry_type` |
| `0024_media.sql` | `item_images.blur_data_url`, лимиты bucket `item-images` (25 МиБ, jpeg/png/webp/avif), RPC `reorder_item_images`, `set_primary_image` ставит обложку первой, выравнивание порядка фото |
| `0025_reservations.sql` | `item_reservations`, RPC `inquiry_linked_items`, `reserve_from_inquiry`, `mark_inquiry_sold`, `release_inquiry_reservation`, триггер закрытия резерва |
| `0026_subscribers_delete.sql` | политика удаления подписчиков — только `owner` |
| `0027_storage_admin_select.sql` | SELECT на `storage.objects` bucket `item-images` — только админам: без неё `remove()` и `list()` Storage молча ничего не находили, удалённые фото оставались по публичной ссылке; аноним список bucket по-прежнему не видит |
| `0028_taxonomy_delete_guard.sql` | `before delete`-триггеры на `categories`, `eras`, `makers`, `materials`, `techniques` (функция `internal.taxonomy_delete_guard`, security definer): запись, на которую ссылается хоть один предмет (любого статуса), не удаляется — `23503`, `detail` = число предметов; раньше `set null` / `cascade` молча снимали категорию, эпоху, мастера, материал и технику с предметов |
| `0029_roles_redirects_slugs_leads.sql` | роли: `profiles_admin_all` заменена политиками `profiles_owner_insert/update/delete` (писать — только `owner`), CHECK `profiles_role_check`, триггер `profiles_00_role_guard` (`internal.profiles_role_guard`: своя роль и свой профиль — `PR002`, последний владелец — `PR001`); `slug_redirects`: CHECK адреса и цели — белый список страниц витрины, `/catalog`, `/journal`; CHECK `<таблица>_slug_check` на `items`, `categories`, `eras`, `makers`, `materials`, `techniques`, `journal_posts`; `inquiries_public_insert` / `subscribers_public_insert` через `alter policy`: имя, контакт, почта по форме, дата — последние 5 минут, тип и поля типа, опубликованный предмет; `storage.objects`: insert / update админа — только `items\|journal/<uuid>/<файл>` |

| `0030_reference_marks.sql` | справочник марок: в `makers` — `kind`, `name_original`, `country_code`, `city`, `active_from` / `active_to`, `show_in_store`, `reference_status`, `reference_updated_at` (slug `strana` / `priznaki` запрещены); таблицы `maker_reference_texts` (история фабрики — отдельно от публичной строки `makers`, видна только у опубликованной фабрики), `marks`, `mark_images`, `mark_sources`, `mark_dating_clues`, `mark_private_notes`, `reference_sources`, `maker_sources`, `maker_relations`, `dating_clues`, `clue_sources`, `item_marks`, `item_images.shows_mark`; RLS: аноним видит опубликованную марку только у опубликованной фабрики, историю, связи и источники фабрики — только у опубликованной, заметки — только админ; RPC `search_marks(filters jsonb)` (security definer, триграммы по надписи и транслиту) |
| `0031_reference_admin.sql` | админка справочника: загрузка и переименование фото по пути `marks/<uuid>/<файл>`; `item_marks` анониму — только у опубликованного предмета; триггеры `reference_sources_00_delete_guard` (используемый источник — `23503`, `detail` = число ссылок) и `makers_01_marks_delete_guard` (фабрика с марками — `RF001`); RPC `set_item_marks(p_item_id, p_mark_ids)` — набор марок предмета одной транзакцией (только админ; `P0002` — нет предмета, `23503` — нет марки) |
| `0032_glossary.sql` | словарь: `glossary_terms` (CHECK slug и непустого термина; аноним видит только `published`, пишет админ), `glossary_sources` (видимость — как у термина); защита источника из 0031 считает и ссылки терминов (`23503`) |
| `0033_mark_images_book.sql` | значение `book` в `mark_image_source`: рисунок марки из старой книги в общественном достоянии |
| `0034_mark_images_museum.sql` | значение `museum` в `mark_image_source` (версия Supabase `20261213110947`) |
| `0035_maker_kind_tradition.sql` | значение `tradition` в `maker_kind` (версия Supabase `20261213111843`) |
| `0036_item_write_guards.sql` | Версии, блокировки, привязка старых корзин, защита резерва, продажи и возврата |
| `0037_inquiry_inbox.sql` | Поиск, счётчики и состав заявки с признаком подтверждённой продажи |
| `0038_inquiry_edit_version.sql` | `edit_inquiry` проверяет версию перед изменением заметки или статуса |
| `0039_item_mark_versions.sql` | `set_item_marks` проверяет исходный набор и заменяет его одной транзакцией |
| `0040_interests.sql` | Номера заявок и поиск по ним, интересанты по предметам, права и проверка версии |
| `0041_storefront.sql` | Настройки главной и разделов, проверка ролей, обложки и начальный выбор. Применяется до сборки 0.35.0 с базой. |
| `0042_intake_and_admin.sql` | Согласие и серверное подтверждение заявок и подписок. Для сотрудников с подтверждённым фактором нужен AAL2. Порядок выпуска см. в §9 и плане REG.RU. |
| `0043_mark_search_years.sql` | `search_marks` учитывает годы фабрики при открытом крае периода до подсчёта результатов. Возвращает исходные годы и `is_approximate`. |

При переносе на REG.RU в чистой базе применены 39 миграций по 0040.
Исторические номера в Supabase Cloud отличаются от имён в Git. Перед изменениями
сверь фактическую схему PostgreSQL на VPS с файлами, включая имя и содержание
нужной миграции. Не повторяй исходный импорт. Порядок [применения на REG.RU](docs/plans/2026-12-16-reg-ru.md#изменения-базы-и-служб)
и [восстановления](docs/RECOVERY.md) выполняется отдельно от публикации приложения.

Номер 0008 пропущен исторически — это не ошибка, не заполняйте.

## 7. Поиск

### Раздел «Коллекционеру» (0.49.1)

- Этапы 6–8. На шкале и в сетке сравнения действует один выбор века
  и года. Без «Только совпадения» год отмечает подходящие образцы,
  с флажком оставляет их в обоих списках. Записи без числовых дат
  возвращаются в сетку после сброса. Вид иллюстрации берём из источника.
  Ссылки из указателей помнят позицию через историю текущей вкладки.
  Алфавит остаётся доступен при прокрутке и раскрытии.
- Этап 5 охватывает 15 макетов внутренних страниц. Общие стили в
  `app/(storefront)/knowledge.css`. Белая основа справочников, тёплая
  подложка и тёмная обложка журнала. Материалы без фото открываются
  с текстовым заголовком. Общая шапка галереи и главная раздела сохранены.
- В `KnowledgeNav` есть возврат, разделы и поиск. Вложенные страницы
  сохраняют BreadcrumbList. На телефоне краткое меню, в карточке клейма
  соседние образцы. Хронология показывает пересекающиеся периоды, век
  начинается в первом году столетия. Для неизвестной границы знака учитываем
  соответствующий год открытия или закрытия предприятия только при подборе.
  Сохраняем документированные границы, включая периоды предшественников.
  Записи без обеих дат остаются вне шкалы. Сверяй selectionYears и search_marks.
  Если текстовое описание изображения начинается с «Прорисовка» или «Рисунок»,
  сохраняем авторство и источник, указываем вид иллюстрации «Рисунок».
- Указатели мануфактур, надписей и терминов используют поиск и алфавит.
  В выдаче с `scope=knowledge` ссылки сгруппированы по типу материала.
  Надписи с запросом и выдача всех клейм (`all=1`) исключены из индексации.
  Для подписей к иллюстрациям учитываем источник и редакционную пометку.
  Схема допустима как подписанный пример клейма, не как логотип.

- «История мануфактуры» в карточке клейма ведёт к блоку `#brand-history`
  в открытом профиле бренда, у отдельной фабрики — в её справочнике.
- В определителе показываем варианты с опубликованными клеймами. Числа отражают
  весь справочник до сочетания условий. Пустое значение из старого адреса
  сохраняем выбранным с нулём и даём сброс. Быстрые переходы тоже зависят
  от наличия знаков. Поиск учитывает названия и сокращения из
  `lib/knowledge/search.ts`. Неоднозначные инициалы K.P.M. ищем как надпись.
- Темы и близкие термины задаёт `lib/knowledge/glossary.ts`. На странице
  термина оставляем ссылку на материал в каталоге. Произвольные предметы из
  этого материала не служат иллюстрациями термина.
- В `lib/knowledge/connections.ts` задаём проверенные пары клейм с надписями
  и статьями, термины к статьям и группы для дальнейшего чтения. Перед выводом
  сверяем публикацию обеих сторон. Связи из админки сохраняются. Новую пару
  подтверждаем по конкретному знаку и фабрике, не по одному упоминанию страны.
  Для неподтверждённой пары блок пропускаем. При правке записей обновляем
  также страницы, которые на них ссылаются.

На ширине меньше 640 px показываем доступные направления сразу, остальные
собираем в «В разработке» с количеством. Рубрики журнала раскрываются
по нажатию. От 640 px сохраняются группы направлений и открытые рубрики.

- Главная — музейный каталог и кабинет коллекционера (А + В). В
  `lib/knowledge/directions.ts` заданы 12 направлений, сгруппированных по задачам.
  Четыре действующих входа — клейма фарфора, датирующие надписи внутри справочника,
  мануфактуры и словарь. У восьми других «В разработке» без стрелки и ссылки.
  Справочник подписей отложен. Статья об автографах не открывает справочник.
  Пиктограмма монограммы фильтрует доступные клейма по рисунку.
- Статьи в списках журнала идут по убыванию published_at, при равенстве по
  возрастанию уникального slug до применения лимита. Порядок непустых
  рубрик задаёт THEMES в lib/journal-art.ts, «Все статьи» всегда в начале.
- Журнал оформлен отдельно (Б). Обложка ведёт на опубликованную статью. Материалы
  без фото получают текстовый формат. Фильтры стран и рубрик, как и результаты
  поиска, не индексируются. У общего поиска точные совпадения среди найденных
  материалов идут первыми. Поиск по знаниям также включает датирующие надписи.
- На главной предмет из галереи и музейный пример — независимые блоки.
  Фотографию донца связываем с сосудом The Met только при совпадении
  инвентарного номера 1974.356.488. Клейма фабрики с отдельной страницей бренда
  ведут к ней за историей, а самостоятельная справочная фабрика сохраняет историю.

- `/collectors` объединяет `/brands`, `/marki`, `/slovar`, `/journal`. Общая навигация
  `components/knowledge/KnowledgeNav.tsx` отдельно показывает надписи внутри справочника.
  В основной шапке один вход «Коллекционеру»; прежний дизайн мобильного меню сохранён,
  категории каталога в него не возвращаем. В подвале — отдельная группа знаний и все видимые
  категории в группе «Коллекция».
- `lib/queries/knowledge.ts` объединяет публичные бренды (`show_in_store` + `bio_ru`) и
  опубликованные фабрики справочника без дублей. Бренд ведёт на прежний `/maker/:slug`,
  справочная фабрика — на `/marki/:slug`; существующий 308 для `show_in_store=false` сохранён.
  `listReferenceFactories` дополнительно возвращает первую настоящую иллюстрацию опубликованного
  клейма для идентификации фабрики. Счётчики и связанные записи — только из публичных запросов.
- На странице фабрики `getFactoryReference` определяет доступность ссылки на бренд
  по `show_in_store` и `bio_ru IS NOT NULL`. Блок предметов запрашивает до четырёх
  карточек, ссылка на весь раздел сохраняется.
- `/search` ищет по предметам, брендам, клеймам, словарю и журналу. `scope=knowledge`
  исключает предметы; запрос ограничен 100 символами. Бренды ищутся по русскому и оригинальному
  имени, стране и городу; `/brands?q=` поддерживает тот же поиск (noindex, без canonical).
  Фильтры справочника и его специализированный определитель сохранены.
- `components/brands/*` — общий компактный заголовок без фотографии предмета рядом с названием,
  якорная навигация, история, знаки, увеличение изображений и связанные материалы. Предметы в
  нижнем блоке — только по настоящему `maker_id`, пустой блок не показывается. Наличие длинной
  истории не отменяет прежнее правило индексации коммерческих `/maker`-лендингов по предметам.
- Проверенные изображения фирменных знаков — `public/brands/`, источники — `credits.json`
  и `lib/knowledge/identity.ts`. Современный логотип и историческое клеймо имеют разные типы;
  год основания не объявляется датой введения логотипа. Без изображения используется текст,
  декоративные «исторические» логотипы не генерируются. Исторический знак ведёт на карточку
  с атрибуцией. `lib/knowledge/editorial.ts` содержит проверенный пример Meissen: хронологию,
  официальную схему мечей и музейный предмет внутри истории; остальные страницы используют
  существующий публичный текст. Черновики `maker_reference_texts` не раскрываются.
- `lib/knowledge/topics.ts` задаёт редакционные связи с существующими статьями/терминами;
  перед показом они пересекаются с опубликованными строками. Из статьи можно перейти к
  связанным брендам. При изменении/снятии публикации админка и webhook обновляют общий hub
  и связанные страницы, шаблоны динамических маршрутов сбрасываются с типом `page`.
- `lib/knowledge/keys.ts` связывает редакционные материалы с постоянными ID публичных брендов
  и статей. При смене slug сохраняются логотипы, история и тематические связи; ссылки всегда
  строятся из актуальных опубликованных записей. Новая запись использует свой slug, пока ей
  явно не назначен редакционный ключ. Эти ключи не обходят правила публикации.
- Схема Supabase, политики RLS и зависимости в этом выпуске не меняются.
  Точечная правка контента: alt существующего фото марки Пфайффера исправлен на
  «точка между клинками» по официальному материалу MEISSEN; исходное изображение,
  годы и атрибуция сохранены. Повторяемый DML —
  `supabase/content/corrections/2026-12-13-pfeiffer-image-alt.sql`.

### Подписи художников (0.37.0)

- Поиск в `/collectors/signatures` отделён от клейм фабрик. Имена и варианты
  чтения ищем по отдельности. Инициалы могут дать несколько совпадений.
  На странице и в результатах поиска указываем, откуда взято чтение.
  Надпись на другом экземпляре не восполняет пропуски на фотографии.
- Согласованные записи добавлять в `lib/knowledge/signature-index.ts` при выпуске
  кода. Нужны проверка специалистом, статус `published`, источник, границы вывода,
  общий вид и деталь с разрешением на показ и авторством. Не включать в Git
  неопубликованные данные. Изображения показываем целиком. Подготовку вести
  по [редакционному плану](docs/plans/2026-12-17-editorial.md).
- Вход в раздел, обе области поиска и карта сайта используют один список.
  Карточки ведут к предметам и статьям по текущему адресу. Адреса получаем
  по ID через публичный клиент, с проверкой статуса предмета и даты публикации
  статьи. Примеры для тестов находятся в `tests/fixtures/signatures.ts`.

### Поиск предметов и журнала

Нативный Postgres, без внешнего поискового движка:

- `tsvector` с конфигом `russian` + `pg_trgm` для опечаток;
- единая RPC `search_items(filters jsonb)` → `{ items, total, facets }`;
- для датировки в каталоге `searchCatalog` одним запросом читает `year_made_text` у предметов текущей страницы. При ошибке дополнительного запроса остаются исходная выдача и эпоха.
- журнал ищется отдельно (`searchJournalPosts`, индексы из 0016);
- страница `/search` запрашивает предметы, статьи и разделы знаний параллельно и показывает
  отдельные секции с переходами к полным результатам; режим `scope=knowledge` исключает предметы;
- вход в поиск — лупа в шапке (`components/search/SearchOverlay.tsx`);
- поиск в шапке — native dialog с возвратом и удержанием фокуса, Escape; на `/search` есть собственное поле запроса. Для предметов сверх первых 48 — переход в полный каталог с `q` и `sort=relevance`; для статей показаны первые 6 из запроса 7 и честная ссылка в журнал без выдуманного общего количества;
- лендинги категории, эпохи и мастера сохраняют SEO-адреса, но ведут в полный каталог с фильтрами; при усечении первых 48 предметов видна ссылка на все результаты. Сортировка по цене доступна только при публичных ценах в текущей выдаче;
- слой `lib/queries` изолирует будущий своп на Meilisearch.

## 8. SEO

### Фид товарной галереи

Публичный `GET /feeds/direct.xml` формирует YML на момент запроса. Для
выбранных предметов в [списке](lib/direct/product-selection.ts) хранятся
только публичные названия для галереи, производители и материалы. Цены,
статусы и обложки берутся из витрины с правами анонимного посетителя.
В фид попадает только `in_stock` с открытой положительной ценой в целых
рублях и обложкой предмета. Смена статуса на резерв или продажу убирает
предложение при следующем чтении. Сам Директ перечитывает фид отдельно.
При смене адреса или добавлении новой позиции проверьте список, при
замене предмета используйте новый адрес. Отказ чтения возвращает 503,
а не пустой каталог. Проверка — `tests/unit/direct-feed.test.ts`.

- SSG + ISR (`revalidate = 3600`) плюс on-demand ревалидация: админка ревалидирует
  сама, а `app/api/revalidate` принимает стандартный Supabase DB-webhook
  (`{ type, table, record, old_record }`; таблицы `items`, `categories`, `eras`,
  `makers`, `journal_posts`) с секретом в заголовке `x-revalidate-secret`
  (сравнение SHA-256 обоих значений за постоянное время; 401 при чужом секрете, 400 при
  кривом теле; таблица ищется через `Object.hasOwn`). Лендинги ревалидируются шаблонами
  **с route group**: `revalidatePath("/(storefront)/category/[slug]", "page")` — тег страницы
  включает группу (`.next/server/app/category/*.meta`), без неё ничего не сбрасывается.
  Правка раздела (админка и вебхук, `layoutsForWebhook`) сбрасывает layout витрины целиком —
  `revalidatePath("/", "layout")`: колонка «Разделы» в подвале есть на каждой странице; правка
  предмета ревалидирует и `/brands`. Вебхук нужен для правок мимо админки.
- IndexNow: `lib/indexnow.ts` после ревалидации и действий админки шлёт POST на
  `yandex.com/indexnow` (через `after()`, ошибки только в лог); работает лишь с
  `INDEXNOW_KEY`, на боевом деплое и на своём домене (не `*.vercel.app`). Ключ
  отдаёт `/indexnow-key.txt`. Адреса предметов — `itemIndexNowPaths` (`lib/admin/revalidate.ts`):
  опубликованные и архивный (отвечает 308); при смене slug опубликованного предмета или статьи — и
  старый адрес (теперь 308). После правки предмета через админку в тот же запрос
  включаем актуальные раздел, эпоху и видимого на витрине производителя, если
  публикация предмета подтверждает порог для карты сайта. Для прежних связей
  сбрасываем кеш. Не сообщаем о них как о наполненных страницах без проверки.
- `robots.txt` — route handler `app/robots.txt/route.ts` (текст — `buildRobotsTxt` в
  `lib/seo/robots.ts`): Disallow `/admin /api /login`, Clean-param для `utm_*` (и `utm_referrer`),
  `yclid`, `ysclid`, `gclid`, `fbclid`, `_openstat`, `from` и для `sort` на `/catalog`, Sitemap.
  `/cart` в robots.txt не закрыт: у корзины `noindex`, и робот должен его увидеть.
  Копии на `*.vercel.app` получают `X-Robots-Tag: noindex`, если у сайта есть свой
  домен (`vercelNoindexHeaders` в `next.config.ts`).
- Несуществующие `/item|category|era|maker|journal/:slug` отвечают настоящим 404 с
  `noindex` (в сыром HTML ровно один robots-мета); корневого `app/loading.tsx` нет —
  индикатор загрузки (`components/ui/PageSpinner.tsx`) только у `catalog/` и `search/`. В админке
  `loading.tsx` нет (§10).
- Заголовки безопасности (`lib/security-headers.ts`): `X-Content-Type-Options: nosniff` везде;
  `X-Frame-Options: DENY` и `Content-Security-Policy: frame-ancestors 'none'` — только `/admin/*`
  и `/login`. Витрину во фрейме не закрываем: карта кликов и Вебвизор Метрики открывают её во фрейме.
- Микроразметка в `lib/seo/jsonld.ts`: Product, BreadcrumbList,
  Organization / ArtGallery (`@id …/#gallery`, `logo` — `/icon.png` 512 px) с агрегированным рейтингом,
  FAQPage, SearchAction. Brand мастера — без `foundingDate` и `areaServed` (у Brand их нет; страна и год —
  в тексте). Article: `image` — загруженная обложка (`/media`), иначе курируемая из `public/journal`;
  `author` — «Редакция RELIQUA» (`JOURNAL_AUTHOR`, та же подпись на странице) с `url` `/about`;
  `publisher` — ссылка на `#gallery`; `mainEntityOfPage` — адрес статьи.
  Для журнала и отдельных марок в `articleBody` и `text` передаём один и тот же
  основной текст из RichText без разметки. В `@id` указываем URL с якорем
  `#article-body` на блок материала. [Метрика](https://yandex.ru/support/metrica/ru/publishers/schema-org/json-ld)
  использует `text` для объёма и якорь для границ чтения. Полная статистика доступна свыше 500 символов.
- **Метаданные страниц — `pageMeta()`** (`lib/seo/meta.ts`): title, description, canonical и Open Graph
  с `og:url` = canonical; лендинги (`landingMetadata`), каталог (`catalogMetadata`; у noindex-вариантов без
  canonical нет и `og:url`), предмет и статья (`ogType: "article"`, даты) строятся через неё. Поля OG
  задаются явно: вложенный `openGraph` страницы заменяет родительский целиком, поэтому `pageMeta` кладёт
  и карточку сайта (`DEFAULT_OG_IMAGE`: размер, тип и подпись — из `app/opengraph-image.tsx`, без копии), а сегменты со своим `opengraph-image` (предмет, статья) —
  `ogImage: "segment"`, без `images`, иначе файл сегмента не подставится. В корневом layout
  `openGraph.url` нет. `og:title` — без бренда (бренд — `og:site_name`). Юридические страницы
  (`oferta`, `politika-konfidencialnosti`) — тоже через `pageMeta` (меняются только метаданные, текст
  документа не трогаем); ссылки в их тексте подчёркнуты (класс обёртки `[&_a]:underline`, axe
  `link-in-text-block`).
- **Иконки** — файлы `app/` по конвенции Next: `favicon.ico` (16/32/48), `icon.svg`, `icon.png` (512),
  `apple-icon.png` (180, без прозрачности); `metadata.icons` в layout нет — он отменил бы файлы. Манифест —
  SVG и PNG 192/512. Источник — `app/icon.svg`, растр — `scripts/generate-icons.mjs` (§12).
- **Порядок заголовков** без пропусков: полоса гарантий (`GuaranteesStrip`) и фасеты каталога — `h2`,
  над сеткой карточек (`h3`) в каталоге и на лендингах раздела и эпохи — скрытый `h2` «Предметы»;
  на `/search` секции «Предметы» и «Журнал» — `h2`; e2e — axe `heading-order` на `/`, `/catalog`,
  `/category/farfor`, `/search?q=фарфор`.
- **LCP-картинки** — `loading="eager"` + `fetchPriority="high"` (не устаревший `priority`): герой главной,
  первое фото карточки, первые 4 карточки сетки (`ItemCard eager`). Preload-ссылку с `fetchPriority="high"`
  для каждой такой картинки React 19 поднимает в `<head>` сам (у каталога и лендингов — 4).
- **Карточка предмета: title, описание, Product.** `<title>` — `itemMetaTitle` (`lib/seo/item-meta.ts`):
  `seo_title` владельца без бренда в конце (`stripBrand`, `lib/seo/title.ts`; им же — заголовок статьи
  журнала), иначе название и раздел строчными, если раздела нет в названии и итог ≤ 55 символов
  («Гейша, фарфор»); бренд добавляет только шаблон layout `%s — RELIQUA`. Описание — `itemMetaDescription`,
  один текст для `description`, `og:description`, `twitter:description`: `seo_description`, иначе
  `description_ru` от 120 символов (раньше `subtitle_ru` — «Фарфор» — перекрывал описание), иначе
  предложения из фактов предмета; 120–160 символов, обрезка по концу предложения или слову с «…», без
  цены, «магазина», доставки и «антикварный»; проданный начинается с «Продано.», в резерве — с «В резерве.»
  (в начале, чтобы обрезка по 160 символам пометку не съела). В автоматически составленном
  описании доступного предмета «цена по запросу» допустима только при `price_on_request`
  или отсутствующей сумме. Ручное описание сохраняет приоритет.
  По решению владельца `Product.offers` добавляем только при `in_stock`,
  `price_on_request === false` и опубликованной целой цене от 1 до `PRICE_MAX`
  в валюте карточки (RUB, USD или EUR). В `Offer` указываем адрес карточки,
  эту же цену, её валюту и наличие InStock. При скрытой или некорректной цене,
  резерве или продаже предложения нет. Для таких страниц возможны замечания
  к расширенным результатам Google. Не добавляем фиктивных отзывов или цен.
  У `Product` остаются `@id` вида `…/item/<slug>#product`, `url`, `itemCondition`,
  `productionDate` только для точного года. Без `sku` и `releaseDate`.
- `sitemap.ts` генерируется из БД; `robots.txt` — route handler (см. выше). Предмет — с датой
  `updated_at` и все уникальные фото до 1000 (`images`, обложка первой, абсолютные адреса `/media` через
  `publicImageUrl`); статья — `updated_at`, иначе `published_at`; лендинг — самая свежая правка его
  опубликованных предметов (`getLandingStats`); статические страницы — без даты. Справочники sitemap
  не читает: лендинг попадает туда только через свои предметы.
- **Подписи художников.** До первой готовой записи `/collectors/signatures` возвращает
  404 с `noindex`. После выпуска в карту входит только основной адрес.
  Варианты с параметрами поиска и выбора записи получают `noindex` без canonical.
- **Истории без предметов.** Исключение из правила лендингов в `lib/seo/history.ts`
  действует только для проверенных ИФЗ, Гарднера, Дулёва, Кузнецова и Попова
  по ID. Нужны видимый профиль, опубликованная фабрика, полноценный текст
  истории от 300 символов, источники и клейма. Страница и карта сайта
  используют один критерий. При наличии предметов действует обычное правило.
- **Лендинги раздела, эпохи и мастера** (`lib/seo/landing.ts`) обычно индексируются с ≥ 1 опубликованным
  предметом (`in_stock`, `reserved`, `sold`). Без предметов — 200 (текст и ссылки остаются), `noindex,
  follow`, вне sitemap; адрес вернётся в индекс сам, когда у него появится предмет. Скрытые разделы
  (`is_visible = false`) — по тому же правилу. Число берёт один мемоизированный запрос
  `getLandingItems(kind, slug)` — его видят и `generateMetadata`, и страница. Заголовок — строка через
  шаблон `%s — RELIQUA` (`seo_title` без бренда в конце — `stripBrand`), без `absolute`. Запасное описание
  (без `seo_description`) не говорит «в наличии»: на лендинге и проданные предметы.
- **Услуги и справочник.** На `/sell` и `/concierge` видимые заголовок, вступление
  и ответы служат источником `Service` и `FAQPage` в `ServicePage`. Исполнитель —
  существующий `#gallery`. Не добавлять цены, безусловный выкуп или обещания
  сроков. Ссылки из справочника ведут на услуги напрямую, без внутренних UTM.
  Краткие названия и подсказки для датировки привязаны к проверенным записям
  через `BRAND_CONTENT_KEYS`. Показывать «по годам» у фабрики только при наличии
  датированных клейм. При изменении состава клейм сверять примеры в `datedGuide`.
- **Связи производителей** строятся по проверенной связи `items.maker_id`. Раздел
  показывает ссылки на профили витрины с биографией из первых 12 производителей
  по числу предметов в разделе. В характеристиках ссылка ведёт на `/maker/<slug>`,
  у справочной фабрики — на опубликованную `/marki/<slug>`. Без публичной страницы
  остаётся текст. В sitemap для `/maker/` требуется также `show_in_store`.
  У `Product.brand` и `Brand` один идентификатор `/maker/<slug>#brand` с полным
  адресом сайта. В `ItemList` входят только карточки, показанные на странице.
  При изменении мастера сбрасываем кеш разделов и предметов.
- **Каталог** — `generateMetadata` с `catalogMetadata(sp, total)` (`lib/seo/catalog-meta.ts`) и общим с
  страницей запросом `searchCatalog`: без фильтров страница 1 → canonical `/catalog`, страница N ≥ 2 →
  `/catalog?page=N` и «— страница N» в заголовке; `sort` и метки (utm_*, yclid) canonical не меняют;
  ровно один из `category` / `era` / `maker` → canonical на `/category|era|maker/<slug>` (`sort` и `page`
  не важны); пустой фасет без лендинга (`?material=`, `?condition=`) — как отсутствующий (и в запросе
  страницы); фасет без лендинга (`material`, `condition`, цена), комбинация фасетов, `q`, страница за
  последней (ответ 200, «На первую страницу»), фасет лендинга без предметов или с кривым slug →
  `noindex, follow` без canonical. У одиночного фильтра производителя дополнительно
  проверяем `show_in_store`. При скрытом или отсутствующем профиле отдаём `noindex, follow`
  без canonical и `og:url`. Фасеты доступны для обхода. Для обычного Googlebot и всего
  штатного списка Next (в том числе Яндекса и Google-InspectionTool) метаданные приходят
  в `<head>`. У браузеров сохраняется потоковая загрузка. При обновлении Next проверять
  внутренний импорт `HTML_LIMITED_BOT_UA_RE` и сценарии каталога без JavaScript.
- **Внутренние ссылки на лендинги.** В подвале колонка «Разделы» — видимые разделы
  (`listFooterCategories`: best-effort, при сбое колонки нет, сбой в логе); в карточке предмета раздел
  над заголовком ведёт на `/category/<slug>`, «Датировка» — на `/era/<slug>`, если у предмета есть
  эпоха. Шапку не трогаем (решение владельца). `/brands`: сначала мастера с предметами, у пустых —
  «Сейчас нет в наличии».
- Пути с `\` или `%5C` — 308 на путь без них (`proxy.ts`, отдельная запись `matcher`). На Vercel
  такие адреса давали 500 (`MODULE_NOT_FOUND` в лаунчере) или дубль страницы (выкачено в прод
  раньше, `3e913b3`).
- **Фото — с домена сайта.** Загрузчик использует `/media/w<ширина>/<путь в bucket>`
  без query. Допустимые ширины заданы в `lib/images/media.ts`. Обработчик
  `app/media/[...path]` через [прокси изображений](lib/images/media-proxy.ts)
  вызывает Storage на REG.RU с `resize=contain`. В ответе есть `Vary: Accept`.
  Для исходников HEIC в `items` публичный путь заканчивается на `/preview.webp`.
  Прокси запрашивает у Storage WebP и проверяет MIME, сигнатуру и размер по заголовку RIFF.
  Этот же адрес используют витрина, Product и карта сайта.
  Путь файла основан на UUID, браузер хранит его год. Заголовок
  `Vercel-CDN-Cache-Control` остался в коде. Раздачу на VPS обслуживает Nginx.
  Неверный путь даёт 400, отсутствие файла — 404, query — 308 на чистый адрес,
  ошибка получения изображения — 502. Для больших исходников см. лимит imgproxy
  в [инструкции сервера](docs/plans/2026-12-16-reg-ru.md#что-контролировать).
  `publicImageUrl` формирует абсолютные адреса `/media` для JSON-LD.
- Ссылки «Поделиться» несут `utm_source=share&utm_medium=<канал>`; `utm_*` в Clean-param.
- OG-картинки: дефолтная для сайта, динамические для предмета (без цены, фото целиком) и статьи
  (Satori — в шаблонах допустим только один текстовый узел на элемент, иначе
  падает на `display:flex`). Обложка в OG предмета — только с публичного адреса (`ogCoverSrc` в
  `lib/seo/og.ts`): `next/og` с 16.4 не грузит картинки с локальных и внутренних адресов, и ошибка
  роняла весь ответ; в локальном стеке и CI карточка поэтому рисуется без фото.
- Страницы поиска и корзины закрыты от индексации.
- **Сбой БД — не «страницы нет».** Запросы витрины (`lib/queries/{items,content,makers,taxonomy}.ts`)
  решают через `lib/queries/result.ts`: без env — пустое значение, как раньше; запрос прошёл и строки
  нет — `null` / пустой список (настоящий 404 с одним `noindex`, пустое состояние); запрос **упал**
  (сеть, таймаут 8 с в `lib/supabase/static.ts`, 5xx, любая ошибка PostgREST / Postgres) — запись в
  лог и исключение `QueryError`. Неудачная плановая (по `revalidate`) регенерация ISR оставляет прошлую
  удачную страницу (проверено живьём). Страница, только что сброшенная по требованию (действие
  админки, вебхук `/api/revalidate`), до возврата БД отвечает 500; ничего неверного не кешируется, и
  после восстановления свежая страница приходит без повторного сброса. `next build` падает с именем
  запроса (scope); динамические `/catalog` и `/search` отвечают 200 (стриминг, `loading.tsx`): в сыром
  HTML — индикатор загрузки, а `app/error.tsx` (с `noindex`) рисует уже браузер. supabase-js сам
  повторяет GET при 503/520 и сетевой ошибке (до 3 раз, паузы 1 + 2 + 4 с): пока REST лежит, одно
  неудачное чтение длится ≈ 7 с. Таймаут 8 с не повторяется — он приходит в supabase-js как
  `AbortError` (иначе зависшая БД держала бы рендер ≈ 39 с). Поиск по slug — `.maybeSingle()` и React
  `cache()`: `generateMetadata` и страница видят один ответ. Запасные запросы (статьи «в топе» →
  последние, полнотекстовый поиск журнала → ILIKE) — только на пустой ответ, не на сбой. Списки для
  sitemap и `generateStaticParams` читаются постранично и падают, а не усекаются, после 50 000 строк.
  Исключение — отзывы (`listTestimonials`, `getTestimonialStats`) и разделы подвала
  (`listFooterCategories`): их читает layout витрины, и при сбое они дают пустое значение с записью в
  лог (`bestEffort`), чтобы необязательный блок не ронял каждую страницу.
  Страницам, `generateMetadata`, OG-картинкам и `sitemap.ts` `try/catch` не нужен — ошибка уходит выше.
- **Журнал: дата публикации.** Статья видна на витрине, когда `published_at` задана и уже наступила
  (`published_at <= now()`, как `journalIsPublished` в админке): дата в будущем — отложенная статья, её нет
  ни в списках и «Топе журнала», ни в поиске и sitemap, а её адрес отвечает 404. Все запросы журнала витрины
  (`lib/queries/content.ts`) несут `.lte("published_at", сейчас)`; RLS проверяет только `not null`. Из-за ISR
  отложенная статья появляется с ближайшей регенерацией после своей даты (до часа).
- Синтаксис текстов журнала и лендингов (`RichText`) для владельца: `##` — заголовок; `-`, `*`, `•` —
  маркированный список, `1.` или `1)` — нумерованный; `>` — цитата; `**жирный**`, `*курсив*`;
  `[текст](https://reliqua.ru/catalog)` — ссылка (http(s), mailto, tel и адреса этого сайта; `title` в ссылке не
  поддерживается). Строка из одних `* * *` станет списком, а не разделителем.
- `aggregateRating` в Organization / ArtGallery — только от пяти проверенных отзывов (§2.7).
- Смена slug (предмет после первой публикации, категория, эпоха, мастер, статья
  журнала) и архивация опубликованного предмета пишут старый адрес в
  `slug_redirects`; `proxy.ts` отвечает 308 для `/item|category|era|maker|journal/:slug`
  (`lib/redirects.ts`: кеш 5 мин, таймаут 1,5 с, при сбое Supabase сайт работает без
  редиректов). Цель 308 — только из белого списка (`REDIRECT_TARGET` в `lib/redirects.ts`: страница
  `/item|category|era|maker|journal/<slug>` по правилу slug или ровно `/catalog`, `/journal` — тот же, что CHECK
  `slug_redirects` в 0029), а `Location` собирается от origin самого запроса (`redirectLocation`): строка карты с
  `/\evil`, табом, `//evil` или абсолютным адресом пропускается (в журнал — `scope: "redirects"`, без адреса),
  страница отвечает как обычно. Раньше такая строка давала 308 на чужой сайт (QA D-02). Архив ведёт на категорию предмета (`/catalog`, если её нет); при переезде архивного предмета в другой раздел алиасы переписываются на новый. Запись, снова занявшая адрес (вставка или переименование, в т. ч. черновика), снимает алиас с этим адресом. Удаление раздела/эпохи/мастера/статьи уводит ведущие на него алиасы в `/catalog` (`/journal` для статей). Почему в
  `proxy.ts`, а не в страницах: редирект отдаётся до рендера, это настоящий 308 без
  стриминга и с кешем карты (раньше из-за корневого `app/loading.tsx` страницы
  стримились и `permanentRedirect()` давал meta-тег; файл удалён, редиректы по-прежнему
  живут в `proxy.ts`).
- Редиректы удалённых разделов держат старые адреса живыми: `/checkout → /cart`,
  `/prodano → /catalog`.
- Для заголовков клейм приоритет имеет `seo_title`. Проверенные сокращения
  работают только при точном совпадении названия. Без числовых дат сохраняем
  словесный ориентир из `period_text` вместе с оговоркой о примере или образце.
  Тексты карточек и степень уверенности автоматически не меняем.
- **Справочник марок `/marki`** — отдельный от каталога SEO-раздел (интент «определить и датировать»,
  а не «купить»). Хаб `/marki` с определителем: любая выдача (`q`, страна, цвет, мотив, тип, год,
  страница) — `noindex, follow` без canonical; страны `/marki/strana/<slug>`, фабрики `/marki/<maker>`,
  марки `/marki/<maker>/<mark>`, надписи `/marki/priznaki/<slug>`. Марка индексируется только опубликованной,
  с описанием ≥ 300 символов и хотя бы одним источником (`isMarkIndexable`); тонкая — `noindex, follow` без
  canonical и вне sitemap. JSON-LD: марка — Article (`about` — фабрика, `citation` — источники), фото с
  Commons — ImageObject (автор, лицензия); фабрика и страна — список ссылок, вопросы фабрики — FAQPage только
  из данных справочника. Фото марок — `marks/<mark_id>/<файл>` в bucket `item-images`, отдаются через `/media`.
  Для редакционных иллюстраций в той же папке выделены `reliqua-diagram-<12 hex SHA256>.png`
  (схема расположения признаков) и `reliqua-reading-<12 hex SHA256>.png` (только признаки по описанию).
  Оба вида — `own_upload`, в `source_page_url` даём источник для сверки. Подписывать вид и на
  изображении, и рядом с ним. Не использовать схемы как логотип или фото оттиска. Снимки и
  книжные иллюстрации показывать первыми. Редакционные схемы не меняют степень уверенности.
  До публикации нового клейма проверить, что в карточке есть иллюстрация и источник.
  В админке загружать схемы отдельно от фотографий. Сначала привязать к клейму
  источник с HTTPS, затем выбрать его в форме схемы и проверить видимую подпись.
  Допускается обычный PNG до 900 КиБ, от 256 до 4096 пикселей по каждой стороне,
  RGB или RGBA, 8 бит, без чересстрочности, текстовых блоков и EXIF. Сервер сверяет
  файл и связь с источником, вычисляет имя по исходным байтам. Для следующей
  партии не нужны отдельный выпуск приложения, SSH и ручной импорт в БД.
  Хронология на странице фабрики (`#brand-marks`) содержит только марки с известной хотя бы
  одной границей. Оба граничных года включены. Отдельный год показан точкой, открытый край
  полосы затухает, приблизительные даты помечены «ок.». Выбор года действует только на
  хронологию, без создания адресов для индексации. Ниже остаётся полный список. У строки
  и карточки есть обычная ссылка на марку, у иллюстрации — на файл через `/media`.
  При увеличении сохраняются подпись, вид иллюстрации и ссылка на источник. Перед переходом
  по строке сохраняем год и фильтр в текущей записи истории вкладки, без изменения адреса.
  `/maker/<slug>` фабрики с `show_in_store = false` — 308 на `/marki/<slug>` (если справочник опубликован,
  иначе 404); `/brands` такие фабрики не показывает. Вебхук ревалидирует `marks`, `dating_clues` и
  справочник фабрики при правке `makers`, а также таблицы связей: `mark_images`, `mark_sources`,
  `mark_dating_clues`, `item_marks`, `maker_relations`, `maker_reference_texts`, `maker_sources`, `clue_sources`,
  `reference_sources` (`lib/revalidate/webhook.ts`). Надпись `/marki/priznaki/<slug>` индексируется по тому же
  правилу, что марка (`isClueIndexable`: объяснение ≥ 300 символов и источник); тонкая — `noindex, follow`, вне sitemap. Перелинковка: «Клеймо» в карточке предмета (`item_marks`), блок
  «Марки и клейма» у бренда, «Справочник марок» в подвале (шапку не трогаем).
- **Словарь `/slovar`** (0032) — термины фарфора: список по алфавиту с поиском (`q` — `noindex, follow` без
  canonical) и страница термина `/slovar/<slug>` (DefinedTerm в DefinedTermSet `/slovar`, крошки, источники,
  ссылка на материал в каталоге). Термин индексируется по правилу марки (`isTermIndexable`: текст ≥ 300 символов
  и источник); тонкий — `noindex, follow`, вне sitemap. Видит аноним только опубликованное (RLS). Вебхук —
  `glossary_terms`, `glossary_sources`; правка общего источника сбрасывает и страницы терминов. «Словарь» —
  в подвале.
- **Контент справочника и словаря — из репозитория.** Факты лежат в `supabase/content/` (у каждого — источник,
  место и цитата), `scripts/build-reference-content.mjs` проверяет их и собирает SQL только из вставок со
  статусом `review` (правки владельца не перетираются, повторный прогон ничего не меняет; связи — источники, надписи,
  заметка — пишутся только вместе с новой записью, и убранный владельцем источник не возвращается). Публикует владелец
  в админке. Цитаты-основания и вывод перепроверки — в приватной заметке марки (у словаря — только в файле).

## 9. Заявки и лиды

Шесть форм записывают обращения в `inquiries`. Проверять их в
[админке](https://reliqua.ru/admin/inquiries). Подписки сохраняются отдельно в
`subscribers`. Для уведомлений использовать только текущий VPS REG.RU.
Расширение Chrome не переустанавливать. При сбое почты проверять
[список новых](https://reliqua.ru/admin/inquiries?status=new) вручную.
См. [статус проверок](docs/WORKSTATE.md).

23 декабря включена прямая доставка с VPS в Gmail без почтового пароля.
`reliqua-mail.timer` проверяет заявки со статусом `new` через минуту
после завершения предыдущего запуска. Если статус сменился до проверки,
письмо по этой заявке не отправляется. Адрес получателя хранится в настройках
службы, независимо от публичных контактов витрины. При смене адреса
повторно подтвердить ящик. Каналы и состав уведомления описаны в §4
проекта политики конфиденциальности.

Для круглосуточной работы подготовлены независимые [службы на VPS](scripts/ops/telegram/README.md).
Telegram читает UUID и тип новых заявок, отправляет тип и кнопку «Открыть заявку
и контакты». Для почты отдельный запрос в `mail_dispatch.sh` берёт номер,
тип, названия из каталога, цены и валюты. Для корзины цена берётся на момент
обращения. При предложении цены сумма клиента показывается отдельно.
Имя, контакты, сообщение и служебные заметки не передавать в Gmail.
Кнопка «Открыть заявку» ведёт в карточку после входа. Ни рабочее, ни
контрольное письмо не содержит блока контактов, даже вымышленных.
Каналы используют отдельные
таймеры, учётные записи служб и журналы подтверждений SQLite. Установка выполняется
отдельно от выпуска сайта. Уведомления о подписках не отправляются.

Для проверки с доверенного Mac использовать `python3 -IB scripts/ops/telegram/client.py`
с `--diagnose` для сети Telegram, `--check` для службы Telegram или `--check-mail`
для почты. Почтовая служба может работать при полном отказе Bot API. До её установки
получатель подтверждает доступ к ящику кодом из письма. Для каждого канала проверить
контрольное сообщение, ссылку и два успешных завершения. Не записывать адреса,
коды или настройки владельца в Git.

При включённой интеграции `lib/notify.ts` после записи заявки отправляет только тип
из закрытого списка и ссылку на защищённый раздел заявок. Контакты покупателя, цена,
предмет и источник перехода в сообщение не входят. Предпросмотр ссылок отключён.
Ошибка отправки не отменяет принятую заявку. Для подключения отдельно проверить
доступность Bot API с площадки, параметры получателя и фактическую доставку.

| Источник | Компонент / страница |
|---|---|
| «Запросить стоимость» / «Приобрести» | `BuyButton` → выбранные предметы → заявка; формулировка зависит от публичной цены |
| «Предложи свою цену» | `MakeOffer` на карточке предмета |
| «Запросить фото / видео» | `RequestMedia` на карточке предмета |
| Подбор под запрос | `SourcingForm`, `/concierge` |
| Продать / оценка | `SellForm`, `/sell` |
| Подписка на новинки | `Newsletter` (в `subscribers`) |
| Лист ожидания | `WaitlistForm` на карточке предмета в статусе `reserved` (`waitlistRequest`, тип `waitlist`) |

Предмет в резерве: вместо «Приобрести» — неактивная «В резерве» и форма «Сообщить, если
освободится». Корзина принимает только `in_stock`: предметы в резерве и проданные называет по
имени — и когда в наличии не осталось ни одного («Предметы уже в резерве или проданы: …»); архивные и
переименованные (старый slug в localStorage) молча отбрасывает — их нет среди опубликованных; если не
нашлось ни одного — «Выбранные предметы недоступны». Суммы в корзине нет, пока у всех предметов цена «по
запросу» (сейчас — всегда): ни «0 ₽», ни «Ориентировочно» (`cartEstimate`, `lib/cart/estimate.ts`); если у
предмета появится цена — «Ориентировочно» только по предметам с ценой и пометка «без предметов с ценой по
запросу». Корзина, избранное и «Вы недавно смотрели» переживают запрет и переполнение localStorage и
испорченные записи (`lib/client-storage.ts`, `merge` у zustand): битая запись отбрасывается, страница не падает.

Форма корзины передаёт только slug предметов. Цены, названия и идентификаторы
сервер получает из БД. Лимит одной заявки — 50 разных предметов. При превышении
лимита форма сохраняет выбор и ввод, показывает причину и не отправляет часть
заявки. При восстановлении корзины и отправке повторы убираются по slug.

Избранное загружает клиент Supabase только при наличии закладок. Оно обновляет публичные сведения при открытии и возврате в окно (`lib/favorites/refresh.ts`) по 25 slug через anon/RLS. Учитываются только опубликованные статусы, обложка выбирается `orderImages`. Выбор пользователя сохраняется. Снятый с публикации предмет остаётся отдельной плиткой с возможностью удаления, без ссылки на 404. При сбое сохраняется кеш и видна кнопка повтора. Устаревшие ответы не возвращают удалённые закладки. Цена «по запросу» не превращается в числовую.

**Поведение форм заявок** (семь форм: предложение, запрос фото, лист ожидания, продажа, подбор,
корзина, подписка) — одна механика, `useLeadForm` (`components/forms/lead-form.tsx`):

- Для предметов без публичной цены единый CTA «Запросить стоимость»; заголовок формы «Запрос стоимости». Экран `/cart` называется «Выбранные предметы» и сохраняет заявку на несколько предметов. Контакт достаточно указать один. Продажа принимает ссылку на фото, не обещает загрузку файлов. На главной одна полная форма подписки; `FooterNewsletter` ведёт к ней, на остальных страницах выводит форму в подвале.

- **Ввод не пропадает.** React 19 после действия `<form action>` вызывает `form.reset()` — после
  ошибки сервера неуправляемые поля пустели. С JS форма отправляется из `onSubmit` (`preventDefault` +
  `startTransition`): сброса нет, введённое и флажок согласия на месте. `action` остаётся — без JS
  форма работает: страница приходит заново, а поля берут введённое из ответа (`state.values` →
  `defaultValue`, `defaultChecked`; эхо — только известные поля, до 5000 символов, ловушка не
  возвращается). С JS эхо не применяется: React записал бы его в атрибут `value` и текст textarea —
  изменения DOM с ПДн, которые видит Вебвизор; с JS ввод живёт только в свойстве `.value`.
- **Ошибка — у поля.** Ответ действия с ошибкой — `leadFailure` (`lib/lead-form.ts`): текст, поле
  (`field`) и введённое. Текст — `role="alert"` с id; поле с ошибкой (и флажок согласия) —
  `aria-invalid` и `aria-describedby` на этот текст; узел ошибки новый на каждый ответ сервера (счётчик
  ответов в `useLeadForm`, не нажатий): та же ошибка второй раз тоже озвучивается, а до ответа прежняя не
  повторяется. После ответа с ошибкой фокус переходит на соответствующее поле; введённые данные сохраняются. Успех — `FormSuccess`: `role="status"`, фокус на
  сообщении. Тексты ошибок — по-русски и по полю («Имя: не длиннее 120 символов»).
- **Лимиты** (`lib/validation/lead.ts`, одна схема контактов и у корзины — `inquirySchema`; `maxLength`
  полей — `LEAD_LIMITS`): имя 2–120 символов после обрезки, телефон ≤ 40 символов — только цифры,
  пробелы и `+ - ( )`, от 7 до 20 цифр; почта ≤ 254 и вида x@y.z (строже 0029); Telegram ≤ 80;
  сообщение ≤ 3000; нужен хотя бы один контакт. Пустые и пробельные поля — `null`, а не `""`. Из всех
  текстовых полей вырезаются NUL и прочие управляющие символы C0, кроме `\n` и `\t` (`\r` тоже: CRLF →
  LF). Сумма предложения — от 0,01 до 9 999 999 999 (numeric(12,2), округление до копеек как в БД),
  иначе «Укажите сумму предложения» / «Сумма: не больше 9 999 999 999». Источник подписки — только
  `footer` и `home` (то, что шлёт `<Newsletter source>`), иначе `site`. Так правильно заполненная форма
  не упирается в отказ insert-политики (42501).
- **Предложение и запрос фото без предмета** (несуществующий или архивный slug) — по-прежнему успех с
  `item_id = null`; строка «Предмет (slug): …» в тексте — только при сбое поиска (полный тест, B-08:
  поведение не меняем).

**Согласие и аналитика.** Баннер даёт выбор «Принять все» / «Только необходимые»
(`lib/consent.ts`, `localStorage` `antik-cookie-consent`) и называет всё, что включает
«Принять все»: Яндекс Метрику с записью действий на странице (Вебвизор), Google Analytics
(только если задан `NEXT_PUBLIC_GA_ID`) и источник перехода в заявке. Старое значение `"1"`
(баннер до 0.14.0 этого не называл) — не выбор: баннер спрашивает заново.
`components/analytics/Analytics.tsx` подключает Яндекс Метрику (счётчик 114910294, новый
`tag.js`, Вебвизор) и GA только после «Принять все» и только на **собственном домене**:
`analyticsAllowed` — точный хост сайта и не `localhost`, не `*.vercel.app` (даже боевой — до
привязки reliqua.ru аналитики нет вовсе); тот же гейт у `AttributionCapture`.
Формы помечены `ym-hide-content`, поля с ПДн (имя, телефон, почта, Telegram, сообщение) —
`ym-disable-keys`; у полей форм видимые подписи и `autocomplete`. Админка и вход счётчиков не монтируют; `AnalyticsGuard` перезагружает
страницу, если счётчики попали в документ клиентским переходом с витрины; «← На сайт» —
обычная ссылка, корень админки — `ym-hide-content`. Изменить или отозвать выбор —
«Настройки cookie» в подвале (ниже).

**Цели Метрики** (`lib/analytics.ts`: `reachGoal`, `useGoalOnSuccess`; ссылки —
`TrackedLink`): `lead_cart` (корзина), `lead_offer`, `lead_media`, `lead_sell`,
`lead_sourcing`, `lead_waitlist`, `subscribe` — после успешной отправки формы;
`phone_click` и `email_click` — клики по ссылкам в шапке, меню, подвале и блоках
связи. Копирование контактов цели не вызывает. События не подтверждают звонок
или отправку письма. У `messenger_click` есть параметры `{ channel, place }`.
Другие события — `share_click` (`network`),
`sticky_cta_click`, `lightbox_open`. В интерфейсе Метрики на 15.12.2026 подтверждены
семь целей типа «Целевое событие» с точным совпадением идентификаторов форм.
23.12.2026 добавлены и сверены в списке ещё две цели того же типа с условием
«Совпадает» для `phone_click` и `email_click`. Клики считаем отдельно от заявок.
Подписку учитываем отдельно от шести типов заявок. Показатель «Достижения цели»
не заменяет число уникальных клиентов или покупок. В личном SEO-отчёте выбраны
поисковая система, путь страницы входа и поисковая фраза. Для каждого события
выделен отдельный столбец. Проверять факт поступления события в отчётах отдельно
от проверки кода, не добавлять искусственные конверсии.
Успешная отправка через `useLeadForm` учитывается один раз при согласии на аналитику.
Заполненная ловушка даёт обычный успешный ответ без записи и без цели. Клиент
и сервер используют `isHoneypotFilled`. В CI `tests/e2e/lead-goals.spec.ts`
сопоставляет вызов подменённого счётчика с записью в локальной БД, без Telegram.
Для оценки, подбора и корзины с двумя режимами цены проверяем 390 и 1440 px,
оба варианта согласия на аналитику, отказ в отправке без согласия на обработку
контактов, ошибку в телефоне и повторное нажатие во время отправки.

**Мессенджеры.** `site.channels` (`telegram` — имя, `whatsapp` — номер, `max` — ссылка на профиль) —
`null`, пока владелец не дал настоящие. На карточке блок «Спросить о предмете» с готовым текстом
(`lib/messengers.ts`); у MAX текст не предзаполняется.

**Атрибуция first-touch.** `AttributionCapture` по «Принять все» на своём домене сайта пишет
cookie `reliqua_ft` (90 дней) из снимка страницы входа (UTM, `yclid`/`gclid`, домен
реферера, посадочная); при «Только необходимых» cookie удаляется. Заявки читают её через
`readAttribution()` (`lib/attribution-server.ts`) и пишут в `attribution`;
`insertWithAttribution()` при ошибке, кроме ожидаемого повтора подписки, повторяет вставку без атрибуции — атрибуция
никогда не блокирует заявку. Источник виден в админке и её выгрузках.

**Источник конкретного обращения.** При позднем согласии в пределах одного документа
первый запуск Метрики получает входные UTM и yclid на текущем пути. Срок 30 минут.
Запись из cookie не подмешивается в Метрику. Для корзины отдельно от первого
источника фиксируем свежие `visit_at` и `visit_yclid` при входе с yandex / cpc /
search_items. Перезагрузка, отказ от аналитики и конфликтующие метки исключают
перенос данных прежнего документа. Метка — повод проверить рекламный клик.
Сведения в форме не подтверждают зачёт клика или конверсии рекламной системой.

**Подтверждённое обращение.** Владелец проверяет источник и согласие клиента,
исключает тесты и повторы. В заявке из корзины в статусе «В работе» или «Сделка»
доступно подтверждение в течение 20 суток от входа. На сайте событие
`lead_cart_qualified` не вызывается. Для этой отдельной цели Метрики используется
офлайн-загрузка по yclid. Указываются только идентификатор клика, цель и время
подтверждения. Версионная запись `edit_inquiry` помечает заметку до отправки.
Без подключённого API владелец загружает CSV в Метрику один раз
через «Настройки» → «Загрузка данных» → «Офлайн-конверсии». Копия файла
сохраняет прежнее время. При настроенном токене API Метрики сверяем историю
загрузок, затем отправляем файл по команде владельца. Токен хранить только на сервере.
При неизвестном ответе сверить статус в кабинете. Повторную отправку не запускать.
Приём файла и привязка к визиту проверяются раздельно. Цели формы и подтверждения
считать разными этапами одной заявки. Не суммировать их как двух клиентов.

В карточках заявок из корзины владелец видит текущий режим передачи даже
без готовой к подтверждению заявки. Если настроен токен, кнопка «Проверить
доступ к Метрике» выполняет только чтение одной строки истории загрузок.
Результат не доказывает право на отправку или зачёт конверсии.
Не выводить в интерфейс и журналы токен или содержимое истории.

Подключение доступно только владельцу на рабочем сайте. В отдельном приложении
Яндекса оставляем одно право `metrika:offline_data` и адрес возврата
`https://oauth.yandex.ru/verification_code`. В карточке заявки из корзины
открыть «Подключить Метрику», указать публичный ClientID, перейти по ссылке
и перенести разовый код с экрана Яндекса в ту же сессию. Сервер использует
PKCE S256. Верификатор остаётся в памяти процесса до 10 минут. При смене
версии сайта или истечении времени начать заново. Секрет приложения не нужен.

Перед началом сверяем владельца через локальный Auth на REG.RU. После
обмена кодом проверяем чтение истории загрузок счётчика. В поле
`reliqua_metrica_v1` метаданных владельца сохраняется только зашифрованная
запись с токеном и сроком его действия. Это поле может попадать в сессию
владельца в зашифрованном виде. Содержимому сессии не доверяем. Сервер
читает свежую запись через Auth, сверяет владельца и проверяет тег AES-GCM.
Ключ получаем на сервере через HKDF с отдельным назначением, случайной солью,
идентификатором владельца и номером счётчика. Права берём из профиля БД.
При смене владельца, истечении срока или ротации ключа подключить заново.
Отозвать доступ можно в Яндекс ID. Если задан `METRICA_OFFLINE_TOKEN`, он
имеет приоритет и подключение из интерфейса отключено. Фоновых отправок
при смене токена, открытии карточки или обновлении статуса нет.

Формы требуют согласия на обработку данных. На REG.RU в одном процессе Next.js
`lib/ratelimit.ts` допускает шесть попыток за скользящие 60 секунд по адресу,
который Nginx сам записывает в X-Real-IP. В памяти хранятся HMAC с одноразовым
ключом процесса и время попыток. Перезапуск сбрасывает счётчики. При заполнении
10 000 записей новые адреса используют общую квоту. Запросам без корректного адреса выделена
отдельная общая квота. В обоих случаях предел тот же. Перед запуском нескольких процессов нужен общий счётчик.

**Запись обращений.** Все семь действий после проверки полей вызывают `prepareLead`.
Нужно явное согласие `consent=1`. Для записи и получения сведений о предмете создаётся отдельный
серверный клиент с правами гостя без cookie сотрудника. Политики 0042 дополнительно требуют
подтверждения сервера. В БД хранится только хеш, таблица `internal.intake_config` закрыта от API.
Повторная подписка получает такой же ответ об успехе. Пример локальной настройки содержится
в `supabase/seed.fixtures.sql`. Её значение запрещено в рабочем окружении.
Правила записей проверяют `supabase/tests/database/0042_access.test.sql` и `lead_insert_rules.test.sql`.

**Ловушка для ботов.** Во всех семи публичных формах (предложение, запрос фото, лист ожидания,
подбор, продажа, подписка, корзина) стоит `components/marketing/Honeypot.tsx`: текстовое поле
`extra_info` с подписью «Не заполняйте это поле», `tabIndex={-1}`, `autoComplete="off"`, в обёртке
`aria-hidden`, уведённой за экран стилем (не `display: none` и не `type="hidden"` — их простые боты
пропускают). Первая проверка каждого из семи действий — `honeypotTripped` (`lib/lead-guard.ts`): поле
непустое → обычное состояние успеха, **ничего не пишется, владелец не уведомляется, лимитер не
вызывается**, в журнал одна строка (`scope: "honeypot"`): ложное срабатывание будет видно. Ни
таймера, ни токена нет: страницы кешируются (ISR), метка времени в HTML устарела бы.

**Лиды и логи: только scope и код.** В журнал сервера (`logError`) идёт статический текст и
`{ scope, code }`: `scope` — имя действия или модуля, `code` — код Postgres / PostgREST / HTTP или
`null` (`errorCode` в `lib/log-code.ts`). Ни имени, ни контактов, ни текста заявки, slug, id, ни
`message` / `details` / `hint` ошибки БД (в `details` бывает вся отвергнутая строка); защищает
`tests/unit/lead-logs-pii.test.ts`. Отказ вставки заявки пишет `insertWithAttribution` — одна запись
на заявку, `scope` обязателен (повторная подписка не сбой). Сбой поиска предмета: корзина и лист
ожидания отвечают «Не удалось отправить заявку. Попробуйте ещё раз чуть позже.» и заявку не сохраняют (сбой — в журнал);
«предложение» и «запрос фото» сохраняют заявку без `item_id` и добавляют в текст строку
«Предмет (slug): …», чтобы владелец видел предмет в инбоксе. Тихие места теперь тоже в журнале:
`lib/notify.ts` (Telegram не принял на последней попытке — `scope: "notify"`; без настроенного Telegram
только факт заявки, без текста), `lib/redirects.ts` (`scope: "redirects"`, карта редиректов по-прежнему fail-open).
Без id и путей пишут и общие места: `removeStorageFiles` (`lib/admin/storage.ts`) — scope, код и число
файлов (в пути файла — id предмета или статьи); `instrumentation.ts` (`onRequestError`) — шаблон маршрута
(`routePath`, например `/(admin)/admin/items/[id]/edit`), тип и метод, без адреса запроса, а `QueryError`
второй раз не пишет — его уже записал `lib/queries/result.ts`.

**Резерв из заявки.** `change_inquiry_reservation` сверяет версию заявки и показанные UUID.
Резервирует весь состав одной транзакцией, заявка переходит в работу. «Продано» завершает
полную сделку, ставит статус `won` и оставляет страницы предметов на витрине. «Снять резерв»
возвращает в наличие только фактически занятые позиции. Если в старом обращении привязка
потеряна, карточка просит сверить состав. Активный резерв можно снять и в этом случае.
Подтверждённую продажу по заявке отменяют целиком через `cancel_inquiry_sale`.
Заявка возвращается в работу. Ручная продажа отменяется с подтверждением у самого предмета.
Снимок корзины содержит валюту. Для старых цен без неё есть пометка. Разные валюты не складываем.
Лист ожидания владелец оповещает сам, отфильтровав заявки по типу «Лист ожидания», — автоматики нет.
Выгрузки CSV (заявки, подписчики) доступны только роли `owner`; цен в них нет, из денег — лишь
сумма, предложенная покупателем. Удаление подписчика безвозвратно, журнала удалений нет.

### Изменить или отозвать согласие на cookie

Согласие на аналитические cookie (отдельное от `ConsentCheckbox`) по 152-ФЗ отзывается в
любой момент. Что включает «Принять все» — выше: «Согласие и аналитика», «Атрибуция
first-touch». Любое изменение выбора — событие `reliqua:consent` на `window`, между
вкладками — `storage`; `reachGoal` (`lib/analytics.ts`) без `all` ничего не отправляет.

- **«Настройки cookie»** в нижней строке подвала (`CookieSettingsButton` →
  `openConsentSettings()`) снова открывают тот же баннер и показывают текущий выбор; фокус
  переходит в баннер и после выбора возвращается к кнопке. Сохранённый выбор действует,
  пока посетитель не выберет заново; состояние «настройки открыты» живёт только в памяти —
  новых ключей в хранилище нет.
- **Отзыв** (`all` → `necessary`): `AttributionCapture` сразу удаляет `reliqua_ft`,
  `Analytics` — куки и ключи хранилища счётчиков (`_ym*`, `_ga*`, `_gid`; на всех родительских
  доменах, и при каждой загрузке с «Только необходимыми» — `lib/analytics-cookies.ts`); если
  счётчики уже загружены в документе, `Analytics` перезагружает страницу (`lib/reload.ts`:
  `next/script` не выгружает загруженный скрипт), и следующая загрузка идёт без аналитики.
  Отзыв в другой вкладке срабатывает так же. Цена — несохранённый ввод на странице
  пропадает: загруженный счётчик (вебвизор) иначе не остановить. Обратный переход на
  «Принять все» включает аналитику без перезагрузки.

## 10. Админка

Профиль → «Безопасность» (`/admin/security`) позволяет подключить личное приложение TOTP.
На телефоне профиль находится в меню «Ещё». Перед подключением обеспечьте возможность
восстановить доступ к приложению. Не сохраняйте коды и QR в журнале, переписке или снимках.
До подтверждения первого кода сохраняется вход по паролю. Далее нужен код на `/login/verify`,
включая ранее открытые сеансы уровня AAL1. Проверка роли выполняется после проверки сеанса.
В SQL действуют `is_admin()` и политика видимости профиля (0042). Ввод кода не повышает роль.

В «Галерее» есть пункт «Витрина», на телефоне он находится в меню «Ещё». Владелец и менеджер выбирают предмет в наличии с фотографиями. Отметка `items.is_featured` поднимает кандидата в списке выбора. На главную попадает только выбор, сохранённый в «Витрине». Подписи и каждая обложка сохраняются со своей проверкой `updated_at`. При конфликте обновить страницу и сверить изменения. Резерв или продажа временно исключают предмет из показа без потери настроек. Сброс выбора сохраняют явно. Настройки не изменяют цену, статус и порядок фото каталога.

В каталоге `getAdminCatalog` берёт число предметов выбранного статуса из итога
списка. Фильтры «Без фото» и «Без размеров» исключают проданные и архивные
предметы. Для них счётчики равны нулю. Число ссылок на источник включает
марки, фабрики, надписи и термины словаря согласно миграции 0032.

`/admin`, доступ — по ролям `owner` и `manager` в `profiles` (`is_admin()`), гейт в `proxy.ts`.
Выгрузки CSV и удаление подписчика — только `owner` (`ensureOwner`, политика 0026). Роли меняет только
`owner` (0029): менеджер не повышает себя, не выдаёт и не снимает роли, не удаляет профили; свою роль не
меняет никто, последнего владельца не понизить и не удалить. Экрана ролей в админке нет — роли ставятся
отдельным согласованным SQL-запросом в PostgreSQL на REG.RU. Триггер действует и там.

- **Доступ (C-15).** `getAdminGate` (`lib/supabase/auth.ts`, React `cache` — один ответ на запрос)
  различает пять исходов, включая ожидание второго фактора. Остальные варианты — админ, нет сессии — вход с запрошенной страницей и её фильтрами в `next`
  (путь с query даёт proxy.ts заголовком `x-admin-path`, значение от клиента затирается); вошёл без
  роли — экран «У этой учётной записи нет доступа к админке» с почтой и «Выйти» (после выхода `next`
  ведёт на ту же страницу), без меню; Auth или БД не ответили — «Не удалось загрузить данные» с
  «Повторить», а не форма входа (proxy при сбое Auth тоже не уводит на вход). **Страница рендерится
  параллельно с layout, и всё, что она отрисовала, уходит в RSC-ответ, даже если layout её не показал**:
  поэтому первая строка каждой страницы админки — `if (!(await adminPageGuard())) return null;`, до любого
  чтения данных (юнит-тест проверяет все `page.tsx`; e2e — сырой HTML и RSC страниц под viewer).
  Без роли и при сбое все страницы отвечают одинаково — 200 с экраном layout.
- **404 админки (C-16)** — `admin/not-found.tsx` внутри layout (меню на месте): устаревший id предмета или
  статьи и неизвестный адрес под /admin (`admin/[...missing]`) — «Запись не найдена».
- **Вкладки и индекс (C-19).** У каждой страницы свой `<title>` по шаблону «%s — админка RELIQUA»
  (дашборд и 404 — `absolute`: шаблон layout не действует на страницу того же сегмента); robots
  `noindex, nofollow`. Счётчики админка и вход по-прежнему не монтируют (`AnalyticsGuard`).
- **Открытые заявки.** Обзор показывает до четырёх заявок, сначала новые, следом в работе.
  При наличии связанного снимка показываем предмет целиком. Подбор без предмета обозначен лупой.
  Номер виден в обзоре, списке, карточке и последнем столбце CSV. Для поиска можно ввести `№ 12`.
  Связи и ссылки остаются по UUID. В номерах допустимы пропуски, порядок старых номеров
  зависит от заполнения при миграции. Сортировать по времени создания.
- **Интересанты.** Владелец и менеджер могут открыть `/admin/interests` из меню, редактора
  предмета или заявки. Сохраняем имя и один контакт (телефон, email или @имя в Telegram).
  «Ещё предмет» копирует имя и контакт, у каждой пары свои заметка, статус и дата.
  Контакт для поиска передаётся в теле запроса. В URL допустимы UUID предмета и заявки.
  По Москве в «Связаться» попадают записи на сегодня и все просроченные. Считаем записи
  по предметам. Закрытие снимает напоминание, при повторном интересе открываем ту же запись.
  Для изменения и удаления требуется исходная версия. Удалять может только владелец.
  Связанные записи защищают предмет от удаления. Снятие связи с удалённой заявкой сохраняет контакт.
  Запись интереса не создаёт заявку, резерв, продажу, подписку или автоматическое сообщение.
  Посещения и просмотры витрины остаются в Метрике.
- **Телефон и доступность (C-06–C-09).** Внизу «Обзор», «Предметы», добавление, «Заявки»
  и «Ещё». На компьютере 13 разделов в боковой навигации. У полей, значков и действий
  с фотографиями есть доступные имена. На входе и в админке проверяем навигацию с клавиатуры,
  axe, заголовки и noindex. Каталог сохраняет режим сетки или списка, поиск, сортировку и
  фильтры при возврате из редактора. Новый предмет сначала получает UUID в черновике.
  Для списков фабрик, марок, надписей, словаря, журнала и подписчиков используем
  `AdminRecordTable`. На узком экране подписи берутся из заголовков таблицы. В тестах
  проверяем ширину ячеек и их контейнера, в том числе при увеличении текста на 25%.
- **Подтверждения (C-10).** Публикация, удаление, смена доступности при продаже и отмена
  продажи требуют подтверждения. Состав и версия проверяются повторно в БД под блокировкой.
  Карточку записывает `save_item`, быстрый статус меняет `set_item_status`. Фотографии и
  марки сохраняются отдельно. Для замены марок `set_item_marks` проверяет прежний набор.
- **Без `loading.tsx`.** Suspense-граница над страницами админки (`loading.tsx` любого уровня)
  вешала обновление после server action / `router.refresh()`: React 19.2.4 теряет «пинг»
  перехода, приостановленного внутри уже показанной границы, и страница (новое фото, снятый
  резерв, переход после «Создать») не менялась до следующего клика. Индикатор перехода —
  `useLinkStatus` в `AdminNav`; юнит-тест `page-spinner.test.ts` не даёт вернуть `loading.tsx`. На телефоне
  проверять ширину страницы и доступ к кнопкам над нижним меню.
- **Сбой чтения — не «пусто».** Чтения админки (`lib/queries/admin*.ts`) идут через `lib/queries/result.ts`,
  как витрина (§8): упавший запрос — `QueryError` (одна запись в лог) и экран `admin/error.tsx`
  «Не удалось загрузить данные» с кнопкой «Повторить», меню на месте; «строки нет» — 404, страница за концом
  списка (PGRST103) — пустая. Иначе форма предмета без справочников при сохранении снимала бы с предмета
  классификацию. Исключение — предметы заявок (RPC `admin_inbox_items`): при сбое инбокс виден, над
  списком баннер, резерв у заявок без кнопок. Списки страниц сортируются с последним ключом `id`.
- **Формы не теряют ввод.** Формы с полями в админке не отправляются через `<form action>`: после action
  React 19 сам вызывает `form.reset()`, а сброс возвращает `<select>` к значению на момент монтирования
  (повторное «Сохранить» записывало старый статус и раздел) и стирает ввод после ошибки. Формы
  отправляются через `onSubmit` + `startTransition`; после ошибки на месте всё введённое, после успеха
  форма монтируется заново и показывает ровно сохранённое: предмет — по `key={updated_at}` (фото
  `updated_at` предмета не меняют), статья — по ключу из своих полей и счётчика удачных сохранений
  (обложка меняет `updated_at` статьи, и ключ по нему стёр бы несохранённый ввод; счётчик растёт, когда
  приходит строка с новым `updated_at`, — и очищенный адрес, оставшийся в БД прежним, снова виден),
  строка справочника — по ключу из всей строки (раскрыта ли запись — состояние над ключом, а пока идёт
  сохранение, запись закрыта для действий: панель не захлопывается под рукой). Между ответом «ok» и
  приходом сохранённой строки форма предмета и статьи закрыта для ввода (`fieldset disabled`,
  «Сохранение…»), а «Сохранено» появляется вместе со строкой и получает фокус: набранное в этом окне стёр
  бы перемонтаж. Не пришла за 8 с (`SAVED_ROW_TIMEOUT_MS`, связь пропала) — форма снова открыта, сообщение
  «Сохранено. Обновите страницу, чтобы увидеть данные из базы.».
  Проверки по нескольким полям («Год от» ≤ «Год до», цена при «по запросу») идут вместе с ошибками
  других полей (`when` в `refine`). Ошибки проверки — у самих полей (`fieldErrors` в
  `ActionState`, `aria-invalid`), фокус — на первое поле с ошибкой.
- **Адрес (slug) — одно правило** (`lib/validation/slug.ts`) для предметов, справочников и статей журнала:
  `^[a-z0-9]+(?:-[a-z0-9]+)*$`, не длиннее 100. Введённое владельцем нормализуется (кириллица — транслитом,
  пробелы, «/», «..» и знаки — дефис: «Ваза Мейсен» → `vaza-meisen`); пусто — из названия (длинное режется
  по слову; у статьи при правке остаётся прежний); не вышло — ошибка «Адрес (slug): только латинские
  буквы, цифры и дефисы».
- **Числа предмета** (`lib/validation/item.ts`): размеры — целые 1…100 000 мм, вес — 1…10 000 000 г, годы —
  1…текущий, «Год от» ≤ «Год до», цена — 0,01…9 999 999 999 (numeric(12,2)). Нарушение CHECK (23514)
  разбирается по имени ограничения: текст про цену «по запросу» — только для
  `items_price_on_request_hides_price`, ограничения адреса (`slug_redirects_*`, `*_slug_*`) — «Проверьте поля:
  адрес (slug)…», неизвестное —
  «Проверьте поля» и запись в журнал (`itemSaveError` в `lib/admin/errors.ts`).
- **Ошибки действий.** PostgREST не считает ошибкой update / delete, не задевший ни одной строки (RLS,
  устаревший id), поэтому действие по одной строке просит точный счёт (`{ count: "exact" }` или
  `.select()`) и при нуле отвечает «… не найден(а) — обновите страницу.», без ревалидации; id из клиента
  проверяет `isUuid`. Чтение, от которого зависит действие (резерв перед «Сделкой», число фото,
  строка перед удалением), при сбое останавливает действие. Владелец видит настоящую причину:
  занятый адрес, «Проверьте поля» (классы SQLSTATE 22/23) или «сбой сервера»; формы показывают
  «Сохранено» только по `ok`, вход различает неверный пароль, лимит попыток и недоступный сервер.
  Неожиданные сбои — в журнал только `{ scope, code }` (`errorCode`); ожидаемые исходы (23505,
  23503, 23514, 42501, P0002, PGRST116, RQ001–RQ004, «строки нет») — нет: список один,
  `isExpectedFailure` в `lib/admin/errors.ts`. `getAdminUser` по-прежнему закрыт при любом сбое, но
  сеть и 5xx Auth и сбой чтения профиля пишет в журнал; не прочитанные для ревалидации предметы
  сбрасываются по шаблонам с route group (`revalidateItems`).
- **Предметы** — постранично по 50; CRUD, загрузка и переупорядочивание фото, alt-тексты, быстрая
  смена статуса, поиск и миниатюры в списке (`object-contain` на `bg-surface`). Фото сжимаются в
  браузере (≤ 2560 px по длинной стороне, WebP 0,85, без кадрирования, до 25 МБ), у каждого есть
  размытое превью; обложка — первое фото.
  Сохранение — одна транзакция (`save_item`). Удаляются только черновики, ни разу
  не публиковавшиеся (`deleteDraftItem`, вместе с файлами в Storage); опубликованное
  уходит в статус «Архив», страница редактирования это объясняет. Фильтры списка — с «Архивом» (C-12). «Открыть на сайте ↗» — только у предмета
  в наличии, в резерве или проданного и у опубликованной статьи (`lib/admin/public-page.ts`).
  «Удалить» у фото убирает строку, выравнивает порядок и затем удаляет файл из Storage — файл
  больше не открывается по прямой ссылке, а копия в CDN сайта (`/media`) перестаёт отдаваться в течение суток. Если файл удалить не удалось, админка так и говорит
  («Фото снято с предмета, но файл…»), сбой — в логе; так же проверяются удаление файлов черновика
  и старой обложки статьи. Файл, загруженный, но не принятый действием, удаляется сразу.
  Описание состояния (многострочное) видно на витрине в блоке «Состояние».
- **Журнал** (`/admin/journal`) — черновик / публикация (`published_at`), превью как на сайте
  (`RichText`), обложка без обрезки в `journal/<id>/`, ревалидация и IndexNow; удаления статей нет —
  их снимают с публикации.
- **Справочники** (`/admin/taxonomy`) — категории, эпохи, мастера, материалы,
  техники: название, slug, порядок, SEO-поля и тексты лендингов; у мастеров — поля бренда; у разделов —
  «Показывать на витрине» (`categories.is_visible`). Новая запись — последней по порядку; новый раздел —
  скрытым, если владелец не отметил «Сразу показывать на витрине» (C-11): пустая плитка не появляется на
  главной и в подвале. Создание мастера ревалидирует `/brands` и главную (C-14). Используемую запись
  удалить нельзя: триггер БД отказывает (`23503`), админка пишет, сколько предметов её используют, называет
  до пяти из них ссылками на редактирование (и архивные — C-12) и просит сначала выбрать им другое значение;
  неиспользуемая удаляется, витрина (лендинг, каталог, карта сайта, главная, `/brands`) ревалидируется.
  Поле добавления — с видимой подписью «Новое значение», у полей названия записей — свои имена
  («Название: <запись>»). Повтор названия при добавлении — «Такое значение уже есть: «…»» (поля адреса в
  форме добавления нет);
  отказ RLS (42501) — «нет прав», а не «сбой сервера». Смена адреса предмета сбрасывает и старую карточку,
  и лендинги раздела, эпохи и мастера, откуда он ушёл (C-13).
- **Отзывы** (`/admin/testimonials`) — создание (после удачного — «Добавлено»), правка, удаление; поля
  источника, ссылки на источник и «проверен» (§2.7).
- **Заявки** — по 30 на странице, фильтры по статусу, типу, периоду и предмету.
  Поиск контактов передаётся через POST. В URL остаётся временный идентификатор.
  CSV владельца учитывает текущие фильтры. На телефоне карточка открывается отдельно,
  возврат сохраняет выборку. Заметки и статусы записываются с проверкой версии через
  `edit_inquiry`. При активном резерве нужны действия из карточки (§9). Автоматическая отмена
  продажи доступна только при подтверждённой связи с текущей сделкой.
- **Подписчики** (`/admin/subscribers`) — список, удаление (отзыв согласия), CSV (только `owner`).
- **Справочник марок** (`/admin/marks`, `/admin/factories`, `/admin/clues`, `/admin/sources`; правила витрины — §8).
  Марки — список с фильтрами (фабрика, страна, статус, достоверность), по 50; форма марки
  (надпись, перевод, транслит, тип, цвета, мотивы, годы, достоверность, тексты разделов, SEO), источники с местом в
  источнике и тем, что они подтверждают, фото с атрибуцией (Commons — автор и лицензия обязательны; фото не
  обрезается, путь `marks/<id>/`; «Импортировать с Commons» — по ссылке на файл: сервер сайта сам берёт автора,
  лицензию и страницу файла из API Commons, скачивает снимок до 1920 px только с upload.wikimedia.org и отказывает
  несвободным лицензиям — NC, ND, GFDL — и файлам без автора; `importCommonsImage`, `lib/reference/commons.ts`;
  «Рисунок из старой книги» — автор с книгой, годом и страницей, лицензия и ссылка на скан, на витрине подпись
  «Рисунок: …, скан книги»), датирующие надписи, приватные заметки (видит только админ). Статус: черновик →
  «На проверку» → «Проверено и опубликовать» (ставит `verified_at` / `verified_by`); над кнопками — почему марка
  будет закрыта от поисковиков (`indexReasons`). Опубликованную марку и надпись не удалить — сначала снять с
  публикации. Фабрики — справочные поля (вид, оригинальное имя, страна, город, годы, «показывать в галерее»,
  статус справочника), история (RichText), владельцы и преемники, источники; из справочника мастеров — ссылка
  «Справочник →». Источник, который используется, не удаляется (админка пишет число ссылок); фабрику с марками
  удалить нельзя. У предмета — секция «Марки и клейма» и флажок «фото клейма» у фото. Ссылки «Открыть на сайте ↗»
  в админке — `prefetch={false}`: предзагрузка пересобирала публичную страницу одновременно со снятием с
  публикации, и в кеше оставалась прежняя версия (тест-страж `admin-public-link-prefetch.test.ts`).
- **Словарь** (`/admin/glossary`) — список с отметкой «индексируется / закрыт», форма термина (краткое
  определение, текст, материал и техника каталога, SEO), «Проверено и опубликовать», источники общим
  `SourceLinks`. Опубликованный термин не удалить — сначала снять с публикации.

Изменения ревалидируют затронутые страницы витрины.

## 11. Переменные окружения

Для серверных форм с 0.36.0 нужен `RELIQUA_INTAKE_KEY` из 32 случайных байтов (64 строчных hex-символа).
Не передавать браузеру и не записывать в Git. Серверный выпуск проверяет формат и клиентские файлы.
Смена значения требует синхронного обновления хеша в БД. На локальном стенде с фикстурами оставить переменную незаданной.

На REG.RU для витрины задаём `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SITE_URL`
равными `https://reliqua.ru`, а `NEXT_PUBLIC_SUPABASE_ANON_KEY` берём из новой установки.
В Git в `.env.production` оставляем только канонический URL. Секреты и параметры
интеграций держим на сервере. Только для рабочего выпуска задаём
`RELIQUA_ENV=production`. Это включает ограничитель форм и разрешает IndexNow
на основном домене при наличии `INDEXNOW_KEY`. Сборка и публикация описаны
в [инструкции REG.RU](docs/plans/2026-12-16-reg-ru.md).

Опциональные (без них фича молча выключена): `TELEGRAM_BOT_TOKEN`,
`TELEGRAM_CHAT_ID`, `NEXT_PUBLIC_YANDEX_METRICA_ID`, `NEXT_PUBLIC_GA_ID`,
`NEXT_PUBLIC_YANDEX_VERIFICATION`, `NEXT_PUBLIC_GOOGLE_VERIFICATION`,
`INDEXNOW_KEY` (ключ публичный по протоколу IndexNow, без него пинг выключен).

Ошибки сервера записываются в журнал процесса. Ключ `SUPABASE_SERVICE_ROLE_KEY`
нужен только отдельным скриптам для изображений. Приложение его не читает.

Номер Метрики подставляется на сервере. `NEXT_PUBLIC_ANALYTICS_OFF=1`
отключает Метрику, GA и cookie источника визита. Условия согласия см. в §9.
Основной адрес `https://reliqua.ru`. Веб-сервер перенаправляет www с кодом 308,
сохраняя путь и параметры. Vercel приостановлен. В CI для Playwright используется
`NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4187`.
`NEXT_PUBLIC_GA_ID` задавать только после решения юриста: GA — трансграничная передача
персональных данных (ст. 12 152-ФЗ).

`NEXT_PUBLIC_SUPABASE_STORAGE_URL` задаёт отдельный адрес хранилища для локальной
разработки. Оставляй его пустым или используй локальный Storage. Для E2E оставляй
пустым, чтобы загрузки и проверка фото относились к одному тестовому стеку.
Не включай `E2E_ALLOW_REMOTE`. И приложение, и собственный Supabase доступны
на рабочем домене, поэтому проверки только суффикса `.supabase.co` недостаточно.

Без env приложение собирается и работает: запросы деградируют в пустые
результаты (`isSupabaseConfigured`), каталог показывает пустое состояние.
С env упавший запрос витрины — исключение, а не пустой результат (§8).
Шаблон — `.env.example`.

## 12. Команды

Запускай из корня проекта с Node из `.nvmrc`. В примерах ниже `pnpm` означает
`corepack pnpm` из `packageManager`. Перед запуском проверь режимы разработки
и сборки через `node scripts/codex-status.mjs`. [Установка и команды CI](docs/CODEX.md).

```
pnpm dev              разработка
pnpm build            сборка + проверка типов
pnpm start            прод-сервер
pnpm lint             ESLint
pnpm test             юнит-тесты (Vitest)
pnpm test:e2e         E2E и визуальные (Playwright)
pnpm test:e2e:update  перегенерировать визуальные снимки
pnpm test:all         всё сразу
pnpm check:launch     проверка готовности к запуску: падает, пока в lib/site.ts есть
                      заглушки, реквизиты — заглушка или ИНН/ОГРН не по формату (`isLegalStub`),
                      не задана почта (site.email + emailHref «mailto:…»)
                      и NEXT_PUBLIC_SITE_URL — не https://reliqua.ru (сверяется хост)
node scripts/generate-icons.mjs
                      иконки из app/icon.svg: app/favicon.ico (16/32/48, PNG RGBA внутри),
                      app/icon.png 512, app/apple-icon.png 180 (без прозрачности), public/icon-192.png;
                      «R» набрана системным serif — растр зависит от шрифтов машины, перегенерировать
                      осознанно и смотреть результат
node --env-file=.env.local scripts/backfill-blur.mjs [--dry-run] [--limit=N]
                      размытые превью для старых фото; запись в удалённую БД —
                      только с --confirm-host=<хост>
SUPABASE_SERVICE_ROLE_KEY=… node --env-file=.env.local scripts/cleanup-orphan-images.mjs \
  [--delete --confirm-host=<хост>]
                      файлы-сироты в items/ и journal/ (на них не ссылается item_images,
                      journal_posts или collections.cover_path); по умолчанию только отчёт
                      (число, размер); удаление — с --delete и совпадающим --confirm-host (и
                      локально); файлы моложе суток не трогает; страницы читает до пустой и сверяет
                      число путей с Content-Range; не удаляет ничего при пустом или неполном наборе
                      путей, сбое запроса или используемом пути без файла в bucket
node scripts/build-reference-content.mjs [--check]
                      контент справочника и словаря: проверка supabase/content/**/*.json и сборка
                      supabase/content/build/reference-content.sql и glossary-content.sql (только вставки
                      со статусом review). --check выполняет только проверку. Импорт сначала
                      проверяй локально. Для рабочей БД см. §6.
pnpm fixtures:dump    обновить supabase/seed.test.sql (читает .env.local,
                      только публичные данные через anon-ключ)
supabase start        локальный стек Docker с обработкой изображений
supabase db reset     только для пересоздания одноразовой локальной базы с потерей её данных
supabase test db      pgTAP-тесты из supabase/tests/database
```

Playwright запускает сценарии по очереди. У локального стенда один тестовый
владелец. Проверка выхода в админке завершает все сеансы этой учётной записи.
Параллельность возвращать после изоляции учётных записей или проверки выхода.

`corepack pnpm test:e2e` идёт **только против локального стека**. Playwright
ждёт открытия локального порта. Перед первым переходом `tests/e2e/global-setup.ts`
проверяет адреса API и Storage в окружении и в `required-server-files.json`.
Сборкам без обеих отметок `RELIQUA_BUILD_API` и `RELIQUA_BUILD_STORAGE`
нужна пересборка. Старый флаг `E2E_ALLOW_REMOTE` больше не даёт исключений.

Флаги и фильтры Playwright передаются через `pnpm exec playwright test …`
(например `--trace off`, `-g "название"`, `--update-snapshots`).

Перед коммитом заметных изменений: `pnpm lint` и `pnpm build`. При правках
вёрстки — `pnpm test:e2e`, снимки обновлять осознанно. Допуск снимков — 2 % пикселей
(`maxDiffPixelRatio`), картинки замаскированы: смена данных (счётчики, фасеты) в него
укладывается, и тест остаётся зелёным. Поэтому после смены `seed.test.sql` перегенерировать
все снимки — `pnpm exec playwright test --update-snapshots=all` (`pnpm test:e2e:update`
перезаписывает только упавшие) — и смотреть, что изменилось.

E2E-фикстуры не привязаны к демо-слагам из `seed.sql`: предмет для проверок
берётся первым из каталога, см. `tests/e2e/helpers.ts`. CI (`.github/workflows/ci.yml`)
поднимает локальный Supabase, гоняет `supabase test db` и e2e — боевая БД не задействована.
Снимки для ручной проверки (главная, каталог и предмет на 390/1440 px, корзина на 320/390 px)
и трассировки ошибок сохраняются из `test-results/` в артефакт `playwright-results` на 7 дней.
Это не сравнение с пиксельными baseline: существующие визуальные тесты запускаются отдельно.

## 13. Настройка БД с нуля

### Локальная разработка

Следуй [инструкции Codex](docs/CODEX.md#локальная-база-и-браузерные-тесты)
и [CI](.github/workflows/ci.yml). Локальный стек использует `supabase/config.jsonc`,
миграции и тестовые данные. В нём создаётся bucket `item-images`, включена
обработка изображений, публичная регистрация отключена. Учетные записи
для тестов описаны в `supabase/seed.fixtures.sql`. Сами снимки из рабочего
Storage сиды не загружают. Используй локальные фикстуры.

### Сервер галереи

Для восстановления используй [комплект REG.RU](docs/RECOVERY.md).
Структура из Git и тестовые сиды не содержат полных данных и фотографий.
Проверь роли, политики, Auth, файлы и последовательности в изолированной копии.
Админка ревалидирует страницы самостоятельно. Для правок в обход админки
учитывай обновление кеша. Поддерживаемый вебхук `POST /api/revalidate`
проверяет `x-revalidate-secret`, если интеграция настроена.

## 14. Известные хвосты

- Таблицы `collections` и `collection_items` остались в БД после удаления кода
  подборок (0.10.0). Дропать миграцией — по решению владельца.
- `corepack pnpm check:launch` проверяет формат публичной почты и ссылку.
  Получение писем и адрес для служебных уведомлений проверяются отдельно.
- Аналитика работает только на reliqua.ru и только после «Принять все» (§9); на `*.vercel.app` и
  `localhost` Метрика, Вебвизор и `reliqua_ft` выключены.
- Данные о недостающих превью и файлах без ссылок в старом Storage относились к
  прежнему снимку. Для нового аудита сравни текущие ссылки и объекты на REG.RU.
  Удаление и дозаполнение выполняются отдельно после проверки копии и объёма изменений.
- Онлайн-оплаты нет и не планируется (решение владельца, 2026-12-06): витрина работает через заявки.
- Номер миграции 0008 пропущен.
- Домен привязан. Права подтверждены в Яндекс Вебмастере и Google Search Console.
  Сохранить `NEXT_PUBLIC_YANDEX_VERIFICATION` и `NEXT_PUBLIC_GOOGLE_VERIFICATION`.
  Google обработал карту. В Яндексе ещё проверить обработку карты из robots.txt.
- Проверить получение заявок и отражение целей в отчётах. До подключения рабочих
  уведомлений проверить состав передаваемых данных, локализацию и порядок передачи
  третьим лицам. Для Google Analytics потребуется отдельно обновить политику (§11).
- Каналы мессенджеров (`site.channels`) — `null`; владелец выбирает набор и даёт данные.
- Проверить заполнение мастеров и эпох по актуальным данным. Индексация страниц
  зависит от наличия предметов (§8). Состав меню и навигацию сверять с
  [текущими критериями](docs/plans/2026-12-13-codex-handoff.md).
- Решения владельца по дизайн-ревью фазы 3 (`task-11-report.md`, «Пункты для владельца»):
  1. ✅ 0.24.0: на главной одна форма подписки, подвал ведёт к ней;
  2. тезисы-гарантии трижды (полоса, плитки, значки) — решить, где нужны;
  3. реквизиты-заглушки в подвале (известный хвост, `check:launch`) — строка скрыта, пока реквизиты
     не настоящие (`isLegalStub`);
  4. подзаголовок предмета дублирует раздел («Фарфор» / «Фарфор») — заполнить `subtitle_ru`;
  5. подзаголовки статей («Проба.») выделить `**…**` или `##`;
  6. Кнопка избранного перенесена в строку подписи. Старый вариант поверх фото удалён в 0.33.1.
  7. бронзовые надписи: `.eyebrow` перебивает `text-accent` — включить бронзу или убрать мёртвые классы;
  8. знак ₽ в Reliqua Display отсутствует — при числовых ценах выводить валюту Manrope.
- До выдачи роли `manager` проверить применение 0036–0040 и права в целевой базе.
  Прямую запись в `item_reservations` для `authenticated` закрывает 0036.
- Последнего владельца нельзя удалить и понизить (0029) — в том числе удалить его пользователя в Auth: сначала
  назначить второго владельца.
- Снятая с публикации статья, у которой раньше менялся адрес: старый адрес отвечает 308 на новый, а тот — 404
  (C-20 полного теста); решить — триггер в БД или правило в приложении.
- Справочник марок: `/marki` нет в карте 308 (`REDIRECTABLE`) — смена адреса марки или надписи старый адрес
  не переадресует; ограничение `makers_reference_slug_reserved` админка показывает общим текстом про адрес;
  удаление мастера в справочниках не сбрасывает `/marki`; списки вариантов в формах справочника читаются
  без постраничного чтения (на сотнях источников это станет заметно).
- Словарь: в БД не запрещено удалять опубликованный термин (у марок и надписей запрет — только в админке, так же
  у словаря), а `/slovar` нет в карте 308 — смена адреса термина ведёт старый адрес на 404. Решить вместе с
  тем же хвостом справочника марок.
- Волна 2 справочника (0.21.0): 15 фабрик России, Украины и Латвии, 128 марок, опубликованы 2026-12-08 без построчной
  проверки владельцем. У 49 марок достоверность низкая (годы — по справочникам коллекционеров), у советских марок
  Коростеня, Полонного, Вербилок и Риги годы опираются на один-два вторичных сайта; расхождения — в «Примечаниях» и
  приватных заметках марок. Изображений у марок волны 2 нет: кандидаты — таблицы Селиванова (1903, 1904) для
  дореволюционных марок, номера листов — в отчётах сборщиков (запись 0.21.0).
- Контент справочника (план 3) и словаря (58 терминов) опубликован 2026-12-08 по поручению владельца (0.20.2)
  без построчной проверки: сомнительные места (слабые источники, расхождения дат) перечислены в отчётах планов 3 и 4
  и в приватных заметках марок — владелец сверяет их и правит или снимает с публикации в админке.
  Изображения марок: 18 фото с Commons у 14 марок (0.20.3–0.20.4) и 29 рисунков из книг в общественном достоянии
  (Чаффер, Бёртон и Хобсон, Грессе, Селиванов) у 22 марок (0.20.7), ещё 5 рисунков у 4 марок (Селиванов 1904,
  Доэнгес 1921; 0.20.8) — всего у 40 марок из 53. Без изображения 13 (список — в записи 0.20.8): современные марки,
  советские марки ГФЗ и варианты, которых в старых книгах нет или они не опознаются однозначно; им нужны свои фото клейм с предметов через админку марки. Новые снимки с Commons владелец
  добавляет сам кнопкой «Импортировать с Commons» в админке марки (0.20.5) — Edge Function для этого больше не нужна.
- До 0036 текущая продажа не связана однозначно с последним резервом. До сверки
  таких сделок возврат заблокирован. В новых заявках отмена учитывает конкретный резерв.
- MCP Supabase относится к прежнему облаку. Для изменений схемы на VPS см. §6.
  Локальный `supabase db push` для рабочей базы не использовать.

## 15. Дорожная карта

Конверсия — заявки. Очередь работ и ограничения хранятся в
[сводке](docs/WORKSTATE.md), критерии — в [указателе планов](docs/plans/README.md).
Ниже — исторические этапы разработки.

0. ✅ Фундамент
1. ✅ Каталог + SEO
2. ✅ Поиск (предметы и журнал)
3. ✅ Админка (Auth, CRUD, фото, статусы, справочники)
4. ✅ Заявки → `inquiries` + Telegram; корзина-лайт
5. ✅ Скиллы и проектные агенты, позиционирование «витрина» (0.12.0)
6. ✅ Безопасность данных: тесты на
   локальном Supabase, архив вместо удаления, редиректы slug, транзакционное сохранение,
   цена «по запросу» не утекает (0.13.0)
7. ✅ Запуск на reliqua.ru — код: ревалидация, IndexNow, robots/Clean-param, честные отзывы,
   аналитика по согласию, цели и атрибуция заявок, лист ожидания (0.14.0). Осталось владельцу:
   рабочая почта, проверка документов, обработки данных и получения обращений (§14)
8. ✅ Витрина уровня топ-галерей: лайтбокс, состояние, липкая «Приобрести», мессенджеры,
   «поделиться», локальные шрифты, дизайн-ревью и аудит доступности (0.15.0)
9. ✅ Админка владельца: журнал, подписчики, мастера, пагинация, фото, заявка → резерв (0.16.0)

## 16. Скиллы и агенты: что брать под задачу

Каталог проектных инструментов находится в [`.claude/skills/README.md`](.claude/skills/README.md).
Профили агентов — в `.claude/agents/`. В новой сессии проверяй, что доступно
в выбранной среде. Таблица служит справочником и не требует установки
дополнительных инструментов или запуска агентов.

| Задача | Скилл / агент |
|---|---|
| Новая фича или правка витрины | `brainstorming` → `writing-plans` → `subagent-driven-development` |
| Баг, падение, странное поведение | `systematic-debugging` |
| Миграция, RPC, RLS, триггер | агент `supabase-migrator` + `supabase-postgres-best-practices`; ревью — `ecc:database-reviewer` |
| Вёрстка, компоненты, React | `react-best-practices`, `web-design-guidelines`; доступность — `ecc:a11y-architect` |
| Дизайн-ревью экранов | `design:design-critique` по скриншотам (десктоп + мобильный) |
| SEO, Яндекс Вебмастер, разметка | агент `seo-ru`; разметка — `searchfit-seo:schema-markup` |
| Директ, объявления, стоимость заявок | [reliqua-direct](.claude/skills/reliqua-direct/SKILL.md) и [отчёты только для чтения](.claude/skills/reliqua-direct/references/reports.md) |
| Формы и воронка заявок | агент `lead-funnel-qa` (только локальный Supabase) |
| Безопасность (server actions, RLS, формы) | `vibesec`, `security-threat-model`, `ecc:security-reviewer` |
| Перед коммитом / мержем | агент `reliqua-guardian` + `verification-before-completion` + `finishing-a-development-branch` |
| Красный CI / замечания в PR | `gh-fix-ci` / `gh-address-comments` |
| Что дописать в этот файл | `review-claudemd` |

Агенты проекта:

- **`reliqua-guardian`** — ревью диффа против правил §2 (фото не обрезаем, проданное не удаляем, нет
  выдуманных фактов, нет обещаний доставки, цена «по запросу» не утекает, нет слова «магазин»). Только докладывает.
- **`supabase-migrator`** — миграции RLS-first + pgTAP, обновление `types/database.ts` и §5–§6.
  Боевую БД не трогает.
- **`seo-ru`** — Яндекс и Google: canonical, robots/Clean-param, IndexNow, sitemap, JSON-LD.
- **`lead-funnel-qa`** — Playwright + axe по всем точкам входа заявок; отказывается работать против боевой БД.

---

## История версий

Версии проставлены ретроспективно по вехам разработки и не соответствуют
git-тегам. Номер в `package.json` совпадает с последней записью здесь.

### [0.49.2] — 2026-12-30 · от 5ce02ca

В определителе, на шкале и в вопросах о фабрике годы производства
ограничивают подбор по неполной датировке. Пометка приблизительности
доступна и в выдаче. Прорисовки из внешних коллекций обозначены как рисунки.
Добавлен мотив «Солнце». Необходима миграция 0043, совместимая с 0.49.1.
Редакционные исправления в рабочей базе выполняются отдельно.

### [0.49.1] — 2026-12-30 · от 39c379a

При возврате из карточки к выбранной букве восстанавливаются страница
указателя и позиция в списке. В браузерном тесте проверяем и адрес, и
содержимое словаря после возврата.

### [0.49.0] — 2026-12-30 · от 29de6ec

Согласованы шкала и сравнение клейм. Добавлены подписи миниатюр,
возврат к выбранной позиции, удобный алфавит на телефоне. Уточнены
заголовки, периоды, страницы стран и индексация пяти историй с источниками.
Новые направления остаются в разработке.

### [0.48.1] — 2026-12-30 · от cc5fdc4

В мобильных указателях мануфактур, надписей и терминов список занимает
всю ширину. Для главных иллюстраций термина и мануфактуры зарезервировано
место до загрузки фото.

### [0.48.0] — 2026-12-30 · от 4335548

Внутренние страницы «Коллекционеру» приведены к 15 утверждённым макетам.
Появились компактная навигация, галерея клейма, выбор века, поиск по
надписям и оглавление статей. Разделены два формата публикаций журнала.
Схема базы, контент и порядок рубрик не менялись.

### [0.47.0] — 2026-12-30 · от 28154a1

В «Коллекционеру» исправлены ссылки на историю и перенос названий соседних
клейм, добавлены счётчики фильтров и варианты названий фабрик. Словарь
сгруппирован по шести темам. Вместо повторов появились ссылки на близкие
термины и статьи. Справочник, датирующие надписи и журнал связаны в обе
стороны. Порядок журнала, восемь будущих направлений и правила индексации
сохранены. Схема БД и зависимости без изменений.

### [0.46.1] — 2026-12-29 · от 2b059cc

Хранение зашифрованной записи в локальной службе Auth на REG.RU вместо
файла. Сервер сверяет права, аккаунт, счётчик и проверяет результат записи.
Публикации новых версий сайта не требуют повторной авторизации.

### [0.46.0] — 2026-12-29 · от 5de76a7

Добавлено подключение офлайн-конверсий через разовый код Яндекса для владельца.
Проверка прав до сохранения, защищённое серверное хранение, ручной режим CSV
при отсутствии токена. Отправка по-прежнему требует подтверждения заявки.

### [0.45.1] — 2026-12-29 · от 93428a2

Владелец видит режим передачи подтверждений в Метрику и может проверить
доступ к API без создания заявки или отправки конверсии.

### [0.45.0] — 2026-12-28 · от e744cc5

В заявках показаны первый переход, метки объявления и ключевой фразы, наличие
идентификатора клика. Исправлена потеря меток при согласии после перехода
в корзину. Добавлено отдельное подтверждение рекламной заявки владельцем
с защитой от повторной отправки. Детали обработки отражены в разделе 7 политики.

### [0.44.2] — 2026-12-24 · от bb9083a

- Журнал и страницы отдельных марок передают основной текст и границы материала для отчётов о дочитываниях.

### [0.44.1] — 2026-12-24 · от 4346d54

- Для статей с одинаковым временем публикации закреплён порядок по slug.
  Рубрики журнала выводятся в редакционном порядке на всех экранах.

### [0.44.0] — 2026-12-24 · от 3c6754b

- До 640 px в «Коллекционеру» фото рядом с заголовком, доступные направления
  перед раскрываемым списком, крупные ссылки, короткая подсказка поиска
  мануфактур и свёрнутое меню рубрик журнала с фотографией перед текстом.
- Проверки телефона и возврата к широкому экрану в tests/e2e/smoke.spec.ts.

### [0.43.1] — 2026-12-24 · от 427a837

Форма поиска мануфактур ограничена шириной колонки на узком экране.
Проверка на 320 px в tests/e2e/a11y.spec.ts сохранена.

### [0.43.0] — 2026-12-24 · от c2d27b8

- Переработаны «Коллекционеру», определитель, указатели брендов и словаря,
  журнал и поиск. У будущих направлений нет публичных переходов.
- Проверки включают мобильный переход по знаку клейма, доступность журнала,
  публикацию направлений, точное совпадение и метаданные фильтров.

### [0.42.1] — 2026-12-23 · от aa8e96b

Vite в зависимостях Vitest обновлён до 8.1.7 для устранения
GHSA-p4f5-76q4-ffq7. Ограничение pnpm охватывает версии 8.x ниже 8.1.7.

### [0.42.0] — 2026-12-23 · от e7616a0

Подборки по виду предмета и сюжету связаны с разделами коллекции.
На /podborki/[slug] доступны только предметы в наличии с фотографией.
Порог для Sitemap и индексации — два предмета. Состав в lib/seo/selections.ts.
Карта сайта включает также ракурсы после пятого снимка.

### [0.41.0] — 2026-12-23 · от 148cf87

Редактор клейм позволяет загрузить схему с подписью и проверяемым источником.
Фотографии и схемы различаются при загрузке и на витрине. Порядок фотографий
сохраняется. Миграций и новых ключей нет.

### [0.40.2] — 2026-12-23 · от 77212b4

Поисковая разметка доступного предмета передаёт открытую цену и наличие.
Для скрытой цены, резерва и продажи блок предложения исключён.
В браузерных тестах проверяем разметку вместе с видимой ценой и кнопкой.

### [0.40.1] — 2026-12-23 · от 86872af

При обновлении предмета через админку в IndexNow попадают также связанные
публичные страницы коллекции. В общем описании галереи убрано упоминание
цены по запросу, поскольку у части предметов цены открыты.

### [0.40.0] — 2026-12-23 · от 6827ede

Добавлен [фид для товарной галереи](app/feeds/direct.xml/route.ts).
Цена, наличие и основное фото обновляются без пересборки. Список
предметов отделён от настроек рекламы и закрытых данных галереи.

### [0.39.2] — 2026-12-23 · от f1bebe3

В письмах о заявке размер заголовка уменьшен с 25 до 19 пикселей,
отступы над ним и под ним сокращены.

### [0.39.1] — 2026-12-23 · от ff9bd28

Из контрольного письма убран пример контактов. В обоих режимах используется
кнопка «Открыть заявку». Названия предметов и цены сохранились.

### [0.39.0] — 2026-12-23 · от d4d1f8b

В почтовом уведомлении видны номер заявки, предметы и цены. Контакты
доступны через кнопку входа в карточку. Для почтовых клиентов подготовлены
HTML и текстовая версия. Обновлён раздел 4 проекта политики.

### [0.38.1] — 2026-12-23 · от 8568382

В проекте политики указана почтовая доставка уведомлений о заявках.
Уточнено, какие сведения остаются в закрытой карточке. Установка почтовой
службы на REG.RU выполняется отдельно от выпуска витрины.

### [0.38.0] — 2026-12-23 · от ac27cea

В шапке появились иконки звонка и письма. В мобильном меню, подвале,
разделах «О галерее» и «Гарантии» можно скопировать номер и почту.
Документы и разметка галереи получают те же контакты. Проверены события
кликов с согласием на аналитику и без него.

### [0.37.3] — 2026-12-21 · от efc5bfb

Подготовлена независимая почтовая служба для заявок на REG.RU. Добавлены
проверка получателя до установки, отправка по TLS и проверка двух запусков
отдельного таймера. Схема БД и код витрины не менялись.

### [0.37.2] — 2026-12-21 · от 33b7f64

Клиент установки различает ошибки DNS, TCP, TLS и HTTP. Добавлены отдельная
проверка IPv4 и IPv6 с сервера и повторная проверка циклов работающей службы.
Код витрины, схема данных и установленное окружение не менялись.

### [0.37.1] — 2026-12-20 · от 7eebc49

Подготовлена отдельная служба уведомлений для REG.RU. Установщик проверяет
получателя и доставку до включения таймера. Сохранены кнопка закрытой карточки,
повтор при ошибках и проверки без сети. Схема БД и код витрины не менялись.
Установка службы на VPS не подтверждена.

### [0.37.0] — 2026-12-17 · от e8b673c

Добавлен поиск подписей по имени, фрагменту надписи и роли. Подключены
«Коллекционеру», поиск по сайту и карта сайта. Список для публикации пуст.
Маршруты клейм, редактирование журнала и схема БД не менялись.

### [0.36.3] — 2026-12-17 · от 48572c5

Добавлен проектный навык для Яндекс Директа. Команда `node --test .claude/skills/reliqua-direct/scripts/report.test.mjs` проверяет чтение целей и расчёт статистики без подключения к Яндексу. Переменные доступа нужны только процессу чтения отчётов. Запуск рекламы требует отдельного решения владельца. Код витрины не менялся.

### [0.36.2] — 2026-12-17 · от 619e30f

Карта сайта и Product получают WebP для фотографий предметов из HEIC. В описании
с открытой ценой убрана ошибочная пометка о запросе стоимости. Каталог проверяет
видимость профиля производителя и отдаёт основной адрес в `<head>` обычному Googlebot.
Добавлены сквозные проверки заявок с компьютера и телефона для обоих режимов цены.

### [0.36.1] — 2026-12-16 · от e379131

На главной и на странице разделов убраны счётчики у названий и заголовка. Страница разделов получает только категории и обложки, без запроса каталога.

### [0.36.0] — 2026-12-16 · от 2fc7434

- Подключение одноразовых кодов в профиле админки. Уровень сеанса проверяют приложение и база.
- Для семи публичных форм действуют общие проверки согласия и частоты. Миграция 0042 фиксирует время согласия, прежние записи остаются без отметки.
- Обновлены зависимости, проверки выпуска и восстановления, добавлены локальные отчёты CSP.

### [0.35.1] — 2026-12-16 · от e575f2e

В мобильной форме обложек фото закреплено слева от названия и подписи. Проверка расположения добавлена в сценарий Playwright для ширины 390 px.

### [0.35.0] — 2026-12-16 · от 385e33e

Владелец утвердил дизайн 0.34.0 и выпуск витрины вместе с админкой. Добавлены управление главным предметом и обложками, две подписи, выбор первого фото и защита от одновременных правок. Порядок разделов берётся из справочника. Вход, меню и формы админки используют бордовый акцент. Для версии с БД требуется 0041.

### [0.34.0] — 2026-12-16 · локально от c943b6e

Согласованный вид витрины. Главную открывает галерея «Marguerites».
У карточки появились вертикальные миниатюры на компьютере, ряд миниатюр на телефоне и блок цены с основным действием.
У каталога три колонки на компьютере и раскрывающиеся фильтры. Добавлены `/sections`, поиск по коллекции, запись в sitemap и обновление кэша при изменениях предметов.
Схема базы и правила заявок не менялись. Публикация отложена владельцем.

### [0.33.1] — 2026-12-16 · см. git log

Корзина предупреждает о лимите 50 предметов и сохраняет выбор. Сокращены запросы
для страницы фабрики и счётчиков каталога админки. Учтены ссылки словаря на
источники. Ширина фото зависит от сетки, пустое избранное открывается без
загрузки клиента Supabase. Удалены три зависимости, неиспользуемые модули,
заглушка мониторинга и стартовые SVG. Playwright проверяет локальные адреса
API и Storage. Схема БД не менялась. [Аудит и план](docs/plans/2026-12-16-optimization.md).

### [0.33.0] — 2026-12-16 · dd76ccb

Публикация на REG.RU с предварительной проверкой и откатом. Настройки старого
облака исключены из сборки. Лимит форм работает в памяти процесса, адрес API
фиксируется в манифесте для защиты E2E. Добавлены сценарии зашифрованных копий,
репетиции восстановления, выгрузки в S3 и наблюдения за VPS. Публичные страницы проверяет отдельный процесс GitHub Actions. Схема БД без изменений.

### [0.32.2] — 2026-12-15 · bd07a58
У формы входа и админки общий фирменный знак. Картина с главной адаптируется
к размеру окна. Добавлены ссылка «На сайт» и показ пароля с автоматическим
скрытием при отправке. Добавлены проверки переключателя и возврата после входа
к выбранному фильтру заявок. Изменений схемы БД нет.

### [0.32.1] — 2026-12-15 · выпуск 35d1274
Обновлённая админка с номерами заявок и интересантами опубликована через PR №1.
Проверки выпуска и ограничения описаны в [текущем состоянии](docs/WORKSTATE.md).

Интеграция с `56ae315` сохранила изменения витрины.
Галерея клейм сохраняет подпись музея, права и ссылку на экспонат под снимком и при
увеличении. Сохранены выбор года и возврат из карточки. Мобильные проверки сверяют
две одинаковые по ширине плитки в последней строке, ссылку «Весь каталог» при нечётном
числе категорий и клавиатурный фокус в блоке подписки. Версии 0.31.0 и 0.31.1
развивались параллельно в админке и на витрине. Ниже указаны обе истории.

### [0.32.0] — 2026-12-15 · см. git log
В локальной админке появились интересанты с привязкой к предметам, датами связи и
переходом из заявки. Обзор показывает открытые заявки с номерами и количество
контактов на сегодня или раньше. Для подбора без фото используется лупа. Номер заявки
можно найти через поиск и сверить с CSV. До выпуска требуется миграция 0040.

### [0.31.1] — 2026-12-15 · ветка админки
В шести списках админки на узком экране у каждого значения появилась подпись.
В справочниках можно перейти к группе по ссылке. Поле имени мастера занимает
всю ширину, кнопка сохранения появляется при вводе или раскрытии записи.
В списке марок можно сбросить фильтр. Причины ограничений индексации доступны
по нажатию. У девяти страниц справочника появились заголовки вкладок.
На компьютере первая заявка открывается по своему адресу, сохраняя выбор
при смене статуса. Права, серверные операции и миграции не менялись.

### [0.31.0] — 2026-12-15 · 9e404a6, c775840
Локальная админка объединена с изменениями справочника из main. В карточке
клейма первыми идут фото галереи, затем музейные снимки, Commons и книги,
затем схемы и подсказки RELIQUA. Подписи и разметка сохраняют авторство
и ссылки каждого источника. Дополнительных миграций нет.

### [0.30.1] — 2026-12-15 · см. git log
В PR № 1 уточнены ещё не опубликованные миграции 0036 и 0037. Карточка заявки
заранее сообщает о непроверенных связях, ошибках идентификаторов и дублях.
Проверены перенос с 0035 на локальных данных и аварийная сборка витрины.

### [0.30.0] — 2026-12-15 · ветка админки до объединения
Обновлены обзор, предметы, редактор, заявки и навигация по 12 разделам.
Сохранение проверяет исходные данные. Резерв и продажа сверяют весь состав заявки.
Добавлены фильтры, поиск заявок, защита заметок, музейные фото и вид «Традиция».
Миграции 0036–0039 требуют отдельного применения перед выпуском.

### [0.31.1] — 2026-12-15 · 220f2d1
При возврате из карточки через «Назад» восстанавливается отбор в хронологии той же
фабрики. Прямая ссылка по-прежнему открывает все периоды.

### [0.31.0] — 2026-12-15 · 61d4635
На страницах фабрик можно выбрать год, увидеть пересечения периодов и открыть
клеймо по всей строке. На телефоне шкала расположена под названием каждого клейма.
Увеличение и перелистывание работают для фотографий, рисунков и схем. Из клейма
есть переходы к хронологии и истории фабрики. Миграций и новых зависимостей нет.

### [0.30.0] — 2026-12-15 · см. git log
На страницах клейм и фабрик выделены собственные схемы и подсказки по описаниям.
В подписи и ImageObject видны назначение, ограничения и источник для сверки.
Фотографии и книжные рисунки сохраняют приоритет. Миграций и новых зависимостей нет.

### [0.29.0] — 2026-12-15 · см. git log
В разделах оценки и подбора появились примеры описаний, ответы на вопросы,
переход к заявке и разметка услуг. В справочнике сокращены заголовки фабрик,
добавлены подсказки к хронологии и ссылки на оценку и подбор.

### [0.28.0] — 2026-12-15 · 8ae524f
Страницы разделов ведут к производителям. Карточка и профиль используют общую
разметку бренда. Страница производителя перечисляет в разметке видимые предметы.
Справочные фабрики исключены из коммерческих адресов карты сайта.

### [0.27.2] — 2026-12-15 · см. git log
Добавлены проверки повторного касания во время отправки и отображения заявок
и подписок в локальной админке. Логика рабочих форм не менялась.

### [0.27.1] — 2026-12-15 · c595cdb
В определителе марок сбрасываются все поля до и после поиска. Проверка подписки
охватывает также подвал. Добавлены проверки отправки поиска по брендам, словарю
и маркам с переходом к результатам.

### [0.27.0] — 2026-12-15 · 3839933
Шесть форм отправляют в Telegram только тип заявки и ссылку на раздел админки.
Подписка сохраняется без уведомления. Уточнена политика конфиденциальности.
Мобильные тесты охватывают все семь форм с согласием на аналитику и без него,
проверяют обязательное согласие на обработку данных и запись в локальной БД.

### [0.26.1] — 2026-12-15 · см. git log
Изолированы по времени браузерные проверки общего тестового владельца. Тест выхода
больше не запускается одновременно с просмотром заявок. Рабочая авторизация не менялась.

### [0.26.0] — 2026-12-15 · см. git log
На главной, в услугах, FAQ и проектах документов согласованы условия обращения и гарантии.
Подвал и документы используют подтверждённые реквизиты ИП. Семь форм исключают ложную
конверсию при срабатывании ловушки. Добавлены проверки текстов и мобильных заявок при
обоих вариантах согласия на аналитику. Схема БД и настройки уведомлений не менялись.

### [0.25.3] — 2026-12-14 · см. git log
Миграции 0034 и 0035 добавляют в новые базы те же значения перечислений, что уже есть в рабочей БД.
pgTAP проверяет наличие `museum` и `tradition`. Интерфейс и правила ввода данных сохранены.
Ветка по умолчанию в GitHub теперь совпадает с рабочей веткой `main`.

### [0.25.2] — 2026-12-13 · см. git log
Подготовлена воспроизводимая рабочая основа Codex: Node 22.24.0 в `.nvmrc`, pnpm 10.34.10 в `packageManager`, установка по frozen lockfile и проверка Git/окружения без записи. Bootstrap сохраняет существующие env и отклоняет удалённую БД/Storage и внешние интеграции для локального режима. Добавлены проверки сохранности env, новые команды и их запуск в CI; версия Node для CI читается из `.nvmrc`. Диапазон `engines` сохраняет совместимость с настроенным в Vercel Node 24.x. Решения, продуктовые задачи и передача работы сохранены в `docs/WORKSTATE.md` и плане; настройка Cloud и восстановление данных описаны отдельно. Наличие файлов не означает создания Cloud-среды или выполнения backup; эти внешние шаги остаются явно открытыми.

### [0.25.1] — 2026-12-13 · см. git log
После проверки опубликованного интерфейса выровнено начало карточек брендов: название и сведения идут перед логотипом. Неполные строки тонкой сетки используют фон страницы; одиночный результат поиска не создаёт большое цветное поле. Заголовки справочных страниц формулируются как «Клейма: название». Мобильные снимки разделов знаний сохраняются через `test.info().outputPath` в артефакт CI, включая полный вид и первый экран. Проверки публикации, данные и адреса сохранены.

### [0.25.0] — 2026-12-13 · см. git log
Согласованный компактный дизайн Meissen распространён на страницы брендов и фабрик. Общий раздел «Коллекционеру» связывает бренды, клейма, словарь и журнал; единый список объединяет существующие публичные записи без дублей и сохраняет их адреса. Современные логотипы из официальных источников отделены от исторических клейм, фотографии предметов находятся внутри истории и в настоящих товарных подборках. История Meissen перенесена из согласованного примера с источниками, хронологией и увеличением изображений. Поиск охватывает все разделы знаний, доступны отдельный режим и фильтр списка брендов. Исправлена алфавитная группировка терминов в кавычках. Обновлены связи и ревалидация при публикации материалов, мобильное меню сохраняет прежний стиль и один пункт каталога. Миграций и новых зависимостей нет.

### [0.24.0] — 2026-12-13 · см. git log
Выполнен согласованный UX/UI-план. «Разделы коллекции» — тонкая общая сетка 3/2 колонки с мобильной ячейкой «Весь каталог»; товарные карточки остаются без рамок на белом поле. Единый ритм карточек, читаемые подписи, область избранного 44 px, компактные клейма в одну колонку на узком экране. На главной шесть новинок без повтора предмета в фокусе; фокус выбран явно (пара slug и подписи `FEATURED`), дополнен описанием и характеристиками; одна форма подписки. Прежний дизайн меню сохранён, отступы адаптированы к коротким экранам. Поиск удерживает и возвращает фокус, выдача имеет поле запроса и путь к полным результатам. Добавлены переходы из SEO-лендингов к каталогу, мобильные группы фильтров, сортировка только по доступным данным. Формы объясняют достаточность одного контакта, фокусируют ошибочное поле; цена по запросу последовательно называется «Запросить стоимость». Нулевые счётчики брендов не выдаются за отсутствие в наличии: в текущих данных нет привязок предметов к мастерам. Фото, атрибуции, статусы и механика заявки на несколько предметов сохранены; миграций и новых зависимостей нет.

### [0.23.1] — 2026-12-13 · см. git log
По запросу владельца белая галерея распространена на все оставшиеся товарные блоки витрины. На главной «Разделы коллекции» и «Предмет в фокусе» лишены рамок и внутренних полей; вместе с новыми поступлениями они образуют непрерывный белый блок. Обновлены страница предмета, галерея, миниатюры, полноэкранный просмотр, фото в корзине и OG-превью предмета. Фото остаются целыми, активная миниатюра отмечается подчёркиванием; управление галереей, меню, данные, формы и бизнес-логика не менялись.

### [0.23.0] — 2026-12-13 · см. git log
Внедрён выбранный владельцем вариант 2 «Белая галерея»: общий белый фон каталога и подборок, квадратное поле фото без обводки и внутренних отступов, избранное рядом с названием, цена без разделительной линии. Фотографии сохраняют пропорции и показываются целиком. Единая подача применяется к новым поступлениям, поиску, избранному, страницам категорий/эпох/мастеров, связанным и недавно просмотренным предметам, подборкам справочника клейм. Белый фон ограничен страницами и блоками коллекций; меню сохраняет восстановленный в 0.22.5 дизайн. Данные, формы заявок, БД и зависимости не менялись.

### [0.22.5] — 2026-12-13 · см. git log
По уточнённому запросу владельца возвращено прежнее оформление мобильного меню: обычные строки с разделителями и прежняя шапка. Из мобильного списка убраны только «Живопись», «Иконы» и «Фарфор», общий пункт «Каталог» сохранён. Полноэкранный dialog и связанные с ним изменения поиска, CSS и тесты отменены. Существующая проверка переходов дополнена точным списком семи пунктов и отсутствием ссылок категорий. Каталог предметов не менялся; визуальные варианты подготовлены отдельно.

### [0.22.4] — 2026-12-12 · см. git log
Браузерная проверка нового меню выявила, что native dialog сам не обеспечивает ожидаемое кольцо фокуса при Shift+Tab. Добавлен явный переход между первой и последней кнопкой/ссылкой по Tab и Shift+Tab; Escape и штатная обработка остальных клавиш остаются native. Проверка не ослаблялась. Размещение всех ссылок при 320×568, поиск и ссылки корзины/избранного уже прошли первый прогон.

### [0.22.3] — 2026-12-12 · см. git log
По запросу владельца мобильное меню стало цельной полноэкранной панелью на native dialog без внутренней прокрутки. Отдельные категории убраны: основной вход — «Каталог», ниже шесть ссылок; на низких экранах они размещаются в две колонки. Сохранены поиск, избранное и корзина, безопасные отступы экрана; фокус удерживается в меню, фон недоступен до закрытия, Escape и переход на десктоп восстанавливают страницу. Поиск открывается через общий компонент с корректной передачей фокуса. E2E проверяет все пункты и отсутствие переполнения на 320×480–844×390, клавиатуру и переход в поиск; сохраняются снимки меню. Каталог, фото, БД и зависимости не менялись.

### [0.22.2] — 2026-12-12 · см. git log
Исправлено закрытие мобильного меню по иконкам корзины и избранного, включая повторный переход на текущую страницу; прокрутка восстанавливается. В корзине поля крупнее на телефоне, длинные названия переносятся, зона нажатия «Убрать» увеличена, основная кнопка приведена к стилю витрины. Текст продажи на главной теперь честно предлагает ссылку на фотографии. В CI добавлена проверка переходов из открытого меню, сохраняются снимки главной, каталога, предмета и корзины, исправлен путь загрузки артефактов. База и зависимости не менялись.

### [0.22.1] — 2026-12-12 · см. git log
Полировка первых трёх этапов: компактнее обложка на узких экранах, меню до 1280 px с восстановлением прокрутки при изменении размера, обложки разделов из реальных предметов (дополнительный небольшой запрос только для разделов без фото из новых поступлений), нечётная плитка занимает всю строку. Исправлен тест снятия резерва: название CTA зависит от цены, как в действующей витрине. Добавлены проверки ширин 320–1440 px, поиска с удалением фильтра и полной мобильной заявки в локальной БД. Бизнес-логика и база не менялись.

### [0.22.0] — 2026-12-12 · см. git log
Первый проход обновления витрины (этапы 1–3): главная с реальными фото разделов, предметом в фокусе, ссылками на подбор, продажу и справочник; общие классы действий; карточки показывают эпоху, каталог — поиск и активные фильтры со сбросом пагинации; ссылка пустой выдачи ведёт на /concierge. Мобильное меню, галерея с компактными миниатюрами и пояснение заявки обновлены без изменения бизнес-логики, БД или зависимостей. Фото предметов целиком. Добавлены юнит-тесты фильтров. Этап 4 (ИИ) отложен.

### [0.21.0] — 2026-12-08 · см. git log
Справочник марок, волна 2: Россия, Украина, Латвия (поручение владельца «весь список фабрик фарфора»). Миграций и кода нет.
- **15 фабрик, 128 марок** (`supabase/content/marks/{ru,ua,lv}/`): заводы Попова, Корниловых, Батениных, Сафронова,
  мастерская Юсупова в Архангельском, Миклашевский (Волокитино), Дулёво и Вербилки после 1918 года (марки Кузнецова и
  Гарднера не дублируются), Конаково (с заводом Ауэрбаха, фаянс), Рижский фарфоровый завод (1920–1997), Полонное,
  Барановка, Городница, Коростень, Песочное (Первомайский завод). У каждой фабрики — история своими словами.
- **Как собрано.** На фабрику — сборщик (у каждого факта источник, место и дословная цитата; Википедия и art-picture.ru
  не источники), затем независимая проверка годов: проверяющий датировал марки вслепую (список без годов и slug), записал
  находки и только потом сверил с файлом сборщика. Достоверность: высокая 18, средняя 61, низкая 49. «Высокая» — только
  если годы подтверждает хотя бы один надёжный источник (музей, научная работа, книга), не одни сайты коллекционеров.
- **Поправки задания по источникам:** Сафронов — деревня Короткая Богородского уезда (не Корзиново), Коростень — с 1904
  года (не 1923); марка «J. N.» из Архангельского не включена — исследователь читает литеры как инициалы живописца.
- **Не включено** то, что подтверждают только сайты без источников: «ласточка» Дулёва, «Сделано в СССР», постсоветские
  марки Конакова, ранний советский знак Барановки и др. (отчёты сборщиков).
- **Загрузка.** SQL проверен на локальной БД (повторный прогон ничего не меняет, pgTAP 348, все 128 страниц марок — 200),
  в боевую БД — MCP `execute_sql` по фабрикам; контрольные суммы марок, заметок, ссылок на источники и историй совпали с
  локальными. Опубликовано сразу (`verified_by` — владелец), как пилот в 0.20.2.

### [0.20.8] — 2026-12-08 · см. git log
Рисунки марок из старых книг, третья партия. Миграций и кода нет.
- **Добавлено 5 рисунков у 4 марок** (`mark_images.source = book`), каждый сверен с подписью книги:
  - Селиванов, «Первое прибавление к книге „Фарфор и фаянс Российской империи“» (Владимир, 1904), табл. XXVII —
    елизаветинский чёрный орёл с вдавленным якорем; вензель «А III» под короной с «91» и «1893 г.»;
  - W. Doenges, «Meissner Porzellan» (2-е изд., Дрезден, 1921), с. 167 — мечи «после 1830» (размазанные) и мечи
    «около 1860» и «нашего времени» (кнауф-мечи).
- **Ссылки на скан исправлены у 11 рисунков 0.20.7** (Грессе, Бёртон, Чаффер с. 476–501): кадр архива N — это
  `page/n(N-1)`, ссылки вели на соседний лист. Сверено сравнением изображений листов.
- **Без изображения 13 марок:** Гарднер — мечи кобальтом, оттиск со звёздочкой, чёрный орёл; KPM — зелёная держава,
  железный крест, «S», скипетры с 2000 и 2007 годов; Кузнецов — «Д. Ф.»; ИФЗ — марки ГФЗ (две), современный орёл;
  Мейсен — мечи с 1934 года. Для них в книгах до 1930 года нет однозначного рисунка — нужны свои фото клейм.
- **Как загружено** — как в 0.20.7 (разовая функция с проверкой SHA-256, затем заглушка 410; строки — MCP `execute_sql`).

### [0.20.7] — 2026-12-08 · см. git log
Рисунки марок из старых справочников (поручение владельца «ищи рисунки в других старых книгах»). Миграций и кода нет.
- **Добавлено 29 рисунков у 22 марок** (`mark_images.source = book`), каждый вырезан целиком, без соседнего текста,
  и сверен с подписью или текстом книги, а не на глаз:
  - Чаффер, «Marks and Monograms…» (Лондон, 1912) — вензели Екатерины II, Николая I (два), Александра II, красный
    орёл и синяя буква Гарднера, K.P.M. над мечами, мечи со звездой Марколини, W Вегели;
  - Бёртон и Хобсон, «Handbook of Marks on Pottery & Porcelain» (Лондон, 1909) — мечи с точкой, W Вегели,
    G Гоцковского, вензель Николая II;
  - Грессе, «Führer für Sammler von Porzellan und Fayence» (Берлин, 1919) — мечи с точкой, мечи со звездой,
    G Гоцковского, орёл над KPM 1844–1847;
  - Селиванов, «Фарфор и фаянс Российской империи» (Владимир, 1903) — Кузнецов: «Быв. Ауербахъ», Тверь, «Т-ва …»
    с орлом, «Т. Ф.», «въ Будахъ», «Р. Ф.», «Фабрики … въ Ригѣ»; Гарднер: «ГАРДНЕРЪ» и G, «GARDNER» и G, оттиски
    герба Москвы «Ф Б ГАРДНЕРЪ» (два), печатный герб «Фабрики Гарднеръ въ Москвѣ».
  В подписи — автор, книга, год, страница или таблица и ссылка на лист скана в Internet Archive (`page/n<лист>`:
  нумерации страниц у этих сканов в архиве нет; ссылки шести рисунков Чаффера переведены на номера листов).
  Рисунки увеличены для экрана и выровнены по контрасту; у Ауербаха отрезан номер рисунка таблицы.
- **Не взято** — соответствие под вопросом: мечи Гарднера (у Селиванова со звёздочкой, «синего или чёрного»),
  «чёрный» орёл Гарднера (у Селиванова — красный или синий), елизаветинский орёл (у Бёртона без дат марки),
  поздние мейсенские мечи (книги не выделяют «размазанные» и кнауф-мечи отдельно).
- **Без изображения 17 марок:** Гарднер — мечи кобальтом, оттиск со звёздочкой, чёрный орёл; KPM — зелёная держава,
  железный крест, «S», скипетры с 2000 и 2007 годов; Кузнецов — «Д. Ф.»; ИФЗ — елизаветинский орёл, вензель
  Александра III, марки ГФЗ (две), современный орёл; Мейсен — размазанные, кнауф-мечи, мечи с 1934 года.
- **Как загружено** — как в 0.20.3: функция `import-commons-marks` по разовому разрешению владельца принимала только
  заранее перечисленные файлы с проверкой SHA-256 и сразу после загрузки снова заменена заглушкой 410; строки —
  MCP `execute_sql`. По тексту Селиванова Товарищество М. С. Кузнецова образовано в 1887 году, у марок «Т-ва»
  нижняя граница 1889 — стоит сверить.

### [0.20.6] — 2026-12-08 · см. git log
Рисунки марок из старых книг в общественном достоянии. Миграция 0033 проверена локально (pgTAP 347 → 348) и
применена в боевой БД 2026-12-08 (MCP `apply_migration`, только новое значение перечисления).
- **Зачем.** Для многих марок свободных фото на Commons нет, но они нарисованы в справочниках XIX — начала XX века
  (Чаффер, Грессе, Селиванов), которые давно в общественном достоянии. Такой рисунок нельзя подписывать
  «Фото, Wikimedia Commons» — это была бы неправда об источнике.
- **Что сделано.** Новый вид источника фото марки `book`: в форме админки — «Рисунок из старой книги» (автор с
  книгой, годом и страницей, лицензия, ссылка на скан — обязательны); на витрине подпись «Рисунок: …, скан книги»;
  в JSON-LD — ImageObject с `creditText` и `isBasedOn`, без `creator`.
- **Проверка.** Юнит-тестов 2047, pgTAP 348.

### [0.20.5] — 2026-12-08 · см. git log
Импорт фото марки с Wikimedia Commons прямо в админке. Миграций нет.
- **Зачем.** Каждую партию снимков с Commons приходилось загружать временной Edge Function со служебным ключом и
  отдельным разрешением владельца. Теперь владелец вставляет в форму марки ссылку на файл Commons (страницу файла,
  адрес upload.wikimedia.org или имя `File:…`) — сайт сам скачивает снимок и заполняет атрибуцию.
- **Как работает.** Сервер под сессией админа читает API Commons: автор, короткое название лицензии, страница
  файла, размеры. Берётся только свободная лицензия из списка справочника (PD, CC0, CC BY, CC BY-SA); NC, ND, GFDL
  и файл без автора — отказ с объяснением. Снимок — оригинал, если это JPEG/PNG/WebP не шире 1920 px, иначе превью
  1920 px (TIFF тоже через превью); скачивается только с upload.wikimedia.org, не больше 25 МБ, без обрезки.
  Файл кладётся в `marks/<id>/commons-<uuid>.<ext>`; если строку `mark_images` записать не удалось, файл удаляется.
- **Проверка.** Юнит-тестов 2044 (новые: разбор ссылок, лицензии, ответы API, скачивание, действие импорта).

### [0.20.4] — 2026-12-08 · см. git log
Фото марок с Commons, вторая волна (поручение владельца «найди фото для остальных клейм»). Миграций и кода нет.
- **Добавлено 10 снимков у 9 марок**, каждый просмотрен: на нём та марка, к которой он привязан. Вензели Павла I и
  Александра I (донца чашек сервиза ИФЗ, Метрополитен-музей, CC0); Кузнецов в Дулёве — со звездой и с орлом (прорисовки,
  общественное достояние); KPM — скипетр над KPM 1837–1844 (оборот тарелки с наклейкой «1837–1844», CC BY-SA 3.0),
  скипетр кобальтом до 1837 (ваза 1820–1825) и 1870–1945 (блюдо около 1880, с красной державой) — Метрополитен-музей,
  CC0; Мейсен — монограмма AR (кувшин около 1730) и ранние мечи (два донца около 1725) — Метрополитен-музей (CC0) и
  музей Хальвиль (CC BY-SA 3.0). Подписи — что видно на снимке и чем музей датирует предмет.
- **Без фото — 39 марок:** на Commons нет снимков, однозначно привязанных к варианту: все марки Гарднера; KPM —
  Вегели, Гоцковский, орёл над KPM, зелёная держава, железный крест, «S», скипетры с 2000 года; Кузнецов — Тверь,
  Рига, Буды, «Т-ва …», «Быв. Ауэрбаха»; ИФЗ — елизаветинский орёл, вензели Екатерины II, Николая I, Александра II,
  Александра III, Николая II, марки ГФЗ, современный орёл; Мейсен — K.P.M. над мечами, мечи с точкой и со звездой,
  «размазанные», кнауф-мечи и мечи с 1934 года. Фото предметов спереди (Рейксмюсеум, Купер-Хьюитт) с упоминанием
  марки в описании не брали: клейма на них не видно.
- **Как загружено** — как в 0.20.3: функция `import-commons-marks` с зашитым списком публиковалась дважды по разовым
  разрешениям владельца и после каждой загрузки снова заменялась заглушкой 410; строки `mark_images` — MCP `execute_sql`.

### [0.20.3] — 2026-12-08 · см. git log
Фото марок с Wikimedia Commons (поручение владельца). Миграций и кода нет.
- **Файлы.** 8 снимков у пяти марок: Мейсен — мечи с точкой (1924–1934) и мечи с дугой (1945–1947); KPM — печать
  с орлом и красная держава над K.P.M; ЛФЗ — четыре снимка монограммы (1987–1995). Каждый снимок просмотрен: на нём
  та марка, к которой он привязан. Лицензии — Public domain, CC BY 4.0, CC BY-SA 3.0/4.0; у каждого фото автор,
  лицензия со ссылкой и страница файла на Commons (`mark_images`, `source = commons`). Автор фото державы KPM
  на Commons указан предположительно — так и записан. Фото не обрезаны, большие взяты в 1920 px.
- **Как загружено.** Wikimedia отвечала контейнеру 429, а в Storage пишет только админ или служебный ключ, поэтому
  по разовому разрешению владельца опубликована Edge Function `import-commons-marks` с зашитым списком файлов
  (`upsert: false`); после загрузки она заменена заглушкой, отвечающей 410. Строки `mark_images` — MCP `execute_sql`.

### [0.20.2] — 2026-12-08 · см. git log
Публикация справочника марок и словаря (поручение владельца «опубликуй всё сам»). Миграций и кода нет.
- **Боевая БД** (MCP `execute_sql`, одна транзакция): 53 марки и 58 терминов — `published` с `verified_at` и
  `verified_by` владельца, 21 датирующая надпись — `published`, справочник пяти фабрик (Мейсен, KPM, ИФЗ/ЛФЗ,
  Кузнецов, Гарднер) — `reference_status = published`. Аноним видит все 53 марки, 21 надпись и 58 терминов; все
  проходят порог индексации (текст ≥ 300 символов и источник); приватные заметки анониму не видны.
- **Витрина.** Страницы марок и терминов отвечают 200 с canonical. Карта сайта статична и обновляется
  ревалидацией из админки или деплоем — публикация мимо админки её не сбрасывает, поэтому выкачен деплой.
- **Не проверено построчно владельцем:** список сомнительных мест — в §14 и отчётах планов 3 и 4.

### [0.20.1] — 2026-12-08 · см. git log
Словарь — первое наполнение. Миграций нет.
- **Контент.** `supabase/content/glossary.json`: 58 терминов фарфора (материалы, обжиг, роспись, марки и клейма,
  стили, реставрация) и 118 новых источников — музеи (V&A, Met, Купер-Хьюитт), сайты мануфактур (Мейсен, KPM,
  Императорский фарфоровый завод), Getty AAT, БСЭ и Брокгауз, ГОСТ, археологический справочник Мэриленда.
  У каждого термина — источник с местом и тем, что он подтверждает; тексты — своими словами; расхождения
  источников названы в тексте («Кобальтовая сетка» — 1944 или 1945, «Луковый узор» — 1731 или 1739 и т. п.).
- **Боевая БД.** Загружено через MCP `execute_sql` частями по концам операторов; термины, связи и источники
  сверены с локальной базой по контрольным суммам — совпадают. Всё лежит «На проверке»: аноним видит 0 терминов,
  на сайте ничего не появилось, пока владелец не опубликует в `/admin/glossary`.
- **Настройки.** `.claude/settings.json`: SQL и миграции Supabase через MCP — без подтверждения (по просьбе владельца).

### [0.20.0] — 2026-12-08 · e0548be, 77383ad, 155d258, 4ad99fe, 677f745
Словарь терминов фарфора `/slovar` (план 4). Миграция 0032 проверена локально (pgTAP 333 → 347) и применена в
боевой БД 2026-12-08 (MCP `apply_migration` с `lock_timeout` 5 с; политики, RLS и защита источника сверены, новых
предупреждений советников нет); затем код выкачен в `main`.
- **Зачем.** Запросы «что такое бисквит / люстр / надглазурная роспись» — ещё один вход в галерею, а термины
  нужны и самим описаниям предметов и справочнику марок.
- **Витрина.** Список по алфавиту с поиском (выдача — `noindex`), страница термина с разметкой DefinedTerm,
  источниками и ссылкой на материал в каталоге; тонкий термин закрыт от индекса и не попадает в sitemap. «Словарь»
  в подвале.
- **Админка.** `/admin/glossary`: термин, краткое определение, текст, материал и техника каталога, источники,
  «Проверено и опубликовать». Источники общие со справочником марок: используемый термином источник не удаляется.
- **Контент.** Конвейер принимает и `glossary.json` (проверка и SQL только со статусом «На проверке»).
- **Проверка.** Юнит-тестов 2018, pgTAP 347, e2e словаря и справочника 26 из 26 (коды, canonical, noindex выдачи,
  404, sitemap, axe, путь термина в админке от черновика до публикации и обратно).

### [0.19.0] — 2026-12-08 · 5ac9246, ee660eb
Справочник марок — первое наполнение (план 3, `docs/plans/2026-12-08-marks-reference-content.md`). Миграций нет.
- **Конвейер.** Факты — JSON в `supabase/content/` с источником, местом и цитатой у каждого факта;
  `scripts/build-reference-content.mjs` проверяет их (годы в жизни фабрики или с объяснением, «высокая»
  достоверность — только при двух источниках с разных сайтов) и собирает SQL только из вставок со статусом
  «На проверке»: повторный прогон ничего не меняет, правки владельца не перетираются.
- **Пилот.** Мейсен, KPM (новая фабрика, в галерее не показывается), ИФЗ/ЛФЗ, Кузнецов, Гарднер — 53 марки и
  21 датирующая надпись («Made in Germany», «Nippon», «US Zone», «Occupied Japan», ромб регистрации и др.), 176
  источников. Тексты — своими словами; цитаты-основания — только в приватной заметке марки.
- **Перепроверка.** Годы каждой марки и надписи независимо перепроверены вторым проходом по другим источникам.
  Где источники разошлись, уверенность понижена, а расхождение описано в заметке (KPM — два скипетра; ИФЗ —
  вензель Екатерины II, марки ГФЗ; Кузнецов — «Быв. Ауэрбаха», тверская, рижская и «Д.Ф.»; Гарднер — ранние
  оттиски); у «Bone China» нижняя граница — 1900 год.
- **Ничего не опубликовано.** Всё лежит «На проверке» — на сайте его нет, пока владелец не проверит и не
  опубликует в админке (аноним этих строк не видит — проверено).

### [0.18.0] — 2026-12-08 · c52c328, 3c3aeff, d63648d, 528eacb, d5d1c76, 9c1422c, e20aa8c, 881be19, 24a0c1c, 31c2f7a, da89347
Справочник марок — админка (план 2, `docs/plans/2026-12-07-marks-reference-admin.md`). Миграция 0031 проверена
локально (pgTAP 314 → 333) и применена в боевой БД 2026-12-08 по разрешению владельца (MCP `apply_migration` с
`lock_timeout` 5 с; триггеры, политики и права `set_item_marks` сверены, новых предупреждений советников нет);
затем ветка слита с 0.17.1 и выкачена в `main`.
- **Зачем.** Владелец ведёт справочник сам: проверяет черновики, публикует, дополняет; без админки
  наполнение (план 3) пришлось бы вносить только SQL-запросами.
- **Марки.** Список с фильтрами и очередью «на проверке», форма со всеми полями, источники с указанием места и
  того, что они подтверждают, фото с атрибуцией, датирующие надписи, приватные заметки; «Проверено и
  опубликовать» с объяснением, почему марка будет закрыта от поисковиков, если текста или источников мало.
- **Фабрики, надписи, источники.** Справочные поля фабрики, история, владельцы и преемники; датирующие надписи
  со своей публикацией; общий список источников с поиском. Используемый источник и фабрика с марками не удаляются
  (0031) — раньше каскад молча снял бы ссылки или удалил марки.
- **Предмет.** Марки предмета («Клеймо» в карточке, «Предметы галереи с этой маркой» на странице марки) и флажок
  «фото клейма» у фото; марки чужого неопубликованного предмета аноним больше не видит (0031).
- **Витрина.** Тонкая датирующая надпись — `noindex` и вне sitemap, как марка; вебхук ревалидирует и таблицы связей.
- **Найдено попутно.** Шаблоны справочника ревалидировались без `"page"` и ничего не сбрасывали; удаление фабрики
  с марками отвечало «сбой сервера»; предзагрузка «Открыть на сайте ↗» в админке могла оставить в кеше снятую с
  публикации страницу (теперь без предзагрузки у всех таких ссылок, включая предмет и статью).
- **Финальное ревью.** Кнопки публикации и сохранение истории фабрики стирали несохранённый ввод соседней формы —
  ключ формы теперь из её полей (`lib/admin/form-key.ts`); правка марки сбрасывает карточки предметов и страницы
  брендов, правка мастера в справочниках — его страницы в `/marki`; поиск марок и источников с запятой или скобкой
  падал — значение `.or()` в кавычках (`orIlike`).
- **Слияние с 0.17.1.** Страницы справочника получили гейт `adminPageGuard` первой строкой (как все страницы
  админки); ссылки на предмет в карточке заявки — без предзагрузки (страж теперь ловит любую ссылку админки на
  витрину). Тест «заявка → резерв» ждёт свежую страницу опросом: регенерация, начатая до резерва, изредка отдавала
  прежнюю (так же в `main` до слияния, 2 из 8 повторов).
- **Проверка.** Юнит-тестов 1963, pgTAP 333, e2e 139 из 139 (новый `admin-marks.spec.ts`: полный путь от
  справочника фабрики до 404 после снятия с публикации, защита источника, axe по экранам справочника).

### [0.17.1] — 2026-12-08 · 7ae5c00, 3ae5b43, 64b3d29, 70cba10
Полный тест проекта, волна исправлений 2 (часть 4): удобство и доступность админки. Миграций нет. Ветка
полного теста влила параллельную работу 0.17.0 (справочник марок) без конфликтов.
- **Админка на телефоне.** «Выйти» и «← На сайт» на месте; таблица предметов прокручивается целиком —
  цена и «Редактировать» достижимы.
- **Доступ.** Вошедший без роли видит «нет доступа к админке» с кнопкой «Выйти», и ни одна страница админки
  не отдаёт ему данных (проверка — первой строкой каждой страницы); при недоступной БД — экран ошибки, а не
  страница входа; после входа возвращает на запрошенную страницу с фильтрами (§10).
- **Подтверждения.** Удаление фото и перевод в «Архив» или «Черновик» из списка спрашивают подтверждение.
- **Сохранение без потерь.** Пока сохранённая строка не пришла, форма предмета и статьи недоступна для
  ввода — набранное сразу после «Сохранено» больше не пропадает; если строка не пришла за 8 с — сообщение.
- **Справочники и заявки.** Новый раздел создаётся скрытым и последним, видимость переключается; отказ в
  удалении называет предметы со ссылками; фильтр «Архив»; смена адреса сбрасывает и старые страницы;
  в заявке «Приобрести» вместо «Бронь», без «ориентир —»; после «Продано» заявку нельзя вернуть в «Отказ»,
  но отменённая продажа (предмет снова в наличии) блокировку снимает.
- **Доступность.** Подписи у всех полей и списков, контраст, фото и обложка загружаются с клавиатуры, свои
  заголовки вкладок и `noindex` у страниц админки, своя страница 404 админки; axe чист на 11 страницах.
- **Журнал сервера.** Без путей файлов и адресов с id; ошибка формы витрины озвучивается по ответу сервера.
- **Проверка.** Юнит-тестов 1856, e2e 102 из 102; на проде страницы отвечают, ошибок выполнения нет.

### [0.17.0] — 2026-12-07 · 2afb9ce, 8112172, d5bcc1c, 68e257f, 8ea9a90, c3437d2, d1e1329, 4abba0e, 6c00111, fd1fba6, b64df20, 39cca29
Справочник марок фарфора `/marki` — фундамент (план `docs/plans/2026-12-07-marks-reference-foundation.md`,
спека `docs/specs/2026-12-07-porcelain-marks-reference-design.md`). Миграция 0030 проверена локально (pgTAP
293 → 314) и применена в боевой БД 2026-12-07 по разрешению владельца (MCP `apply_migration` с `lock_timeout`
5 с; таблицы, политики и права сверены с локальной БД; советники: новое — только ожидаемое предупреждение о
публичной `search_marks`, как у `search_items`, и «неиспользуемые индексы» пустых пока таблиц); затем код
выкачен в `main` (`22f4d3c`). На проде `/marki` и `/marki/priznaki` — 200 с canonical, выдача определителя —
`noindex, follow`, несуществующие адреса — 404, оба хаба в sitemap, ссылка в подвале. Данных справочника пока нет:
страницы показывают пустые состояния, наполнение — план 3, админка марок — план 2.
- **Зачем.** Русскоязычного справочника марок с хронологией, переводом надписей и источниками нет — это
  отдельный поисковый интент («определить и датировать»), который приводит людей в галерею.
- **Точность.** У каждого факта — источник (с местом в источнике и тем, что он подтверждает), у датировки —
  достоверность (высокая / средняя / низкая); марка без собственного текста и источника на витрине есть, но
  закрыта от индекса.
- **Страницы.** Хаб с определителем (надпись латиницей или кириллицей, страна, цвет, мотив, способ нанесения,
  год), страны, фабрики (таймлайн марок, история, владельцы и преемники, вопросы из данных), марки (факты, фото
  целиком с атрибуцией, как датировать, с чем путают, подделки, соседние марки, предметы галереи с этой маркой),
  датирующие надписи. Правила индексации и разметки — §8.
- **Связь с галереей.** Клеймо в карточке предмета, блок «Марки и клейма» у бренда, ссылка в подвале; фабрика
  без предметов галереи уводит `/maker/<slug>` в справочник и не попадает в `/brands`.
- **Проверка** (после слияния с 0.16.7). Юнит-тестов 1761, pgTAP 314, e2e 122 (новый `marki.spec.ts`: коды,
  canonical, noindex выдачи, 404, sitemap, axe); визуальные снимки перегенерированы осознанно — в подвале новая строка «Справочник марок».

### [0.16.7] — 2026-12-07 · 0426092, 739953b, 99b66b2, 3ed7563
Полный тест проекта, волна исправлений 2 (часть 3): формы заявок и мелочи витрины. Миграций нет.
- **Формы не теряют ввод.** Ошибка проверки на сервере раньше стирала всё, что посетитель ввёл, во всех
  семи формах (предложение цены, запрос фото, лист ожидания, продажа, подбор, корзина, подписка). Теперь
  ввод и согласие остаются; без JavaScript форма по-прежнему отправляется и показывает введённое. С
  JavaScript введённые имя, телефон и почта не попадают в разметку страницы — Вебвизор их не видит (§9).
- **Понятные ошибки.** Сообщения по-русски и у своего поля (озвучиваются экранным диктором), успех
  объявляется и получает фокус; телефон, длины, сумма предложения и источник подписки проверяются так же
  строго, как в БД (0029), — правильно заполненная форма не упирается в отказ базы.
- **Корзина** без «Ориентировочно 0 ₽», когда все цены по запросу; недоступные предметы называет по имени.
- **Витрина.** На экране 320 px ничего не обрезается; иконки шапки, меню, ссылки подвала и фасеты — не
  меньше 24 px; порядок заголовков в поиске; ссылки в юридических текстах подчёркнуты (текст не менялся),
  у юридических страниц свой canonical и `og:url`; статьи с датой в будущем не видны до этой даты;
  лендинги без «в наличии» в описании по умолчанию; у предмета в резерве пометка идёт первой в
  описании; испорченное хранилище браузера (корзина, избранное, просмотренные) больше не роняет страницу.
- **Проверка.** Юнит-тестов 1716, e2e 92 из 92, визуальные снимки обновлены осознанно (отступы шапки,
  фасетов и подвала); на проде страницы отвечают, Метрика по-прежнему грузится только после согласия,
  ошибок выполнения нет.

### [0.16.6] — 2026-12-07 · 60fa3b1
Полный тест проекта, волна исправлений 2 (часть 2): правила, которые держала только админка, теперь держит
БД. Миграция 0029 проверена локально (pgTAP 174 → 293) и применена в боевой БД 2026-12-07 (MCP
`apply_migration` с `lock_timeout` 5 с; объекты сверены, новых предупреждений advisors нет); затем код
выкачен в `main`.
- **Роли (0029).** Менеджер мог через прямой запрос к БД назначить себя владельцем, выдать роль owner
  кому угодно и понизить или удалить владельца — и получить выгрузки CSV и удаление подписчиков. Теперь
  роли меняет только владелец, свою роль не меняет никто, последнего владельца не понизить и не удалить
  (§5, §10). В боевой БД сейчас один пользователь — владелец.
- **Переадресации.** Таблица старых адресов принимает только адреса страниц витрины, а прокси
  перепроверяет цель по тому же белому списку и строит адрес от своего домена: переход на чужой сайт через
  обратный слэш, таб или перевод строки невозможен (§8).
- **Адреса (slug) в БД.** CHECK на предметах, справочниках и статьях — то же правило, что в админке
  (0.16.5); совпадение правил держит юнит-тест.
- **Заявки и подписки.** Прямая запись в обход сайта больше не принимает заявку без имени и контакта, с
  датой задним числом, с неопубликованным предметом или с полями чужого типа (§9). Лимитер и уведомление
  в Telegram прямая запись по-прежнему обходит — закрыть это можно только записью заявок сервисным ключом.
- **Хранилище фото.** Админ загружает файлы только по путям `items/<id>/…` и `journal/<id>/…`.
- **Проверка.** Юнит-тестов 1526, pgTAP 293, e2e 81 из 81; на проде страницы отвечают как раньше, ошибок
  выполнения нет.

### [0.16.5] — 2026-12-07 · 5b28256, 609a9f2, 95db566
Полный тест проекта, волна исправлений 2 (часть 1) и включение Яндекс Метрики. Миграций нет.
- **Форма предмета больше не откатывает правки.** После «Сохранено» выпадающие списки (статус, раздел,
  эпоха, мастер, состояние, валюта) показывали прежние значения, и повторное сохранение возвращало их —
  опубликованный предмет мог снова стать черновиком. Причина — сброс формы React 19 после действия.
  Теперь форма после сохранения показывает то, что в базе, а при ошибке — то, что ввёл владелец; так же
  форма статьи (смена обложки не стирает несохранённый текст) и строки справочников (§10).
- **Проверка полей.** Размеры и вес — только положительные, годы — от 1 до текущего и «с» ≤ «по»; ошибки
  по-русски рядом с полем. Адрес (slug) у предметов, справочников и статей — одно правило
  (`lib/validation/slug.ts`): «Ваза Мейсен» → `vaza-meisen`, пробелы, `/` и `..` не проходят. Ошибка CHECK
  называет настоящую причину, а не «цену по запросу».
- **Яндекс Метрика включена** (решение владельца). Политика конфиденциальности (разделы 1, 4, 7) описывает
  Метрику с Вебвизором, cookie `reliqua_ft` и отзыв согласия; выключатель `NEXT_PUBLIC_ANALYTICS_OFF` снят.
  Проверено на проде: до согласия запросов к Яндексу и cookie нет; после «Принять все» — `tag.js`, `_ym_*`,
  `reliqua_ft`; после «Только необходимые» cookie удалены и счётчик больше не грузится.
- **Проверка.** Юнит-тестов 1462, e2e 81 из 81; на проде ошибок выполнения нет.

### [0.16.4] — 2026-12-07 · 78216e6, 5377da9, bb10328, 8a567a8, b1d0aa8, 40458fb, ba0d5f1, fed6ce6, 718cc36, b10dba1
Полный тест проекта, волна исправлений 1 (часть 3): админка и SEO. Миграций нет.
- **Админка говорит правду.** Действие, не задевшее ни одной строки, отвечает «… не найден — обновите
  страницу», формы показывают «Сохранено» только при успехе, вход различает неверный пароль, лимит попыток
  и недоступный сервер. Сбой чтения из БД — экран «Не удалось загрузить данные» с повтором, а не пустой
  список; меню на телефоне не прокручивает страницу вбок (§10).
- **Карточка предмета в поиске.** Заголовок без двойного бренда, описание из текста предмета (120–160
  символов, без цены), Product без Offer, с `@id`, `url`, состоянием.
- **Лендинги и каталог.** Раздел, эпоха и мастер без опубликованных предметов — `noindex, follow` и вне
  sitemap; у каталога canonical по фильтру (один фасет лендинга — на лендинг); в подвале колонка «Разделы»,
  в карточке — ссылки на раздел и эпоху; sitemap с датами и фото. В боевой БД у предметов нет мастеров и
  эпох — их лендинги пока закрыты от индекса (§14).
- **Весь сайт.** `og:url` равен canonical на каждой странице, иконки по конвенции Next (favicon.ico,
  apple-icon), логотип и разметка статей журнала, robots без `Disallow: /cart` и с `ysclid`, `utm_referrer`;
  реквизиты-заглушки не показываются в подвале (общая проверка с `check:launch`); IndexNow получает старые
  адреса предмета при смене slug и архиве; правка разделов обновляет подвал на всех страницах, правка
  предметов — `/brands`.
- **Проверка.** Юнит-тестов 1406, e2e 77 из 77, визуальные 8; на проде: sitemap 106 адресов (9 разделов,
  261 фото с `/media`), пустой мастер — `noindex`, `/favicon.ico` 200, ошибок выполнения нет.

### [0.16.3] — 2026-12-07 · b8a9c69, c2b9237, 58aee32, 2e342ff, 996b905, 6b07890, c49c339, eabe314
Полный тест проекта, волна исправлений 1 (часть 2). Миграция 0028 проверена локально (pgTAP) и
применена в боевой БД 2026-12-07 (MCP `apply_migration`, новых предупреждений advisors нет), затем код
выкачен в `main`.
- **Фото с домена сайта.** Хост Supabase Storage запрещает индексацию (`X-Robots-Tag: none`), и фото
  не попадали в Яндекс и Google Картинки. Теперь витрина и JSON-LD отдают их как `reliqua.ru/media/…`:
  WebP или исходный формат по `Accept`, без обрезки, кеш браузера на год и CDN Vercel на сутки; функции
  — во Франкфурте, рядом с БД (§8). Проверено на проде: 200, повторный запрос — HIT, неизвестный файл — 404.
- **Используемый справочник не удаляется (0028).** Раньше удаление раздела, эпохи, мастера, материала
  или техники молча снимало их со всех предметов. Теперь БД отказывает, а админка пишет, сколько
  предметов используют запись; свободная запись удаляется, витрина ревалидируется.
- **Заявки не теряются молча.** Сбой поиска предмета больше не выглядит как «предмет недоступен»;
  отказ вставки пишется в журнал один раз на заявку; в журнале только `scope` и код ошибки — ни
  контактов, ни текста заявки (тест-страж — белый список вызовов). Тихие места — Telegram, лимитер,
  карта редиректов — теперь видны в журнале.
- **Ловушка для ботов** во всех семи публичных формах: заполненное скрытое поле — «успех» без записи и
  уведомления (§9).

### [0.16.2] — 2026-12-07 · 23abed9, d1213fb, 73a6869, e6cd0c5, 7944a5e, 7b21c1b
Полный тест проекта, волна исправлений 1 (часть 1). Миграция 0027 проверена локально (pgTAP) и
применена в боевой БД 2026-12-07 (MCP `apply_migration`), затем код выкачен в `main`.
- **Удалённое фото уходит из хранилища (0027).** Удаление фото, черновика и замена обложки статьи
  молча оставляли файл в bucket: у админа не было права SELECT, и Storage не находил, что удалять.
  Теперь файл удаляется, а если не удалось — админка так и говорит, сбой в логе. Для 40 старых
  файлов-сирот — скрипт `cleanup-orphan-images.mjs`: по умолчанию только отчёт; не удаляет ничего,
  если набор используемых путей неполон или используемый путь не найден в bucket (§12).
- **Сбой базы не выглядит как «страницы нет».** Раньше при сбое Supabase карточка предмета отвечала
  404, каталог — «ничего не найдено», а sitemap выходил пустым. Теперь упавший запрос — исключение:
  плановая регенерация оставляет прошлую страницу, сборка падает с именем запроса, 404 — только когда
  строки действительно нет; запрос к базе ограничен 8 с (§8).

### [0.16.1] — 2026-12-06 · 23244c3, 5c406c7
Полный тест проекта, шаг 1: закрыты уязвимости боевых зависимостей. Миграций нет.
- **Зависимости.** Next.js 16.2.9 → 16.4.6, zod 4.6.7, транзитивные sharp, postcss, nanoid,
  browserslist: `pnpm audit --prod` показывал 39 предупреждений (5 критических, 17 высоких), теперь
  ни одного. React остался 19.2.4. В инструментах разработки (vitest, vite и др.) предупреждения ещё
  есть — в боевую сборку они не попадают, обновление отдельной задачей.
- **OG-картинка предмета.** В Next 16.4 `next/og` отказывается грузить картинки с локальных и
  внутренних адресов (защита от SSRF), и ошибка роняла весь ответ. `ogCoverSrc` передаёт в карточку
  только публичные адреса: на витрине фото на месте, в локальном стеке и CI карточка без фото (§8).
- **Проверка.** Таблица маршрутов сборки та же; ревалидация по вебхуку (включая шаблоны с route
  group), 404 с `noindex`, редиректы `proxy.ts` и заголовки безопасности работают как раньше;
  юнит-тестов 650, pgTAP 142, e2e 75 из 75, пятикратный прогон e2e без «мигания».

### [0.16.0] — 2026-12-06 · f191daf, a1efa6b, 69aad64, 5540435, 6520470, bccfeaf, 0bc1d1a, d61e056, 38d8008, dc3eab8, ee6e638, ec33914, 9349646, bdc3cde, 8306917, 66411a3, 7f62e60
Фаза 4: админка владельца. Миграции 0024–0026 проверены локально (pgTAP) и применены в боевой БД
2026-12-06 (MCP `apply_migration`; объекты сверены с локальной БД, новых предупреждений advisors
нет); затем код выкачен в `main`.
- **Журнал.** Статьи пишутся в админке: черновик и публикация, превью как на сайте, обложка без
  обрезки; витрина и IndexNow узнают сразу, смена адреса опубликованной статьи — 308.
- **Заявки.** Фильтры по статусу и типу, страницы, выгрузка CSV для Excel (только владелец).
  Резерв из карточки заявки: «Зарезервировать» (всё или ничего), «Продано», «Снять резерв»;
  корзина пишет `item_id` в снимок.
- **Подписчики.** Список, удаление по отзыву согласия (152-ФЗ), CSV.
- **Мастера.** Поля бренда в справочнике: имя латиницей, страна, год основания, девиз, биография,
  «в топе»; ревалидация страницы мастера и брендов.
- **Фото.** Сжатие в браузере без кадрирования, размытое превью на витрине, лимиты bucket; обложка
  всегда первое фото — админка показывает порядок, как витрина. Старые фото — скриптом бэкфилла.
- **Списки.** Общая пагинация для каталога и админки.
- **Итоговое ревью.** Резерв: единый порядок блокировок (заявка → предметы → резервы), правка фото
  блокирует предмет, у резервов нет прав на удаление, заявку с резервами удалить нельзя; «Сделка» и
  «Отказ» вручную не ставятся, пока у заявки активный резерв. Даты в админке — по Москве; выгрузка
  CSV при сбое или превышении лимита падает целиком, а не отдаёт неполный файл. Проверки id и путей
  в действиях админки, белый список справочников.
- **Админка без `loading.tsx`.** После действия (новое фото, снятие резерва, «Создать») страница
  иногда не обновлялась до следующего клика: React терял сигнал приостановленного перехода внутри
  Suspense-границы `loading.tsx`. Файл удалён, индикатор перехода — в меню (`useLinkStatus`);
  от этого же «мигали» e2e админки в CI (§10).
- **Юнит-тесты без «мигания».** Таймер фокуса формы «Запросить фото / видео» снимается при
  размонтировании: раньше он мог сработать уже после разбора тестового окружения и ронял прогон
  при зелёных тестах (так упал CI на правке документации).
- **Выкатка.** `main` = `7f62e60`, боевой деплой проверен обходом: 132 страницы из sitemap отвечают
  200, фото грузятся, закрытые таблицы анонимно не читаются, ошибок выполнения нет.

### [0.15.0] — 2026-12-06 · 3e913b3, 5abf534, 3a0d71b, 2108a8c, bcabdb9, c5a57f0, 1e3f02a, d14e02c, 087cf8c, 9f889d8, 8f77c4d, 6bc7ef0, ffbed95, 1c92f1b, 7db8ea7, e37f178, 8cfb0b7, 6cc3340, f9aadd3, 2e6c4d1, a2dba97, d2a9205, f018eeb, 6a365b8, 05d9930, 2d424b0, 1eb5809, 38725da, e8a27e1, 7ee1319, 0c1a4c0, fe7901d, d757527, 4cce3a0, cd1bdab
Фаза 3: витрина уровня топ-галерей. Миграций нет.
- **Фото предмета.** Лента со свайпом, лайтбокс на `<dialog>` с зумом, клавишами и свайпом; фото по
  порядку из админки (обложка первой). Картинки берутся прямо из Supabase render (`images.loaderFile`),
  без второй трансформации на Vercel; `/_next/image` больше не проксирует Storage.
- **Карточка.** «Вес», блок «Состояние» со ссылкой на запрос фото; на телефоне липкая «Приобрести»
  (не перекрывает cookie-баннер); «Поделиться» (системное меню / Telegram / ВК / копирование);
  мессенджеры с готовым текстом — появятся, когда владелец даст каналы.
- **Журнал и лендинги.** RichText: списки, жирный, курсив, ссылки (белый список адресов), цитаты;
  заголовок больше не глотает абзац; журнал рендерится через RichText.
- **SEO.** OG-картинка предмета без цены и без обрезки; плитки разделов на главной ведут на лендинги;
  пути с `\` / `%5C` — 308 (выкачено в прод раньше, `3e913b3`).
- **Сборка.** Шрифты в репозитории (`next/font/local`), Playfair переименован в Reliqua Display по OFL.
- **Дизайн-ревью.** 27 замечаний, 11 исправлено: блок подписки на главной не шире экрана телефона,
  полоса преимуществ переносится, «Разделы коллекции» без пустой плитки, склонение «предмет/предмета/
  предметов», поле касания ≥ 24 px у тихих ссылок, подписи у `<nav>`; новые снимки `item-mobile` и
  `journal`. 8 пунктов переданы владельцу (§14).
- **Доступность.** Лента фото — карусель с озвучкой «Фото k из n»; видимые подписи и `autocomplete`
  у полей форм; фокус после «Отмены» и после отправки; контраст ошибок `red-700`; общий видимый
  фокус (бронзовый); липкая панель не закрывает фокус.
- **Итоговое ревью.** Лента фото не озвучивает промежуточные номера при плавной прокрутке; у полей
  заявки в корзине видимые подписи; номер WhatsApp с 8 нормализуется в 7; «Поделиться» засчитывает
  цель только после успешного `navigator.share` и копирует ссылку при отказе; липкая панель следит
  только за scroll и resize; `tsc --noEmit` починен в тестах и добавлен в CI.

### [0.14.1] — 2026-12-06
Выключатель аналитики перед привязкой reliqua.ru (решение владельца): `NEXT_PUBLIC_ANALYTICS_OFF=1`
в `.env.production` держит Метрику, GA и cookie источника визита выключенными и на своём домене,
пока в политике конфиденциальности нет абзаца о них. Миграции 0021–0023 применены в боевой БД.
reliqua.ru привязан к Vercel (`www` и `antik-one.vercel.app` → 308 на reliqua.ru);
`NEXT_PUBLIC_SITE_URL` и `INDEXNOW_KEY` в `.env.production`; CI держит свой адрес сайта.

### [0.14.0] — 2026-12-06 · `4466879`, `efad484`, `c385faa`, `9adfda6`, `5967c19`, `ef9529c`, `da8a707`, `7a3c287`, `5f18128`, `0536716`, `e64296a`, `ec95d1c`, `c1c997f`, `c5ce1bf`, `c6d4982`, `0679943`, `3f82a82`, `67a90e0`, `be02a12`, `01cf91d`, `9198f2d`, `52bf6d4`, `e7aae61`, `641b057`, `4004dfc`, `06b4bc3`, `4665a43`, `a7f341d`, `11793c2`, `cd84a00`, `4bec08a`
Фаза 2: код готов к запуску на reliqua.ru. Миграции 0021–0023 проверены локально (pgTAP) и
применены в боевой БД 2026-12-06 (MCP `apply_migration`, новых предупреждений advisors нет);
затем код выкачен в `main`.
- **Вход.** Адрес возврата `next` проверяет `safeNextPath` (разбор URL, только этот сайт;
  отсекает `//`, `/\`, табы и приёмы с точками).
- **404 без стриминга.** Корневой `app/loading.tsx` удалён (из-за него ответ был 200 до
  `notFound()`); индикатор — `PageSpinner` у каталога и поиска; несуществующие slug дают 404
  и один `noindex`.
- **Поиск и индексация.** `robots.txt` — route handler с Clean-param для Яндекса;
  `X-Robots-Tag: noindex` на копиях `*.vercel.app`; IndexNow (`lib/indexnow.ts`, ключ
  `INDEXNOW_KEY`) после ревалидации и действий админки.
- **Ревалидация.** `/api/revalidate` принимает стандартный Supabase DB-webhook, секрет в
  заголовке `x-revalidate-secret`.
- **Честные отзывы (0021).** Источник, ссылка, признак проверки; рейтинг в JSON-LD — от пяти
  проверенных; раздел «Отзывы» в админке. В боевой БД демо-отзывы сняты с публикации, 6
  демо-предметов переведены в черновики (решение владельца).
- **Контакты.** Выдуманные контакты убраны: поля `null`, пока владелец не даст настоящие;
  `pnpm check:launch`.
- **Согласие и аналитика.** «Принять все» / «Только необходимые»; Метрика (114910294) и GA
  только после согласия и на своём домене сайта; цели заявок, подписки и кликов по контактам.
- **Отзыв согласия.** «Настройки cookie» в подвале снова открывают баннер с текущим выбором —
  согласие можно изменить или отозвать в любой момент (152-ФЗ). «Принять все» → «Только
  необходимые» сразу удаляет куку атрибуции, а если счётчики уже загружены — перезагружает
  страницу, и дальше аналитики нет; цели без согласия не уходят. Новых ключей в хранилище нет.
  Закрыт хвост «нет интерфейса для смены выбора».
- **Атрибуция (0022).** Источник первого визита (UTM, yclid/gclid, реферер) в
  `inquiries.attribution` / `subscribers.attribution`, виден в админке и Telegram; не блокирует заявку.
- **Лист ожидания (0023).** Предмет в резерве — «В резерве» и форма «Сообщить, если
  освободится»; корзина принимает только `in_stock`. Закрыт хвост про `BuyButton` и `reserved`.
- **Снимок витрины.** `supabase/seed.test.sql` пересобран с боевой БД: 30 опубликованных предметов, отзывов 0,
  все цены «по запросу». Визуальные снимки Playwright обновлялись осознанно: в задаче 8 — подвал
  без выдуманных контактов; при слиянии «Настроек cookie» — нижняя строка подвала во всех шести
  и каталог под новый сид (30 предметов вместо 36, нет фасета «Цена»); в итоговой волне — главная
  (обычная и мобильная) без блока отзывов: опубликованных отзывов в снимке нет.
- **e2e в облачном контейнере** находят Chromium через стабильный симлинк
  `/opt/pw-browsers/chromium` (путь с номером ревизии устаревал).
- **Итоговое ревью.** Инбокс заявок не падает от строк, записанных мимо сайта (нормализация
  атрибуции и снимка корзины, ошибки запросов админки в лог); zod ушёл из клиентского бандла;
  0021/0022 ужесточены (источник у опубликованных отзывов, insert-политики — только то, что пишет
  сайт); лендинги снова ревалидируются по вебхуку (route group в шаблонах), секрет — по
  SHA-256; Вебвизор не пишет админку и вход, `ym-disable-keys` на полях с ПДн, заголовки
  `nosniff` и запрет фреймов в админке; без `priceRange` в разметке; баннер называет Вебвизор и
  GA, старое согласие «1» спрашивается заново, аналитика — только на своём домене, отзыв
  удаляет куки счётчиков; `check:launch` требует почту и сверяет хост; индикатор загрузки в
  админке.

### [0.13.0] — 2026-12-06 · `624abbc`, `910cb9b`, `49ef5bf`, `5a21108`, `300aad4`, `4761159`, `7a14848`, `d2e250e`, `40399dc`, `11bc696`
Фаза 1: безопасность данных. Миграции 0017–0020 применены в боевой БД 2026-12-06
(MCP `apply_migration`, новых предупреждений Supabase advisors нет); у всех предметов
цена «по запросу», цен в БД не осталось. Код выкачен в `main`.
- **Тесты не ходят в прод.** Playwright отказывается стартовать, если env или
  сборка указывают на удалённый Supabase (`E2E_ALLOW_REMOTE=1` — осознанный обход).
  Локальный стек (`supabase/config.jsonc`), публичный снимок витрины и локальный
  владелец для сидов, pgTAP-тесты; CI поднимает всё это сам.
- **Архив вместо удаления (0017).** Даты публикации, продажи и архива ставит
  триггер; опубликованный предмет удалить нельзя ни из админки, ни из БД —
  только «Архив». Удаляются лишь черновики.
- **Редиректы со старых адресов (0018).** Смена slug и архив опубликованного
  предмета сохраняют старый адрес; `proxy.ts` отдаёт 308, при сбое Supabase сайт
  работает без редиректов.
- **Сохранение предмета одной транзакцией (0019).** `save_item` пишет предмет,
  материалы и техники разом (отсутствующий ключ в payload сохраняет значение, явный null очищает); обложка меняется одним запросом, чужое фото
  отклоняется; ошибки сохранения показываются в админке по-русски.
- **Цена «по запросу» не утекает (0020).** У таких предметов цена не хранится:
  констрейнт БД, проверка в Zod, новые предметы по умолчанию «по запросу».
- **Админка.** Превью фото без обрезки (`object-contain`), заявки типа
  «подбор» подписаны «Подбор».
- **Итоговое ревью.** Алиасы снимаются при занятии адреса; бэкфилл дат; частичное
  сохранение предмета; `next` после входа проверяется; сиды защищены от запуска не
  на локальной БД; CI: `supabase/setup-cli` 3.5.0, права `contents: read`.

### [0.12.0] — 2026-12-06
Курс на «лучшую антикварную витрину России»: инструменты и позиционирование.
- **Синхронизация.** Ветка сессии пересобрана от `origin/main`: локальный чекаут
  снова отставал на версию, а единый `CLAUDE.md` (0.11.0) и скиллы лежали в
  невлитых ветках. Влиты оба.
- **Скиллы и агенты.** Подключены 20 vendored-скиллов (`.claude/skills/`, см.
  README там же). Добавлены проектные агенты `.claude/agents/`:
  `reliqua-guardian` (ревью против правил §2), `supabase-migrator`, `seo-ru`,
  `lead-funnel-qa`. Карта «задача → скилл/агент» — §16.
- **Позиционирование.** RELIQUA — витрина и галерея, не магазин (правило §2.6):
  заголовки документов, тип организации в JSON-LD `Store` → `ArtGallery`.
  Механика «Приобрести» → корзина → заявка не менялась.
- **Решения владельца.** Онлайн-оплаты не будет; все цены «по запросу»; домен —
  reliqua.ru. Общий план работ — `docs/plans/2026-12-06-vitrina-roadmap.md`.

### [0.11.0] — 2026-08-06
Единый `CLAUDE.md`: вся документация проекта и история версий в одном файле.
`AGENTS.md` стал указателем на него. Добавлены хуки Claude Code: `SessionStart`
напоминает прочитать файл, `Stop` — обновить историю версий, если в сессии
менялся код.

### [0.10.0] — 2026-08-06 · `bfe4ae0`
Крупная правка витрины по замечаниям владельца.
- **Карточка предмета.** Один главный CTA «Приобрести» (кладёт предмет в
  корзину и открывает оформление); «Запросить предмет», «Сделать предложение» и
  «Добавить в подборку» как отдельные кнопки убраны. Под кнопкой две тихие
  ссылки: «Предложи свою цену» и «Запросить фото / видео». «Эпоха» и «Год
  создания» свёрнуты в одну строку «Датировка». Размеры без буквенных
  префиксов: `120 × 60 × 75 см`; добавлено поле «Длина» (`length_mm`).
- **Поиск по всему сайту.** Лупа в шапке → оверлей → `/search`. Раньше страница
  поиска существовала, но поля ввода не было нигде. Выдача делится на предметы
  и статьи журнала; для журнала добавлен tsvector и триграммный индекс.
- **Корзина.** «Подборка» стала полноценной корзиной — заявка сразу на
  несколько предметов. Отдельный шаг `/checkout` убран, редирект на `/cart`.
- **Разделы коллекции.** Девять разделов вместо шести, набор берётся из БД.
  Колонка `categories.is_visible` отделяет «существует» от «показан».
- **Чистка.** Снята тема доставки и страхования (полоса над шапкой, плитка
  гарантий, значок на карточке, два вопроса FAQ, блок на странице гарантий).
  С главной убраны подзаголовок героя, «Кураторские подборки» и «Магазин по
  эпохам»; подборки удалены целиком вместе с разделом админки. «Архив
  проданного» убран, `/prodano` редиректит в каталог — страницы самих проданных
  предметов остались. В «О галерее» убран показатель «1 / 1», текст «Экспертиза
  и подход» заменён.

### [0.9.0] — 2026-07-01 · `9fb0287`, `4beb24c`, `5a6c40d`
Подборки, богатая главная, структурные лендинги и консьерж (ориентир —
pucescollection). Убран тейк «возврат 14 дней», заменён на «Персональный
подбор».

### [0.8.0] — 2026-06-30
Контент и SEO. Вводные тексты лендингов, +7 гидов в журнал, +5 отзывов,
SEO-мета и провенанс для 15 предметов, FAQ с 8 до 13 вопросов. OG-картинки:
дефолтная, карточки журнала, large twitter card. Журнал переверстан в
журнальные строки с настоящими тематическими обложками. Зафиксировано правило
«фото предметов не обрезаем». Убран выдуманный год основания «1999» и заявления
о стаже.

### [0.7.0] — 2026-06-30 · `7872941`, `5661bea`
Админка: расширенный инбокс лидов, alt-тексты изображений, редактирование
справочников, мобильная навигация, активные ссылки, поиск и миниатюры в списке
предметов, переупорядочивание фото.

### [0.6.0] — 2026-06-30 · `4f49747`, `5228148`
Соответствие 152-ФЗ (согласия, политика, оферта, cookie-баннер), аналитика
(Яндекс.Метрика, GA), SEO-схемы, страницы ошибок, ISR, rate limit,
a11y-тесты, непрозрачная мобильная шапка.

### [0.5.0] — 2026-06-30 · `c8ce7c9`, `fd51879`, `36056eb`, `24d6976`, `3d391d1`
Ребрендинг в RELIQUA: светлый редакционный дизайн, фуллскрин-герой с интерьером
галереи, крупный вордмарк. Правки по аудиту (a11y, SEO, CRO, перф, дизайн).

### [0.4.0] — 2026-06-30 · `549d195`, `313bfc9`, `39c54ab`
CRO-слой: доверие, удержание, продажи и SEO-конверсия. Правки по код-ревью и
безопасности, починка путей браузеров Playwright в CI.

### [0.3.0] — 2026-06-29 · `192cb56`, `864cb98`, `e4b5d8a`, `791a112`
Премиум-редизайн витрины («Gallery Noir»), каталог из 15 предметов, раздел
брендов (20 мануфактур с SEO-описаниями), тесты: Vitest + Playwright + CI.

### [0.2.0] — 2026-06-29 · `7b701eb`, `b55126b`, `4f7587e`
Админ-панель и корзина-лайт. Исправления адверсариального ревью (13 из 14),
подключение живого Supabase, хардинг по advisors, готовность к деплою.

### [0.1.0] — 2026-06-29 · `890b927`
Фундамент: Next.js + Supabase, схема БД с RLS, каталог, карточка предмета,
SEO-лендинги, поиск на Postgres.

---

## Регламент работы с этим файлом

### В начале сессии

1. Открыть `AGENTS.md` и прочитать профильные разделы этого справочника. Общение с владельцем —
   только на русском (явное указание владельца).
   Для текущего этапа сначала прочитать `docs/WORKSTATE.md`, затем выбранную задачу;
   всю историю версий без необходимости не загружать.
2. **Синхронизировать репозиторий перед любыми выводами о коде:**
   `git fetch origin && git status`. Локальный чекаут может отставать от
   `origin/main` — однажды это уже привело к плану работ, которые давно сделаны.
3. Сверить версию в шапке и `package.json` с историей изменений кода.
   Коммиты документации не меняют версию. Фактический выпуск сверять отдельно
   по [инструкции для REG.RU](docs/plans/2026-12-16-reg-ru.md).

### В конце сессии

Если менялся код, обновить «Историю версий» по следующим правилам.

- новый заголовок `### [x.y.z] — ГГГГ-ММ-ДД · <хэши>` **сверху** списка;
- что изменилось — по смыслу, а не пересказом диффа;
- поднять `Текущая версия` в шапке и `version` в `package.json`;
- если менялись правила, структура, схема БД, миграции, env или команды —
  обновить соответствующий раздел выше, а не только историю.

После завершённого этапа обновить `docs/WORKSTATE.md`: фактические результаты проверок,
ограничения и следующий шаг. Зафиксировать работу в `main`, отправить в GitHub и
проверить удалённый SHA; состояние рабочего каталога и переписка не заменяют сохранение.

Нумерация: `x` — смена продукта, `y` — заметная функциональность или правка
витрины, `z` — мелкие исправления.

### Автоматизация

Хуки в `.claude/settings.json`:

- `SessionStart` — указывает на карту задач и показывает текущее
  состояние ветки;
- `Stop` — один раз за сессию напоминает дописать историю версий, если код
  менялся, а `CLAUDE.md` — нет.

Скрипты лежат в `.claude/hooks/`. Хуки — страховка, а не замена регламенту.

### 10 декабря 2026 — рабочий прототип

Новые поступления подняты под первый экран. Начиная с 0.24.0 в карточке и мобильной панели для предметов с ценой по запросу используется «Запросить стоимость». Форма поясняет, как галерея ответит.

### Визуальная доработка прототипа

На главной уменьшена высота обложки, усилен контраст ссылки в каталог. В карточках увеличены подписи и площадь фотографии на телефоне.
