-- Версия предмета, его классификация и резерв проверяются под одной блокировкой.
-- Старый API не должен раскрыть проданный предмет или оставить заявку без резерва.
set lock_timeout = '5s';

-- now() неизменен внутри транзакции и может быть старше строки после ожидания блокировки.
create or replace function internal.next_record_version()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end $$;
create or replace trigger items_updated_at before update on items
  for each row execute function internal.next_record_version();
create or replace trigger inquiries_updated_at before update on inquiries
  for each row execute function internal.next_record_version();

-- Запись статуса, связей и истории резерва доступна только проверенным RPC.
-- Для переиндексации после правки справочников (0001) остаются два столбца под RLS.
revoke update, truncate on items, inquiries from authenticated, anon, public;
grant update (status, admin_note) on inquiries to authenticated;
grant update (category_id, maker_id) on items to authenticated;
revoke insert, update, delete, truncate on item_materials, item_techniques, item_reservations from authenticated, anon, public;
alter table item_reservations drop constraint if exists item_reservations_close_reason_check;
alter table item_reservations add constraint item_reservations_close_reason_check
  check (close_reason in ('sold', 'released', 'status_changed', 'sale_cancelled'));

-- Только продажи после 0036 имеют точную привязку. NULL в reservation_id означает
-- ручную продажу, отсутствие строки у проданного предмета — нужна сверка старой истории.
-- По старым sold_at и close_reason невозможно узнать, не продавали ли его повторно.
create table if not exists internal.current_item_sales (
  item_id uuid primary key references public.items(id) on delete cascade,
  reservation_id uuid unique references public.item_reservations(id)
);
alter table internal.current_item_sales enable row level security;
revoke all on internal.current_item_sales from public, anon, authenticated;

create or replace function internal.track_current_item_sale()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and old.status = new.status then return new; end if;
  if new.status = 'sold' then
    -- Продажу через заявку RPC уже связал с резервом перед сменой статуса.
    insert into internal.current_item_sales(item_id) values (new.id) on conflict do nothing;
  elsif tg_op = 'UPDATE' and old.status = 'sold' then
    delete from internal.current_item_sales where item_id = old.id;
  end if;
  return new;
end $$;
create or replace trigger items_track_current_sale after insert or update of status on items
  for each row execute function internal.track_current_item_sale();

drop trigger if exists items_close_reservations on items;
drop function if exists public.items_close_reservations();

-- Действие из заявки сначала закрывает резерв, потом меняет статус предмета.
-- Ручной резерв не имеет строки в item_reservations и живёт отдельно.
create or replace function internal.item_status_guard()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  v_inquiry uuid;
begin
  select inquiry_id into v_inquiry from item_reservations
    where item_id = old.id and closed_at is null;
  if found then
    raise exception 'reserved by inquiry' using errcode = 'RQ005', detail = v_inquiry::text;
  end if;
  if old.status = 'sold' then
    select r.inquiry_id into v_inquiry from internal.current_item_sales s
      left join item_reservations r on r.id = s.reservation_id and r.close_reason = 'sold'
      where s.item_id = old.id;
    if not found then
      raise exception 'unverified historical sale' using errcode = 'RQ010';
    end if;
    if v_inquiry is not null then
      raise exception 'sold by inquiry' using errcode = 'RQ009', detail = v_inquiry::text;
    end if;
    if new.status <> 'in_stock' or new.sold_at is not null then
      raise exception 'return requires confirmation' using errcode = 'IT002';
    end if;
  end if;
  return new;
end $$;
create or replace trigger items_00_status_guard before update of status on items
  for each row when (old.status is distinct from new.status)
  execute function internal.item_status_guard();

-- UPDATE уже заблокировал заявку. Ни одновременный резерв, ни завершение продажи
-- не могут вклиниться между этой проверкой и сменой статуса. Состав тоже защищён.
create or replace function internal.inquiry_status_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_changed boolean := new.item_id is distinct from old.item_id or new.items_snapshot is distinct from old.items_snapshot;
begin
  if (v_changed or new.status <> 'in_progress') and exists (
    select 1 from item_reservations where inquiry_id = old.id and closed_at is null
  ) then
    raise exception 'active reservation' using errcode = 'RQ005';
  end if;
  if (v_changed or new.status <> 'won') and exists (
    select 1 from item_reservations r join items i on i.id = r.item_id
      left join internal.current_item_sales s on s.item_id = i.id
     where r.inquiry_id = old.id and r.close_reason = 'sold' and i.status = 'sold'
       and (s.item_id is null or s.reservation_id = r.id)
  ) then
    raise exception 'sold by inquiry' using errcode = 'RQ006';
  end if;
  return new;
end $$;
create or replace trigger inquiries_status_guard before update of status, item_id, items_snapshot on inquiries
  for each row execute function internal.inquiry_status_guard();

-- Одна проверка для полной формы и быстрой смены. Ручную продажу отменяют
-- только явно, с актуальной версией. Связанную продажу остановит триггер выше.
create or replace function internal.lock_item_for_write(
  p_id uuid, p_status item_status, p_expected_updated_at timestamptz, p_confirm_return boolean
) returns void language plpgsql set search_path = public, pg_temp as $$
declare
  v_version timestamptz;
  v_status item_status;
begin
  select updated_at, status into v_version, v_status from items where id = p_id for update;
  if not found then raise exception 'item not found' using errcode = 'P0002'; end if;
  if p_expected_updated_at is distinct from v_version then
    raise exception 'stale item' using errcode = 'IT001';
  end if;
  if v_status = 'sold' and p_status = 'in_stock' and p_confirm_return is not true then
    raise exception 'return requires confirmation' using errcode = 'IT002';
  end if;
  if p_confirm_return is true then
    if v_status <> 'sold' or p_status is distinct from 'in_stock'::item_status then
      raise exception 'invalid return' using errcode = 'IT002';
    end if;
    update items set status = 'in_stock', sold_at = null where id = p_id;
  end if;
end $$;

-- Закрываем прямой вызов прежней реализации 0019, сохраняя белый список полей.
do $$
begin
  if to_regprocedure('public.save_item(uuid,jsonb,uuid[],uuid[])') is not null then
    alter function public.save_item(uuid,jsonb,uuid[],uuid[]) set schema internal;
  end if;
end $$;
alter function internal.save_item(uuid,jsonb,uuid[],uuid[]) set search_path = public, pg_temp;
revoke execute on function internal.save_item(uuid,jsonb,uuid[],uuid[]) from public, anon, authenticated;

create or replace function public.save_item(
  p_id uuid, p_item jsonb, p_material_ids uuid[] default null, p_technique_ids uuid[] default null,
  p_expected_updated_at timestamptz default null, p_confirm_return boolean default false
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_id is not null then
    perform internal.lock_item_for_write(p_id, (p_item->>'status')::item_status, p_expected_updated_at, p_confirm_return);
    -- Отсутствие массива при частичной правке сохраняет набор. Пустой массив очищает его.
    if p_material_ids is null then
      p_material_ids := array(select material_id from item_materials where item_id = p_id);
    end if;
    if p_technique_ids is null then
      p_technique_ids := array(select technique_id from item_techniques where item_id = p_id);
    end if;
  end if;
  return internal.save_item(p_id, p_item, p_material_ids, p_technique_ids);
end $$;

create or replace function public.set_item_status(
  p_id uuid, p_status item_status, p_expected_updated_at timestamptz, p_confirm_return boolean default false
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  perform internal.lock_item_for_write(p_id, p_status, p_expected_updated_at, p_confirm_return);
  if p_confirm_return is not true then
    update items set status = p_status where id = p_id;
  end if;
  return p_id;
end $$;

-- Снимок хранится как пришёл. Для старых корзин без UUID фиксируем соответствие
-- при приёме, а не при каждом открытии. Даже пропавший адрес остаётся неразрешённым.
create table if not exists internal.legacy_inquiry_items (
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  ordinal_no bigint not null,
  slug text not null,
  item_id uuid references public.items(id) on delete set null,
  primary key (inquiry_id, ordinal_no)
);
create index if not exists legacy_inquiry_items_item_idx on internal.legacy_inquiry_items(item_id);
alter table internal.legacy_inquiry_items enable row level security;
revoke all on internal.legacy_inquiry_items from public, anon, authenticated;

create or replace function internal.bind_legacy_inquiry_items(
  p_id uuid, p_snapshot jsonb, p_historical_at timestamptz
) returns void language sql set search_path = public, pg_temp as $$
  insert into internal.legacy_inquiry_items(inquiry_id, ordinal_no, slug, item_id)
  select p_id, pos, e->>'slug',
    -- При переносе из старой БД адрес мог уже перейти другому предмету.
    -- Изменённую после обращения карточку по одному slug не отождествляем.
    case when p_historical_at is null or
      (i.created_at <= p_historical_at and i.updated_at <= p_historical_at
       and i.published_at <= p_historical_at) then i.id end
    from jsonb_array_elements(case when jsonb_typeof(p_snapshot) = 'array'
           then p_snapshot else '[]'::jsonb end) with ordinality as elems(e,pos)
    left join items current_item on current_item.slug = e->>'slug'
    left join slug_redirects d on d.old_path = '/item/' || (e->>'slug')
    left join items i on i.id = coalesce(current_item.id, d.item_id)
   where jsonb_typeof(e->'slug') = 'string'
     and not coalesce((e->>'item_id') ~*
       '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', false)
  on conflict (inquiry_id, ordinal_no) do nothing;
$$;

create or replace function internal.capture_legacy_inquiry_items()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform internal.bind_legacy_inquiry_items(new.id, new.items_snapshot, null);
  return new;
end $$;
create or replace trigger inquiries_bind_legacy_items after insert on inquiries
  for each row when (new.items_snapshot is not null) execute function internal.capture_legacy_inquiry_items();

do $$
begin
  perform internal.bind_legacy_inquiry_items(q.id, q.items_snapshot, q.created_at)
    from inquiries q where q.items_snapshot is not null;
end $$;

-- Каждая позиция снимка даёт строку, включая отсутствующие и повреждённые.
create or replace function internal.inquiry_refs(p_inquiry_ids uuid[])
returns table (inquiry_id uuid, item_id uuid, ordinal_no bigint, invalid boolean)
language sql stable set search_path = public, pg_temp as $$
  with refs as (
    select q.id, q.item_id as ref_id, null::text as ref_slug, 0::bigint as pos, false as invalid
      from inquiries q where q.id = any(p_inquiry_ids) and q.item_id is not null
    union all
    select q.id, case when valid_id then (e->>'item_id')::uuid end,
           case when jsonb_typeof(e->'slug') = 'string' then e->>'slug' end,
           pos, (e ? 'item_id' and not valid_id) or jsonb_typeof(e) <> 'object'
      from inquiries q cross join lateral jsonb_array_elements(
        case when q.items_snapshot is null then '[]'::jsonb
             when jsonb_typeof(q.items_snapshot) = 'array' then q.items_snapshot else '[null]'::jsonb end
      ) with ordinality as elems(e,pos)
      cross join lateral (select coalesce((e->>'item_id') ~*
        '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', false) as valid_id) parsed
     where q.id = any(p_inquiry_ids)
  )
  select r.id, i.id, r.pos, r.invalid
    from refs r
    left join internal.legacy_inquiry_items binding
      on binding.inquiry_id = r.id and binding.ordinal_no = r.pos and binding.slug = r.ref_slug
    left join items i on i.id = coalesce(r.ref_id, binding.item_id);
$$;

create or replace function public.inquiry_linked_items(p_inquiry_ids uuid[])
returns table (inquiry_id uuid, item_id uuid, slug text, title_ru text, status item_status, reserved_here boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  -- При повторном занятии старого slug реальный резерв должен оставаться видимым.
  with refs as (
    select inquiry_id, item_id from internal.inquiry_refs(p_inquiry_ids)
    union
    select r.inquiry_id, r.item_id from item_reservations r
      join items i on i.id = r.item_id
      left join internal.current_item_sales s on s.item_id = i.id
      where r.inquiry_id = any(p_inquiry_ids) and (r.closed_at is null or
        (r.close_reason = 'sold' and i.status = 'sold' and (s.item_id is null or s.reservation_id = r.id)))
  )
  select r.inquiry_id, i.id, i.slug, i.title_ru, i.status,
         exists (select 1 from item_reservations x
                  where x.inquiry_id = r.inquiry_id and x.item_id = i.id and x.closed_at is null)
    from refs r join items i on i.id = r.item_id
   where is_admin()
   order by r.inquiry_id, i.id;
$$;

-- Карточка и запись одинаково проверяют состав. Одна строка item_id может
-- одновременно указывать на позицию снимка. Повтор внутри самой корзины запрещён.
create or replace function internal.inquiry_composition(p_inquiry_ids uuid[])
returns table (inquiry_id uuid, item_ids uuid[], missing_pos bigint, has_duplicate boolean)
language sql stable set search_path = public, pg_temp as $$
  select r.inquiry_id, array_agg(distinct r.item_id order by r.item_id),
         min(r.ordinal_no) filter (where r.item_id is null or r.invalid),
         count(*) filter (where r.ordinal_no > 0) >
           count(distinct r.item_id) filter (where r.ordinal_no > 0)
    from internal.inquiry_refs(p_inquiry_ids) r
   group by r.inquiry_id;
$$;

-- Под блокировкой заявки проверяем полноту состава, затем блокируем предметы
-- в порядке id и проверяем повторно (переименование или удаление за время ожидания).
create or replace function internal.lock_inquiry_items(p_id uuid)
returns uuid[] language plpgsql set search_path = public, pg_temp as $$
declare
  v_ids uuid[];
  v_pos bigint;
  v_count int;
  v_duplicate boolean;
begin
  select item_ids, missing_pos, has_duplicate
    into v_ids, v_pos, v_duplicate from internal.inquiry_composition(array[p_id]);
  if v_pos is not null then
    raise exception 'missing item' using errcode = 'RQ007', detail = v_pos::text;
  end if;
  if v_duplicate then raise exception 'duplicate item' using errcode = 'RQ008'; end if;
  if v_ids is null then raise exception 'no items in inquiry' using errcode = 'RQ001'; end if;
  perform 1 from items where id = any(v_ids) order by id for update;
  get diagnostics v_count = row_count;
  if v_count <> cardinality(v_ids) or v_ids is distinct from (
     select item_ids from internal.inquiry_composition(array[p_id])
       where missing_pos is null and not has_duplicate
  ) then
    raise exception 'composition changed' using errcode = 'RQ008';
  end if;
  return v_ids;
end $$;

-- Старые RPC 0025 не принимают ни версию, ни состав. Не оставляем обхода
-- в PostgREST, включая прямой вызов общей функции закрытия.
revoke execute on function public.reserve_from_inquiry(uuid), public.close_inquiry_reservations(uuid,text),
  public.mark_inquiry_sold(uuid), public.release_inquiry_reservation(uuid) from public, anon, authenticated;
drop function if exists public.change_inquiry_reservation(uuid,text,timestamptz);

create or replace function public.change_inquiry_reservation(
  p_inquiry_id uuid, p_action text, p_expected_updated_at timestamptz, p_expected_item_ids uuid[]
) returns setof uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_version timestamptz;
  v_status inquiry_status;
  v_ids uuid[];
  v_busy text;
begin
  if not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_action is null or p_action not in ('reserve','sold','released') then
    raise exception 'bad action' using errcode = '22023';
  end if;
  select updated_at, status into v_version, v_status from inquiries where id = p_inquiry_id for update;
  if not found then raise exception 'inquiry not found' using errcode = 'P0002'; end if;
  if v_version is distinct from p_expected_updated_at then
    raise exception 'stale inquiry' using errcode = 'RQ008';
  end if;

  if p_action = 'reserve' then
    if v_status in ('won', 'lost') then raise exception 'inquiry closed' using errcode = 'RQ003'; end if;
    v_ids := internal.lock_inquiry_items(p_inquiry_id);
  else
    select array_agg(item_id order by item_id) into v_ids from item_reservations
      where inquiry_id = p_inquiry_id and closed_at is null;
    if v_ids is null then raise exception 'no active reservation' using errcode = 'RQ004'; end if;
    if p_action = 'sold' then
      if v_status <> 'in_progress' or v_ids is distinct from internal.lock_inquiry_items(p_inquiry_id) then
        raise exception 'reservation changed' using errcode = 'RQ008';
      end if;
    else
      -- Снять можно и старый неполный резерв, только с показанных занятых позиций.
      perform 1 from items where id = any(v_ids) order by id for update;
    end if;
  end if;
  if v_ids is distinct from array(select unnest(p_expected_item_ids) order by 1) then
    raise exception 'displayed items changed' using errcode = 'RQ008';
  end if;

  if p_action = 'reserve' then
    select string_agg(title_ru, ', ' order by title_ru) into v_busy
      from items where id = any(v_ids) and status <> 'in_stock';
    if v_busy is not null then
      raise exception 'items not available' using errcode = 'RQ002', detail = v_busy;
    end if;
    update items set status = 'reserved' where id = any(v_ids);
    insert into item_reservations (item_id, inquiry_id) select unnest(v_ids), p_inquiry_id;
  else
    if exists (select 1 from items where id = any(v_ids) and status <> 'reserved') then
      raise exception 'reservation changed' using errcode = 'RQ008';
    end if;
    if p_action = 'sold' then
      insert into internal.current_item_sales(item_id, reservation_id)
        select item_id, id from item_reservations where inquiry_id = p_inquiry_id and closed_at is null;
    end if;
    update item_reservations set closed_at = clock_timestamp(), close_reason = p_action
      where inquiry_id = p_inquiry_id and closed_at is null;
    update items set status = case when p_action = 'sold' then 'sold' else 'in_stock' end::item_status
      where id = any(v_ids);
  end if;
  -- Повторный резерв и снятие меняют версию даже у уже открытой заявки.
  update inquiries set status = case when p_action = 'sold' then 'won' else 'in_progress' end::inquiry_status
    where id = p_inquiry_id;
  return query select unnest(v_ids);
end $$;

create or replace function public.cancel_inquiry_sale(
  p_inquiry_id uuid, p_expected_item_ids uuid[], p_expected_updated_at timestamptz
) returns setof uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_version timestamptz;
  v_status inquiry_status;
  v_ids uuid[];
begin
  if not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select updated_at, status into v_version, v_status from inquiries where id = p_inquiry_id for update;
  if not found then raise exception 'inquiry not found' using errcode = 'P0002'; end if;
  if v_version is distinct from p_expected_updated_at or v_status <> 'won' then
    raise exception 'stale inquiry' using errcode = 'RQ008';
  end if;
  if exists (select 1 from item_reservations r join items i on i.id = r.item_id
    left join internal.current_item_sales s on s.item_id = i.id
    where r.inquiry_id = p_inquiry_id and r.close_reason = 'sold' and i.status = 'sold' and s.item_id is null) then
    raise exception 'unverified historical sale' using errcode = 'RQ010';
  end if;
  v_ids := internal.lock_inquiry_items(p_inquiry_id);
  if v_ids is distinct from array(select unnest(p_expected_item_ids) order by 1)
    or v_ids is distinct from (select array_agg(r.item_id order by r.item_id)
        from item_reservations r join internal.current_item_sales s
          on s.reservation_id = r.id and s.item_id = r.item_id
       where r.inquiry_id = p_inquiry_id and r.close_reason = 'sold')
    or exists (select 1 from items where id = any(v_ids) and status <> 'sold')
    or exists (select 1 from item_reservations where item_id = any(v_ids) and closed_at is null) then
    raise exception 'sale changed' using errcode = 'RQ008';
  end if;
  update item_reservations r set close_reason = 'sale_cancelled'
    from internal.current_item_sales s
   where r.inquiry_id = p_inquiry_id and r.close_reason = 'sold' and s.reservation_id = r.id;
  update items set status = 'in_stock', sold_at = null where id = any(v_ids);
  update inquiries set status = 'in_progress' where id = p_inquiry_id;
  return query select unnest(v_ids);
end $$;

revoke execute on function internal.lock_inquiry_items(uuid), internal.inquiry_refs(uuid[]),
  internal.inquiry_composition(uuid[]),
  internal.bind_legacy_inquiry_items(uuid,jsonb,timestamptz), internal.capture_legacy_inquiry_items(),
  internal.track_current_item_sale(),
  internal.lock_item_for_write(uuid,item_status,timestamptz,boolean),
  internal.item_status_guard(), internal.inquiry_status_guard(), internal.next_record_version()
  from public, anon, authenticated;

revoke execute on function public.save_item(uuid,jsonb,uuid[],uuid[],timestamptz,boolean),
  public.set_item_status(uuid,item_status,timestamptz,boolean),
  public.change_inquiry_reservation(uuid,text,timestamptz,uuid[]),
  public.cancel_inquiry_sale(uuid,uuid[],timestamptz),
  public.inquiry_linked_items(uuid[]) from public, anon;
grant execute on function public.save_item(uuid,jsonb,uuid[],uuid[],timestamptz,boolean),
  public.set_item_status(uuid,item_status,timestamptz,boolean),
  public.change_inquiry_reservation(uuid,text,timestamptz,uuid[]),
  public.cancel_inquiry_sale(uuid,uuid[],timestamptz),
  public.inquiry_linked_items(uuid[]) to authenticated;
