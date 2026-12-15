# Сохранность и восстановление Reliqua

Обновлено 15 декабря 2026. Опубликованный сайт продолжает использовать прежний Supabase; локальный Codex работает без базы либо с изолированным локальным стеком. Пересоздавать production БД, bucket или переносить данные ради работы в Codex не требуется. Разовая независимая копия всех текущих файлов Storage создана и сохранена; регулярные копии, копия БД и полное восстановление пока не подтверждены.

## Где что хранится

| Составляющая | Место и способ восстановления |
| --- | --- |
| Код, миграции, исходники справочника, статические файлы | [GitHub, ветка main](https://github.com/margolinilya-create/antik/tree/main), `supabase/migrations/`, `supabase/content/`, `public/`. Для восстановления фиксировать commit SHA. |
| Каталог, справочники, заявки, роли, связи и настройки данных | PostgreSQL существующего Supabase `antik-portal`. Миграции восстанавливают структуру, актуальные записи — резервная копия БД. |
| Учётные записи | Supabase Auth, схема `auth`; настройки входа, SMTP, redirect URLs и API keys восстанавливаются отдельно от SQL. |
| Фотографии | Supabase Storage, bucket `item-images`. SQL содержит ссылки и metadata; сами файлы копируются отдельно. |
| Окружение и интеграции | Production — защищённые переменные Vercel/Supabase; локально — исключённый из Git `.env.local`. Список имён: `.env.example`, `lib/env.ts`, §11 `CLAUDE.md`. Копию секретов хранить в менеджере секретов владельца. |
| Дизайн и требования | `docs/specs/`, `docs/plans/`, правила витрины в `AGENTS.md` и `CLAUDE.md`; актуальность исторических планов сверять с кодом. |

Репозиторий **публичный**. SQL с данными, выгрузки Auth, архивы, ключи, private manifests и operational отчёты хранить вне checkout и Git, даже если файл зашифрован. `supabase/seed.test.sql` и `scripts/dump-fixtures.mjs` — ограниченная публичная выборка для тестов, **не backup production**. Корзина/избранное в `localStorage` зависят от браузера и не синхронизируются резервной копией сервера.

После применения 0040 защищённая копия БД должна сохранять таблицу `item_interests`
с контактами и заметками, номера `inquiries.inquiry_no` и состояние их последовательности.
Проверить в изолированной копии связи, права и выдачу нового уникального номера.
Данные клиентов исключить из публичных примеров и тестовых наборов.

## Проверено только на чтение

Срез 13.12.2026: Supabase `ACTIVE_HEALTHY`, тариф организации Pro; 82 предмета, 434 текущих объекта в `item-images` (271 403 086 байт по metadata). У bucket `versioning_status=DISABLED`, 0 архивных версий, 0 delete markers, lifecycle configuration отсутствует.

Все 342 ссылки фотографий предметов и 52 ссылки иллюстраций клейм сопоставились с текущей metadata Storage. Затем скачаны все 434 текущих объекта; проверка байтов описана ниже. Счётчики относятся к этому срезу, не являются постоянным эталоном.

Конкретные успешные snapshots БД, последняя точка восстановления и PITR **не подтверждены**. Pro предусматривает ежедневные DB backups за семь дней, но факт тарифа не подтверждает наличие нужной копии. DB backup не возвращает удалённые файлы Storage. [Официальное описание backups](https://supabase.com/docs/guides/platform/backups).

## Выполнено: разовая копия файлов Storage

13.12.2026 сохранён приватный архив вне исходного Supabase: `reliqua-storage-backup-2026-12-13.zip`, 272 088 326 байт. Ссылка на архив и отдельный manifest переданы владельцу; приватные адреса и содержимое в этот публичный репозиторий не включаются.

- Скопированы **434/434** текущих объекта `item-images`, общий исходный размер **271 403 086 байт**, ошибок **0**.
- Полные metadata-срезы до и после скачивания совпали: **15:13:34–15:20:06 МСК**. Исходные пути, размеры, MIME, Cache-Control и SHA-256 сохранены в manifest.
- SHA-256 каждого файла проверен повторно при упаковке; source ETag/MD5 совпал для **434/434** объектов. ZIP CRC проверен для **437** записей: файлы, manifest, пустой список ошибок и README.
- SHA-256 архива: `db01897d59234f5a7483be37daf4572325a440d02669fe735969fde16bdb1e75`.
- Подтверждено успешное сохранение архива и отдельного manifest в приватном хранилище владельца.

Это копия **медиа на указанную дату**. Она не включает SQL, Auth, секреты или более ранние удалённые версии; расписание повторного копирования не создано. Восстановление в отдельный Supabase и проверка приложения после него ещё не выполнялись.

## План резервного копирования

**Команды ниже — шаблоны, здесь не запускались.** Выполнять на доверенной машине в каталоге на зашифрованном диске вне репозитория. Все `<...>` заменить; секреты передать из менеджера секретов без печати в терминал/CI. Не использовать `set -x`. Нужны Docker, PostgreSQL client и согласованная версия Supabase CLI.

1. В Dashboard существующего проекта открыть **Database → Backups**. Зафиксировать время и успешность последней копии, срок хранения и состояние PITR в приватном журнале. Выбрать согласованное окно без изменения схемы и медиа; копии БД и Storage должны относиться к одному состоянию. Если запись продолжается, нужна повторная сверка изменившихся файлов.
2. Сверить команды установленной версии. Для CLI v3 актуален `--remote`; не полагаться на неявно выбранный linked project. [CLI reference](https://supabase.com/docs/reference/cli/supabase-db-dump).

```bash
supabase --help
supabase db dump --help
supabase storage cp --help
# Переменные ниже заполняются отдельно; значения секретов сюда не вставлять.
RELIQUA_BACKUP_DIR="/<encrypted-volume>/reliqua/<timestamp>"
RELIQUA_SOURCE_REF="<source-project-ref>"
# RELIQUA_SOURCE_DB_URL — direct или session-pooler URL из Connect panel.
: "${RELIQUA_SOURCE_DB_URL:?Укажите URL исходной БД}"
umask 077
mkdir -p "$RELIQUA_BACKUP_DIR/storage"
supabase db dump --remote="$RELIQUA_SOURCE_DB_URL" --role-only -f "$RELIQUA_BACKUP_DIR/roles.sql"
supabase db dump --remote="$RELIQUA_SOURCE_DB_URL" -f "$RELIQUA_BACKUP_DIR/schema.sql"
supabase db dump --remote="$RELIQUA_SOURCE_DB_URL" --data-only --use-copy -f "$RELIQUA_BACKUP_DIR/data.sql"
supabase db dump --remote="$RELIQUA_SOURCE_DB_URL" --schema supabase_migrations -f "$RELIQUA_BACKUP_DIR/history_schema.sql"
supabase db dump --remote="$RELIQUA_SOURCE_DB_URL" --schema supabase_migrations --data-only --use-copy -f "$RELIQUA_BACKUP_DIR/history_data.sql"
```

3. Приватно проверить полноту SQL: прикладные таблицы, данные `auth`, metadata `storage`, последовательности и migration history. Обычный schema dump исключает managed schemas: пользовательские policies/triggers на `auth`/`storage` сверить с миграциями и сохранить отдельно. При неполном dump остановить приёмку копии. Если используются Vault/зашифрованные колонки, заранее сохранить root key по официальной процедуре; SQL его не содержит. Настройки Auth, webhooks, extensions и env инвентаризировать отдельно. [Backup/restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
4. Скопировать **все файлы**, сохранив пути. CLI Storage требует `--experimental`; сначала проверить результат на одном файле и затем полноту дерева. Альтернатива — официальный [S3 API](https://supabase.com/docs/guides/storage/s3/authentication).

```bash
supabase storage ls ss:///item-images --recursive --remote="$RELIQUA_SOURCE_REF" --experimental > "$RELIQUA_BACKUP_DIR/storage-list.txt"
supabase storage cp ss:///item-images "$RELIQUA_BACKUP_DIR/storage/" --recursive --remote="$RELIQUA_SOURCE_REF" --experimental
```

5. Создать приватный manifest: время/commit SHA, схемы и счётчики, bucket/path, размер, MIME, Cache-Control, SHA-256 каждого скачанного файла, настройки bucket и итог ошибок. Сверить полный список путей с БД и число скачанных файлов с Storage; обход должен включать все страницы. Список metadata и успешный exit code без проверки файлов недостаточны.
6. Зашифровать набор SQL + файлы + manifest, загрузить в независимое приватное хранилище вне исходного Supabase. Ключ расшифрования сохранить отдельно у владельца. Проверить скачивание, расшифрование и контрольные суммы. В публичный журнал допускаются только дата, результат и идентификатор копии без секретов/данных.

## План восстановления

1. Подготовить **отдельную изолированную цель** с совместимым PostgreSQL. Проверить её ref/host: это не production. Отключить внешние рассылки и реальные уведомления в цели. Не переключать reliqua.ru до приёмки. При наличии подтверждённой managed copy можно использовать [Restore to a new project](https://supabase.com/docs/guides/platform/clone-project); это отдельная операция, возможные затраты согласуются заранее.
2. Для логической копии расшифровать набор, проверить SHA-256. В пустой целевой БД подготовить extensions и managed-schema customizations. Перед импортом schema снять default grants для `anon`/`authenticated`, чтобы цель не расширила права исходной БД. При Vault выполнить процедуру переноса ключа из backup/restore guide до использования зашифрованных данных.

```bash
# RELIQUA_TARGET_DB_URL — URL отдельной пустой цели; не source/production.
: "${RELIQUA_TARGET_DB_URL:?Укажите URL отдельной цели}"
psql "$RELIQUA_TARGET_DB_URL" -X --set ON_ERROR_STOP=1 --command '
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;'
psql "$RELIQUA_TARGET_DB_URL" -X --single-transaction --set ON_ERROR_STOP=1 \
  --file "$RELIQUA_BACKUP_DIR/roles.sql" \
  --file "$RELIQUA_BACKUP_DIR/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$RELIQUA_BACKUP_DIR/data.sql"
psql "$RELIQUA_TARGET_DB_URL" -X --single-transaction --set ON_ERROR_STOP=1 \
  --file "$RELIQUA_BACKUP_DIR/history_schema.sql" \
  --file "$RELIQUA_BACKUP_DIR/history_data.sql"
```

3. В целевом Storage восстановить bucket и его настройки из manifest. Восстанавливать файлы через Storage API/CLI, не через SQL-запись в `storage.objects`. Для каждого файла использовать **точный исходный путь**, MIME и Cache-Control; placeholder ниже показывает одну операцию. При уже восстановленной metadata использовать поддерживаемую процедуру upload/upsert из официального guide, не удалять metadata вручную.

```bash
supabase storage cp "<decrypted-file>" "ss:///item-images/<original-path>" \
  --remote="<restore-target-ref>" --experimental \
  --content-type="<manifest-mime>" --cache-control="<manifest-cache-control>"
```

4. Восстановить настройки Auth/интеграций и env из приватного инвентаря. Сверить счётчики **с manifest выбранной копии**, FK, роли/RLS и доступ администратора; открыть каталог и все восстановленные изображения, повторно проверить SHA-256. Тестовую заявку отправлять только в изолированную цель и тестовый канал. Записать время восстановления и ошибки. После приёмки отдельно планировать переключение и откат.

## Локальная репетиция для админки 15 декабря 2026

Восстанавливали данные тестовых таблиц и файлы между двумя отдельными локальными
Supabase. Целевая схема 0035 собрана из миграций, вход пользователей проверен после переноса.
При таком способе миграция 0015 уже создаёт пять категорий. Импорт данных поверх них
отклонён по уникальности slug, транзакция отменена. На повторном прогоне перед импортом
проверены пустые таблицы предметов и пользователей и точное совпадение пяти стартовых
категорий в одноразовой цели. Восстановлены категории с исходными UUID и все связи.

При восстановлении полной копии схемы и данных в пустую цель не накатывать поверх
неё историю создания этих же объектов. При конфликте ключей остановить импорт и
сверить целевую схему с составом копии. Не очищать действующие справочники.
Восстановление из зашифрованного рабочего архива, перенос всех настроек Auth и проверка
доставки уведомлений остаются отдельными задачами. [Результаты репетиции](WORKSTATE.md).

## Предлагаемая политика — ещё не внедрена

- Ежедневная зашифрованная внешняя копия БД и Storage; дополнительно перед массовым импортом, миграцией или удалением. Предлагаемая ретенция: 30 ежедневных и 12 ежемесячных наборов, с доступом владельца и ограниченным доступом исполнителя.
- Первый полный тест восстановления — до отметки «backup работает»; затем ежемесячно и после изменения схемы/способа копирования. Фиксировать достигнутые RPO/RTO, не обещать нулевую потерю данных.
- Storage versioning рассмотреть как дополнительную защиту: сейчас выключено. Это public alpha; защищает будущие изменения и увеличивает объём хранения. Оно не заменяет внешнюю копию. [Object Versioning](https://supabase.com/changelog/object-versioning-lifecycle-policies).

## Что ещё блокирует подтверждённое восстановление

- Нет проверенного списка успешных snapshots и статуса PITR.
- Разовая копия медиа сохранена; для регулярных полных наборов ещё не выбраны хранилище, владелец расписания/ключа и процедура оповещения о сбоях.
- Нет подтверждённой полной копии БД, согласованной по времени с копией Storage. Текущие файлы Storage и их manifest сохранены с проверкой байтов.
- Не завершён приватный инвентарь Auth/env/integrations и возможных ключей шифрования.
- Runbook не выполнен в изолированной среде; полнота Auth, managed-schema прав и восстановление файлов ещё не приняты.
