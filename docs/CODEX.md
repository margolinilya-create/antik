# RELIQUA · Новая сессия Codex

Открой локальный проект **Reliqua**. В GitHub он называется
[`margolinilya-create/antik`](https://github.com/margolinilya-create/antik).
Работа идёт в `main`. История чата для продолжения не нужна.
Начни с [AGENTS.md](../AGENTS.md) и [WORKSTATE.md](WORKSTATE.md).

## Первые минуты

В корне рабочей копии выполни

```sh
git fetch origin && git status -sb
git log -1 --oneline
git diff --stat
git diff --cached --stat
```

Если ветка отстаёт и рабочее дерево чистое, обнови `main` через
`git merge --ff-only origin/main`. При расхождении изучи обе стороны.
Сохраняй чужую работу. Не затирай локальные изменения или неотправленные
коммиты. Если нет доступа к GitHub, отметь, что сравнение с сервером недоступно.

Для этой копии на Mac в новом терминале можно выбрать уже установленный Node
и локальную Supabase CLI. В свежем клоне эти каталоги отсутствуют. Тогда выбери
версию из [.nvmrc](../.nvmrc) через доступный менеджер Node и проверь Corepack.

```sh
if [ -x .codex/runtime/node22/bin/node ]; then
  export PATH="$PWD/.codex/runtime/node22/bin:$PATH"
fi
if [ -x .codex/runtime/supabase-3.5.0/supabase ]; then
  export PATH="$PWD/.codex/runtime/supabase-3.5.0:$PATH"
fi
node --version
corepack pnpm --version
```

На дату перехода это Node **22.24.0** и pnpm **10.34.10**.
Проверяй [.nvmrc](../.nvmrc) и `packageManager` в [package.json](../package.json).
Установщик проверяет именно Node 22. Перед установкой зависимостей, загрузкой
образов Docker или полной сборкой проверь свободное место через `df -h .`.
При новой установке или после смены
зависимостей выполни `node scripts/setup-codex.mjs`. Он ставит зависимости
по lockfile и создаёт отсутствующий `.env.local` по [.env.example](../.env.example).
Уже существующий файл сохраняет.

Для повторного запуска достаточно проверить окружение. Запускай сервер только
если задаче нужен предпросмотр.

```sh
node scripts/codex-status.mjs
```

[Скрипт статуса](../scripts/codex-status.mjs) показывает ветку, расхождение
с последним полученным upstream, имена переменных, режимы dev/build и наличие
Docker. Он не выполняет fetch и не проверяет работоспособность локальной БД.
При ошибке окружения проверь переменные процесса и файлы `.env*` без печати
значений. Пустой файл не переопределяет канонический URL из `.env.production`.

## Выбрать режим

### Интерфейс без базы

При `dev=ui` и `build=ui` можно проверить вёрстку, навигацию и пустые состояния.
Запуск на Mac — `corepack pnpm dev --hostname 127.0.0.1`, адрес по умолчанию
[localhost:3000](http://127.0.0.1:3000/). Пустой каталог в этом режиме ожидаем.
Для существующих заявок и реальных данных используй админку только в рамках
запроса владельца.

### Локальная база и браузерные тесты

Нужны Docker, Supabase CLI и Chromium для Playwright. [CI](../.github/workflows/ci.yml)
использует CLI 3.5.0. Проверь доступное место и занятость портов. Сначала
убедись, что работаешь с тестовым стеком именно этого проекта.

```sh
supabase --version
supabase start -x studio,mailpit,edge-runtime,logflare,vector,supavisor,realtime,postgres-meta
supabase test db
```

Подключи к приложению только локальные `NEXT_PUBLIC_SUPABASE_URL` и
`NEXT_PUBLIC_SUPABASE_ANON_KEY`. Переноси их из локального статуса напрямую
в приватное окружение, не печатай ключи. Имена для выборки показаны в шаге
`Point the app at local Supabase` в CI. Для E2E укажи
`NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4187`, оставь адрес Storage пустым
и внешние уведомления выключенными. Снова проверь `node scripts/codex-status.mjs`
и режим `local-db`. Playwright использует уже собранное приложение.

```sh
corepack pnpm build &&
corepack pnpm exec playwright test smoke.spec.ts --trace off
```

Новые тестовые данные бери из локальных фикстур. `supabase db reset` пересоздаёт
локальную базу и удаляет изменения в ней. Не выполняй его как обычный шаг запуска.
Не подключай к разработке ключи, базу или хранилище REG.RU и старого Supabase
Cloud. Не включай `E2E_ALLOW_REMOTE`. См. [защиту E2E](../tests/e2e/env-guard.ts).
Если Docker недоступен, используй режим UI и укажи, какие проверки пропущены.

### Дополнительная среда Codex Cloud

Этот вариант нужен только для отдельной работы в облаке. Проверь существующую
среду репозитория и ветку `main`. Команда установки — `node scripts/setup-codex.mjs`.
Для старта выполни `git fetch origin && node scripts/codex-status.mjs`. Для
предпросмотра в изолированной среде с пробросом порта подойдёт
`corepack pnpm dev --hostname 0.0.0.0`. После настройки проверь новый сеанс.
Не переноси туда ключи VPS, данные галереи или архивы. Публикация приложения
выполняется из доверенного окружения с настроенным доступом к серверу.

## Проверить и передать работу

| Изменение | Проверки |
| --- | --- |
| Только Markdown | `git diff --check`, `python3 scripts/check-doc-links.py` со списком изменённых файлов. В CI ожидается задача `scope`, тесты кода пропускаются. |
| Код | Ближайший тест из [карты задач](../AGENTS.md), затем `corepack pnpm test:codex`, `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`. |
| Интерфейс, формы или права | Проверить пользовательский путь, мобильную ширину, состояния ошибок и подходящие Playwright-сценарии. Для изменений схемы добавить pgTAP и проверить права. |
| Выпуск | Убедиться в успешном CI нужного SHA и выполнить [публикацию на REG.RU](plans/2026-12-16-reg-ru.md). После выпуска сверить работающую версию и изменённый сценарий. |

Обнови [WORKSTATE.md](WORKSTATE.md). Для кода выполни [регламент версий](../CLAUDE.md#регламент-работы-с-этим-файлом).
Добавляй только файлы задачи, проверь `git diff --cached --check` и содержимое
подготовленных изменений. После коммита ещё раз сравни `main` с `origin/main`.
При отсутствии чужих изменений отправь `git push origin main:main` без force.
Сверь `git fetch origin && git rev-parse HEAD origin/main` и результат CI.
В отчёте укажи, что сохранено в GitHub, какие проверки прошли, что доступно
на сайте и что осталось проверить.
