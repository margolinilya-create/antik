-- 0031: админка справочника марок (план 2).
-- 1. Фото марок: админ загружает и переименовывает файлы ещё и по пути marks/<uuid>/<файл>.
-- 2. Марки предмета (item_marks) видны анониму только у опубликованного предмета.
-- 3. Используемый источник не удаляется (каскад молча снимал ссылки марок, фабрик и надписей).
-- 4. Фабрика с марками не удаляется (каскад молча удалял марки).
-- 5. RPC set_item_marks: набор марок предмета одной транзакцией.

-- 1. Storage --------------------------------------------------------------------------------
alter policy item_images_admin_insert on storage.objects
  with check (bucket_id = 'item-images' and (select is_admin())
    and name ~ '^(items|journal|marks)/[0-9a-f-]{36}/[^/]+$');
alter policy item_images_admin_update on storage.objects
  using (bucket_id = 'item-images' and (select is_admin()))
  with check (bucket_id = 'item-images' and (select is_admin())
    and name ~ '^(items|journal|marks)/[0-9a-f-]{36}/[^/]+$');

-- 2. item_marks -----------------------------------------------------------------------------
-- Подзапросы идут под RLS: марка видна по своей политике, предмет — опубликованный или админу.
alter policy item_marks_read on item_marks using (
  exists (select 1 from marks m where m.id = item_marks.mark_id)
  and exists (select 1 from items i where i.id = item_marks.item_id));

-- 3. Источник -------------------------------------------------------------------------------
create or replace function internal.reference_source_delete_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_count bigint;
begin
  select (select count(*) from mark_sources where source_id = old.id)
       + (select count(*) from maker_sources where source_id = old.id)
       + (select count(*) from clue_sources where source_id = old.id)
    into v_count;
  if v_count > 0 then
    raise exception 'Источник используется в справочнике'
      using errcode = '23503', detail = v_count::text;
  end if;
  return old;
end $$;

create trigger reference_sources_00_delete_guard before delete on reference_sources
  for each row execute function internal.reference_source_delete_guard();

-- 4. Фабрика с марками ----------------------------------------------------------------------
-- Свой код RF001: 23503 от makers_00_delete_guard (0028) админка читает как «N предметов».
create or replace function internal.maker_marks_delete_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_count bigint;
begin
  select count(*) from marks where maker_id = old.id into v_count;
  if v_count > 0 then
    raise exception 'У фабрики есть марки в справочнике'
      using errcode = 'RF001', detail = v_count::text;
  end if;
  return old;
end $$;

create trigger makers_01_marks_delete_guard before delete on makers
  for each row execute function internal.maker_marks_delete_guard();

-- 5. set_item_marks -------------------------------------------------------------------------
create or replace function public.set_item_marks(p_item_id uuid, p_mark_ids uuid[])
returns void language plpgsql security invoker set search_path = public as $$
declare
  v_ids uuid[] := coalesce(p_mark_ids, '{}');
begin
  if not (select is_admin()) then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;
  perform 1 from items where id = p_item_id for update;
  if not found then
    raise exception 'Предмет не найден' using errcode = 'P0002';
  end if;
  delete from item_marks where item_id = p_item_id and not (mark_id = any (v_ids));
  insert into item_marks (item_id, mark_id)
    select distinct p_item_id, m from unnest(v_ids) as m
    on conflict do nothing;
end $$;

revoke execute on function public.set_item_marks(uuid, uuid[]) from public, anon;
grant execute on function public.set_item_marks(uuid, uuid[]) to authenticated;
