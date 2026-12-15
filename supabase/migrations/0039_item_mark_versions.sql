-- Марки меняются независимо от полей карточки. Сравнение исходного набора и
-- замена под одной блокировкой не дают старой форме снять чужую новую марку.
set lock_timeout = '5s';

drop function if exists public.set_item_marks(uuid, uuid[]);
revoke insert, update, delete, truncate on public.item_marks from public, anon, authenticated;

create or replace function public.set_item_marks(
  p_item_id uuid, p_mark_ids uuid[], p_expected_mark_ids uuid[]
) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ids uuid[];
  v_current uuid[];
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_mark_ids is null or array_position(p_mark_ids, null) is not null then
    raise exception 'invalid mark ids' using errcode = '22023';
  end if;
  v_ids := array(select distinct id from unnest(p_mark_ids) as m(id) order by id);
  if cardinality(v_ids) > 20 then
    raise exception 'too many marks' using errcode = '22023';
  end if;

  perform 1 from items where id = p_item_id for update;
  if not found then
    raise exception 'item not found' using errcode = 'P0002';
  end if;
  v_current := array(select mark_id from item_marks where item_id = p_item_id order by mark_id);
  if p_expected_mark_ids is null or v_current is distinct from
    array(select distinct id from unnest(p_expected_mark_ids) as m(id) order by id) then
    raise exception 'stale item marks' using errcode = 'IT001';
  end if;

  delete from item_marks where item_id = p_item_id and not (mark_id = any(v_ids));
  insert into item_marks (item_id, mark_id)
    select p_item_id, id from unnest(v_ids) as m(id)
    on conflict do nothing;
end $$;

revoke execute on function public.set_item_marks(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.set_item_marks(uuid, uuid[], uuid[]) to authenticated;
