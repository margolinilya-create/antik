-- =====================================================================
-- 0030: справочник марок фарфора (/marki).
--
-- Фабрики — существующая таблица makers (новые справочные колонки); марки,
-- источники, изображения марок и датирующие надписи — новые таблицы.
-- Публично читается только опубликованное: марка — status = 'published' у фабрики
-- с reference_status = 'published'; связанные строки наследуют видимость марки
-- (политики спрашивают marks / dating_clues под RLS). Приватные заметки владельца —
-- отдельная таблица только для админа. Запись — только админ (is_admin()).
-- Политики чтения объединяют «опубликовано» и админа, запись — отдельные политики
-- insert / update / delete: одна permissive-политика на действие.
-- =====================================================================

-- 1. Типы ---------------------------------------------------------------

create type reference_status as enum ('draft', 'review', 'published');
create type confidence_level as enum ('high', 'medium', 'low');
create type maker_kind as enum ('factory', 'decorator', 'retailer', 'reign');
create type mark_type as enum (
  'overglaze_print', 'underglaze', 'stamp', 'impressed', 'incised', 'handwritten', 'decal');
create type source_kind as enum ('museum', 'book', 'article', 'archive', 'web');
create type source_reliability as enum ('primary', 'authoritative', 'secondary');
create type mark_image_source as enum ('commons', 'own_upload');

-- 2. Фабрики: справочные колонки ------------------------------------------

alter table makers
  add column kind maker_kind not null default 'factory',
  add column name_original text,
  add column country_code text,
  add column city text,
  add column active_from int,
  add column active_to int,
  add column show_in_store boolean not null default true,
  add column reference_status reference_status not null default 'draft',
  add column reference_updated_at timestamptz;

alter table makers
  add constraint makers_country_code_check check (country_code ~ '^[A-Z]{2}$'),
  add constraint makers_active_years_order
    check (active_from is null or active_to is null or active_from <= active_to),
  -- /marki/strana и /marki/priznaki — статические сегменты рядом с /marki/[maker].
  add constraint makers_reference_slug_reserved check (slug not in ('strana', 'priznaki'));

-- История фабрики — отдельно от makers: строки makers читает кто угодно (makers_public_read, 0001),
-- а черновик истории до проверки владельцем публичным быть не должен.
create table maker_reference_texts (
  maker_id uuid primary key references makers (id) on delete cascade,
  body_ru text not null,
  updated_at timestamptz not null default now()
);
alter table maker_reference_texts enable row level security;
create trigger maker_reference_texts_set_updated_at before update on maker_reference_texts
  for each row execute function set_updated_at();

create index makers_country_code_idx on makers (country_code);

create table maker_relations (
  id uuid primary key default gen_random_uuid(),
  from_maker_id uuid not null references makers (id) on delete cascade,
  to_maker_id uuid not null references makers (id) on delete cascade,
  relation text not null
    check (relation in ('acquired', 'renamed', 'successor', 'branch', 'decorated_for')),
  year int,
  note_ru text,
  check (from_maker_id <> to_maker_id)
);
create index maker_relations_from_idx on maker_relations (from_maker_id);
create index maker_relations_to_idx on maker_relations (to_maker_id);

-- 3. Марки ----------------------------------------------------------------

create table marks (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references makers (id) on delete cascade,
  slug text not null,
  domain text not null default 'farfor',
  name_ru text not null,
  inscription_text text,
  inscription_translation_ru text,
  inscription_translit text,
  mark_type mark_type,
  colors text[] not null default '{}',
  motifs text[] not null default '{}',
  year_from int,
  year_to int,
  period_text text,
  is_approximate boolean not null default false,
  confidence confidence_level not null default 'low',
  placement_ru text,
  description_ru text,
  dating_ru text,
  fakes_ru text,
  confusions_ru text,
  notes_ru text,
  seo_title text,
  seo_description text,
  status reference_status not null default 'draft',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marks_maker_slug_key unique (maker_id, slug),
  constraint marks_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  constraint marks_years_order check (year_from is null or year_to is null or year_from <= year_to)
);
create index marks_status_idx on marks (status);
create index marks_verified_by_idx on marks (verified_by);
create index marks_colors_idx on marks using gin (colors);
create index marks_motifs_idx on marks using gin (motifs);
create index marks_name_trgm_idx on marks using gin (name_ru gin_trgm_ops);
create index marks_inscription_trgm_idx on marks using gin (inscription_text gin_trgm_ops);
create index marks_translit_trgm_idx on marks using gin (inscription_translit gin_trgm_ops);
create trigger marks_updated_at before update on marks
  for each row execute function set_updated_at();

create table mark_private_notes (
  id uuid primary key default gen_random_uuid(),
  mark_id uuid not null references marks (id) on delete cascade,
  note text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index mark_private_notes_mark_idx on mark_private_notes (mark_id);
create index mark_private_notes_created_by_idx on mark_private_notes (created_by);
create trigger mark_private_notes_updated_at before update on mark_private_notes
  for each row execute function set_updated_at();

-- Файлы — bucket item-images, путь marks/<mark_id>/<файл> (как items/ и journal/: так их отдаёт /media;
-- политика загрузки — в плане админки).
create table mark_images (
  id uuid primary key default gen_random_uuid(),
  mark_id uuid not null references marks (id) on delete cascade,
  source mark_image_source not null,
  storage_path text not null,
  alt_ru text,
  author text,
  license text,
  license_url text check (license_url ~ '^https?://'),
  source_page_url text check (source_page_url ~ '^https?://'),
  width int,
  height int,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index mark_images_mark_idx on mark_images (mark_id, sort_order);

create table item_marks (
  item_id uuid not null references items (id) on delete cascade,
  mark_id uuid not null references marks (id) on delete cascade,
  primary key (item_id, mark_id)
);
create index item_marks_mark_idx on item_marks (mark_id);

-- Фото предмета, на котором видно клеймо: показывается на странице марки.
alter table item_images add column shows_mark boolean not null default false;

-- 4. Источники --------------------------------------------------------------

create table reference_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  year int,
  publisher text,
  url text check (url ~ '^https?://'),
  kind source_kind not null default 'web',
  reliability source_reliability not null default 'secondary',
  created_at timestamptz not null default now()
);

create table mark_sources (
  mark_id uuid not null references marks (id) on delete cascade,
  source_id uuid not null references reference_sources (id) on delete cascade,
  locator text,
  supports text[] not null default '{}',
  primary key (mark_id, source_id)
);
create index mark_sources_source_idx on mark_sources (source_id);

create table maker_sources (
  maker_id uuid not null references makers (id) on delete cascade,
  source_id uuid not null references reference_sources (id) on delete cascade,
  locator text,
  supports text[] not null default '{}',
  primary key (maker_id, source_id)
);
create index maker_sources_source_idx on maker_sources (source_id);

-- 5. Датирующие надписи («Made in Germany», «Bavaria»…) -----------------------

create table dating_clues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  phrase text not null,
  year_from int,
  year_to int,
  explanation_ru text,
  confidence confidence_level not null default 'low',
  status reference_status not null default 'draft',
  seo_title text,
  seo_description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dating_clues_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  constraint dating_clues_years_order
    check (year_from is null or year_to is null or year_from <= year_to)
);
create trigger dating_clues_updated_at before update on dating_clues
  for each row execute function set_updated_at();

create table mark_dating_clues (
  mark_id uuid not null references marks (id) on delete cascade,
  clue_id uuid not null references dating_clues (id) on delete cascade,
  primary key (mark_id, clue_id)
);
create index mark_dating_clues_clue_idx on mark_dating_clues (clue_id);

create table clue_sources (
  clue_id uuid not null references dating_clues (id) on delete cascade,
  source_id uuid not null references reference_sources (id) on delete cascade,
  locator text,
  supports text[] not null default '{}',
  primary key (clue_id, source_id)
);
create index clue_sources_source_idx on clue_sources (source_id);

-- 6. RLS ------------------------------------------------------------------

alter table maker_relations enable row level security;
alter table marks enable row level security;
alter table mark_private_notes enable row level security;
alter table mark_images enable row level security;
alter table item_marks enable row level security;
alter table reference_sources enable row level security;
alter table mark_sources enable row level security;
alter table maker_sources enable row level security;
alter table dating_clues enable row level security;
alter table mark_dating_clues enable row level security;
alter table clue_sources enable row level security;

-- Марка видна, если опубликована сама и опубликована её фабрика; админу — всё.
create policy marks_read on marks for select using (
  (status = 'published'
   and exists (select 1 from makers mk
               where mk.id = marks.maker_id and mk.reference_status = 'published'))
  or (select is_admin()));

create policy dating_clues_read on dating_clues for select using (
  status = 'published' or (select is_admin()));

-- Связанные строки наследуют видимость марки / надписи (подзапрос идёт под RLS).
create policy mark_images_read on mark_images for select using (
  exists (select 1 from marks m where m.id = mark_images.mark_id));
create policy item_marks_read on item_marks for select using (
  exists (select 1 from marks m where m.id = item_marks.mark_id));
create policy mark_sources_read on mark_sources for select using (
  exists (select 1 from marks m where m.id = mark_sources.mark_id));
create policy mark_dating_clues_read on mark_dating_clues for select using (
  exists (select 1 from marks m where m.id = mark_dating_clues.mark_id)
  and exists (select 1 from dating_clues c where c.id = mark_dating_clues.clue_id));
create policy clue_sources_read on clue_sources for select using (
  exists (select 1 from dating_clues c where c.id = clue_sources.clue_id));

-- Справочные данные фабрики видны, только когда её справочник опубликован (связь — когда обе).
create policy maker_reference_texts_read on maker_reference_texts for select using (
  exists (select 1 from makers mk
          where mk.id = maker_reference_texts.maker_id and mk.reference_status = 'published')
  or (select is_admin()));
create policy maker_relations_read on maker_relations for select using (
  (exists (select 1 from makers mk
           where mk.id = maker_relations.from_maker_id and mk.reference_status = 'published')
   and exists (select 1 from makers mk
               where mk.id = maker_relations.to_maker_id and mk.reference_status = 'published'))
  or (select is_admin()));
create policy maker_sources_read on maker_sources for select using (
  exists (select 1 from makers mk
          where mk.id = maker_sources.maker_id and mk.reference_status = 'published')
  or (select is_admin()));
-- Сам список источников (книги, музеи, ссылки) не секрет: виден всем.
create policy reference_sources_read on reference_sources for select using (true);

create policy mark_private_notes_admin_read on mark_private_notes
  for select using ((select is_admin()));

-- Запись — только админ: insert / update / delete на каждой таблице.
do $$
declare
  t text;
begin
  foreach t in array array[
    'maker_relations', 'maker_reference_texts', 'marks', 'mark_private_notes', 'mark_images', 'item_marks',
    'reference_sources', 'mark_sources', 'maker_sources', 'dating_clues',
    'mark_dating_clues', 'clue_sources']
  loop
    execute format(
      'create policy %I on %I for insert with check ((select is_admin()))', t || '_admin_insert', t);
    execute format(
      'create policy %I on %I for update using ((select is_admin())) with check ((select is_admin()))',
      t || '_admin_update', t);
    execute format(
      'create policy %I on %I for delete using ((select is_admin()))', t || '_admin_delete', t);
  end loop;
end
$$;

-- 7. search_marks: определитель -----------------------------------------------
--
-- filters jsonb (всё необязательно): { q, country, maker, color, motif, type, year,
-- limit, offset }. Мусор в числовых полях игнорируется, q обрезается до 100 символов.
-- Возвращает { marks: [...], total }. Всегда только опубликованные марки опубликованных фабрик.
create or replace function search_marks(filters jsonb default '{}')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_q       text := left(nullif(trim(filters->>'q'), ''), 100);
  v_like    text;
  v_country text := filters->>'country';
  v_maker   text := filters->>'maker';
  v_color   text := filters->>'color';
  v_motif   text := filters->>'motif';
  v_type    text := filters->>'type';
  v_year    int  := case when filters->>'year' ~ '^\d{1,4}$' then (filters->>'year')::int end;
  v_limit   int  := least(greatest(coalesce(
                      case when filters->>'limit' ~ '^\d{1,3}$' then (filters->>'limit')::int end, 24), 1), 60);
  v_offset  int  := coalesce(
                      case when filters->>'offset' ~ '^\d{1,6}$' then (filters->>'offset')::int end, 0);
begin
  if v_q is not null then
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return (
    with matched as materialized (
      select m.id, m.slug, m.name_ru, m.inscription_text, m.year_from, m.year_to, m.period_text,
             m.colors, m.mark_type, m.confidence, m.sort_order,
             mk.slug as maker_slug, mk.name_ru as maker_name_ru, mk.country_code,
             case when v_q is null then 0 else greatest(
               word_similarity(v_q, coalesce(m.name_ru, '')),
               word_similarity(v_q, coalesce(m.inscription_text, '')),
               word_similarity(v_q, coalesce(m.inscription_translit, '')),
               word_similarity(v_q, coalesce(mk.name_ru, '')),
               word_similarity(v_q, coalesce(mk.name_original, ''))) end as score
      from marks m
      join makers mk on mk.id = m.maker_id
      where m.status = 'published'
        and mk.reference_status = 'published'
        and (v_country is null or mk.country_code = v_country)
        and (v_maker is null or mk.slug = v_maker)
        and (v_color is null or v_color = any (m.colors))
        and (v_motif is null or v_motif = any (m.motifs))
        and (v_type is null or m.mark_type::text = v_type)
        and (v_year is null
             or ((m.year_from is not null or m.year_to is not null)
                 and coalesce(m.year_from, v_year) <= v_year
                 and coalesce(m.year_to, v_year) >= v_year))
        and (v_q is null
             or m.name_ru ilike v_like
             or m.inscription_text ilike v_like
             or m.inscription_translit ilike v_like
             or mk.name_ru ilike v_like
             or mk.name_original ilike v_like
             or word_similarity(v_q, coalesce(m.name_ru, '')) > 0.5
             or word_similarity(v_q, coalesce(m.inscription_text, '')) > 0.5
             or word_similarity(v_q, coalesce(m.inscription_translit, '')) > 0.5
             or word_similarity(v_q, coalesce(mk.name_ru, '')) > 0.5
             or word_similarity(v_q, coalesce(mk.name_original, '')) > 0.5)
    ),
    page as (
      select * from matched
      order by score desc, country_code nulls last, maker_name_ru, year_from nulls last,
               sort_order, slug
      limit v_limit offset v_offset
    )
    select jsonb_build_object(
      'total', (select count(*) from matched),
      'marks', coalesce((
        select jsonb_agg(jsonb_build_object(
          'slug', p.slug,
          'maker_slug', p.maker_slug,
          'maker_name_ru', p.maker_name_ru,
          'country_code', p.country_code,
          'name_ru', p.name_ru,
          'inscription_text', p.inscription_text,
          'year_from', p.year_from,
          'year_to', p.year_to,
          'period_text', p.period_text,
          'colors', to_jsonb(p.colors),
          'mark_type', p.mark_type,
          'confidence', p.confidence,
          'image_path', coalesce(
            (select mi.storage_path from mark_images mi
             where mi.mark_id = p.id order by mi.sort_order, mi.created_at limit 1),
            (select ii.storage_path from item_marks im
             join items i on i.id = im.item_id and i.status in ('in_stock', 'reserved', 'sold')
             join item_images ii on ii.item_id = i.id and ii.shows_mark
             where im.mark_id = p.id order by ii.sort_order, ii.created_at limit 1))
        ) order by p.score desc, p.country_code nulls last, p.maker_name_ru,
                   p.year_from nulls last, p.sort_order, p.slug)
        from page p), '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function search_marks(jsonb) from public;
grant execute on function search_marks(jsonb) to anon, authenticated;
