-- =====================================================================
-- Резерв по заявке (фаза 4, 0.16.0).
--  * item_reservations — кто держит предмет: не больше одного активного
--    резерва на предмет (частичный уникальный индекс);
--  * inquiry_linked_items — предметы заявки: inquiries.item_id и снимок
--    корзины (item_id, в старых заявках — slug). Снимок пишет аноним
--    (insert-политика 0022), поэтому каждый элемент проверяется, а предмет
--    берётся из items;
--  * reserve_from_inquiry / mark_inquiry_sold / release_inquiry_reservation —
--    одна транзакция, строки предметов под блокировкой, всё или ничего.
--    Даты статусов ставит триггер 0017.
-- =====================================================================

create table item_reservations (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid not null references items(id) on delete cascade,
  inquiry_id   uuid not null references inquiries(id) on delete restrict,
  created_at   timestamptz not null default now(),
  created_by   uuid default auth.uid(),
  closed_at    timestamptz,
  close_reason text check (close_reason in ('sold', 'released', 'status_changed')),
  constraint item_reservations_closed_has_reason check ((closed_at is null) = (close_reason is null))
);
create unique index item_reservations_one_active on item_reservations (item_id) where closed_at is null;
create index item_reservations_inquiry_idx on item_reservations (inquiry_id);

alter table item_reservations enable row level security;
-- Только админ; удаления нет — резервы остаются историей сделки.
create policy item_reservations_admin_read on item_reservations
  for select using (is_admin());
create policy item_reservations_admin_insert on item_reservations
  for insert with check (is_admin());
create policy item_reservations_admin_update on item_reservations
  for update using (is_admin()) with check (is_admin());

-- Предметы заявки. security invoker: аноним inquiries не читает (RLS) и получит пусто.
create or replace function inquiry_linked_items(p_inquiry_ids uuid[])
returns table (inquiry_id uuid, item_id uuid, slug text, title_ru text, status item_status, reserved_here boolean)
language sql stable security invoker set search_path = public as $$
  with refs as (
    select q.id as inquiry_id, q.item_id as ref_id, null::text as ref_slug
      from inquiries q
     where q.id = any(p_inquiry_ids) and q.item_id is not null
    union all
    select q.id,
           case when jsonb_typeof(e->'item_id') = 'string'
                 and (e->>'item_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then (e->>'item_id')::uuid end,
           case when jsonb_typeof(e->'slug') = 'string' then e->>'slug' end
      from inquiries q
     cross join lateral jsonb_array_elements(
           case when jsonb_typeof(q.items_snapshot) = 'array' then q.items_snapshot else '[]'::jsonb end) as e
     where q.id = any(p_inquiry_ids) and jsonb_typeof(e) = 'object'
  )
  select distinct on (r.inquiry_id, i.id)
         r.inquiry_id, i.id, i.slug, i.title_ru, i.status,
         exists (select 1 from item_reservations ir
                  where ir.item_id = i.id and ir.inquiry_id = r.inquiry_id and ir.closed_at is null)
    from refs r
    join items i on i.id = r.ref_id or (r.ref_id is null and i.slug = r.ref_slug)
   order by r.inquiry_id, i.id;
$$;

create or replace function reserve_from_inquiry(p_inquiry_id uuid)
returns setof uuid language plpgsql security invoker set search_path = public as $$
declare
  v_status inquiry_status;
  v_ids uuid[];
  v_busy text;
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select status into v_status from inquiries where id = p_inquiry_id for update;
  if not found then
    raise exception 'inquiry not found' using errcode = 'P0002';
  end if;
  if v_status in ('won', 'lost') then
    raise exception 'inquiry closed' using errcode = 'RQ003';
  end if;

  select array_agg(l.item_id order by l.item_id) into v_ids
    from inquiry_linked_items(array[p_inquiry_id]) l;
  if v_ids is null then
    raise exception 'no items in inquiry' using errcode = 'RQ001';
  end if;

  -- Блокировка в порядке id: две параллельные заявки не встанут в дедлок.
  perform 1 from items where id = any(v_ids) order by id for update;
  select string_agg(title_ru, ', ' order by title_ru) into v_busy
    from items where id = any(v_ids) and status <> 'in_stock';
  if v_busy is not null then
    raise exception 'items not available' using errcode = 'RQ002', detail = v_busy;
  end if;

  update items set status = 'reserved' where id = any(v_ids);
  insert into item_reservations (item_id, inquiry_id) select unnest(v_ids), p_inquiry_id;
  update inquiries set status = 'in_progress' where id = p_inquiry_id and status = 'new';
  return query select unnest(v_ids);
end $$;

-- Закрыть активные резервы заявки с исходом sold | released и сразу привести статусы
-- предметов (и заявки для sold) в соответствие; вернуть их предметы. Функция открыта как RPC,
-- поэтому сама держит инвариант «reserved ⇔ есть активный резерв»: прямой вызов не оставит
-- предмет в reserved без резерва.
create or replace function close_inquiry_reservations(p_inquiry_id uuid, p_reason text)
returns uuid[] language plpgsql security invoker set search_path = public as $$
declare
  v_ids uuid[];
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_reason is null or p_reason not in ('sold', 'released') then
    raise exception 'bad reason' using errcode = '22023';
  end if;
  perform 1 from inquiries where id = p_inquiry_id for update;
  if not found then
    raise exception 'inquiry not found' using errcode = 'P0002';
  end if;
  -- Порядок блокировок везде один: заявка → предметы (по id) → резервы. Иначе параллельная
  -- смена статуса предмета (items → item_reservations через триггер) встанет в дедлок.
  perform 1 from items
   where id in (select item_id from item_reservations where inquiry_id = p_inquiry_id and closed_at is null)
   order by id for update;
  with closed as (
    update item_reservations set closed_at = now(), close_reason = p_reason
     where inquiry_id = p_inquiry_id and closed_at is null
    returning item_id
  )
  select array_agg(item_id order by item_id) into v_ids from closed;
  if v_ids is null then
    raise exception 'no active reservation' using errcode = 'RQ004';
  end if;
  -- Резерв уже закрыт выше, поэтому триггер items_close_reservations его не перезапишет
  -- на status_changed.
  if p_reason = 'sold' then
    update items set status = 'sold' where id = any(v_ids) and status = 'reserved';
    update inquiries set status = 'won' where id = p_inquiry_id;
  else
    -- released: статус заявки не меняем — сделка может продолжиться другим предметом.
    update items set status = 'in_stock' where id = any(v_ids) and status = 'reserved';
  end if;
  return v_ids;
end $$;

create or replace function mark_inquiry_sold(p_inquiry_id uuid)
returns setof uuid language sql security invoker set search_path = public as $$
  select unnest(close_inquiry_reservations(p_inquiry_id, 'sold'));
$$;

create or replace function release_inquiry_reservation(p_inquiry_id uuid)
returns setof uuid language sql security invoker set search_path = public as $$
  select unnest(close_inquiry_reservations(p_inquiry_id, 'released'));
$$;

-- Статус предмета сменили в обход заявки — его резерв больше не действует.
create or replace function items_close_reservations()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  update item_reservations set closed_at = now(), close_reason = 'status_changed'
   where item_id = new.id and closed_at is null;
  return new;
end $$;

create trigger items_close_reservations after update of status on items
  for each row when (old.status = 'reserved' and new.status <> 'reserved')
  execute function items_close_reservations();

revoke execute on function inquiry_linked_items(uuid[]) from public, anon;
revoke execute on function reserve_from_inquiry(uuid) from public, anon;
revoke execute on function close_inquiry_reservations(uuid, text) from public, anon;
revoke execute on function mark_inquiry_sold(uuid) from public, anon;
revoke execute on function release_inquiry_reservation(uuid) from public, anon;
grant execute on function inquiry_linked_items(uuid[]) to authenticated;
grant execute on function reserve_from_inquiry(uuid) to authenticated;
grant execute on function close_inquiry_reservations(uuid, text) to authenticated;
grant execute on function mark_inquiry_sold(uuid) to authenticated;
grant execute on function release_inquiry_reservation(uuid) to authenticated;
-- Default privileges Supabase дают anon права на новые таблицы public; резервы аноним не видит вовсе.
revoke all on item_reservations from anon;
-- Удалять и менять структуру authenticated не нужно: RPC (security invoker) читают, вставляют и закрывают резервы.
revoke all on item_reservations from authenticated;
grant select, insert, update on item_reservations to authenticated;
