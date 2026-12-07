-- =====================================================================
-- Поиск по журналу — вторая половина «поиска по всему сайту».
--
-- Тот же нативный Postgres-подход, что и у предметов: tsvector с русской
-- конфигурацией + pg_trgm как запасной вариант для опечаток. Отдельная RPC
-- не нужна: слой lib/queries обращается к колонке напрямую через textSearch,
-- RLS отдаёт только опубликованные статьи.
-- =====================================================================
alter table journal_posts
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('russian', coalesce(title_ru, '')),   'A') ||
    setweight(to_tsvector('russian', coalesce(excerpt_ru, '')), 'B') ||
    setweight(to_tsvector('russian', coalesce(body_ru, '')),    'C')
  ) stored;

create index if not exists journal_posts_search_idx
  on journal_posts using gin (search_tsv);

-- Опечатки в заголовке («гжель» → «гжел»): триграммы, как у items.title_ru.
create index if not exists journal_posts_title_trgm_idx
  on journal_posts using gin (title_ru gin_trgm_ops);
