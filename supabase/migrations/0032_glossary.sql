-- 0032: словарь терминов /slovar (план 4).
-- Термин виден анониму только опубликованным; пишет только админ. Источники — общие со справочником
-- марок (reference_sources), связка glossary_sources — с местом в источнике и тем, что он подтверждает.
-- Используемый источник не удаляется: защита 0031 считает и ссылки терминов.

create table glossary_terms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  term_ru text not null,
  term_original text,
  short_def_ru text,
  body_ru text,
  material_id uuid references materials (id) on delete set null,
  technique_id uuid references techniques (id) on delete set null,
  status reference_status not null default 'draft',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  seo_title text,
  seo_description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint glossary_terms_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  constraint glossary_terms_term_check check (btrim(term_ru) <> '')
);
create index glossary_terms_material_idx on glossary_terms (material_id);
create index glossary_terms_technique_idx on glossary_terms (technique_id);
create index glossary_terms_verified_by_idx on glossary_terms (verified_by);
create trigger glossary_terms_updated_at before update on glossary_terms
  for each row execute function set_updated_at();

create table glossary_sources (
  term_id uuid not null references glossary_terms (id) on delete cascade,
  source_id uuid not null references reference_sources (id) on delete cascade,
  locator text,
  supports text[] not null default '{}',
  primary key (term_id, source_id)
);
create index glossary_sources_source_idx on glossary_sources (source_id);

alter table glossary_terms enable row level security;
alter table glossary_sources enable row level security;

create policy glossary_terms_read on glossary_terms for select using (
  status = 'published' or (select is_admin()));
-- Связка наследует видимость термина (подзапрос идёт под RLS).
create policy glossary_sources_read on glossary_sources for select using (
  exists (select 1 from glossary_terms t where t.id = glossary_sources.term_id));

do $$
declare
  t text;
begin
  foreach t in array array['glossary_terms', 'glossary_sources'] loop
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

-- Защита источника (0031) — теперь и ссылки терминов словаря.
create or replace function internal.reference_source_delete_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_count bigint;
begin
  select (select count(*) from mark_sources where source_id = old.id)
       + (select count(*) from maker_sources where source_id = old.id)
       + (select count(*) from clue_sources where source_id = old.id)
       + (select count(*) from glossary_sources where source_id = old.id)
    into v_count;
  if v_count > 0 then
    raise exception 'Источник используется в справочнике'
      using errcode = '23503', detail = v_count::text;
  end if;
  return old;
end $$;
