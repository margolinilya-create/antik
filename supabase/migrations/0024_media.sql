-- =====================================================================
-- Фото предметов (фаза 4).
--  * blur_data_url — крошечное превью (data URL до 4 КБ) для плейсхолдера next/image.
--  * Лимиты bucket item-images, как в supabase/config.jsonc: 25 МиБ, только картинки.
--  * Обложка = первое фото. Раньше админка сортировала по sort_order, а витрина
--    ставила is_primary первой (lib/images/order.ts), и set_primary_image меняла только
--    флаг. Теперь set_primary_image переносит обложку в начало, reorder_item_images
--    задаёт порядок и обложку одной транзакцией, существующие фото выравниваются
--    один раз — в том порядке, в каком их уже видела витрина.
-- =====================================================================
alter table item_images
  add column blur_data_url text
  constraint item_images_blur_data_url_check check (
    blur_data_url is null
    or (octet_length(blur_data_url) <= 4096
        and blur_data_url ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$')
  );

update storage.buckets
   set file_size_limit = 26214400,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
 where id = 'item-images';

create or replace function reorder_item_images(p_item_id uuid, p_image_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- Блокировка предмета: параллельные правки фото одного предмета идут по очереди.
  perform 1 from items where id = p_item_id for update;
  if not found then
    raise exception 'item % not found', p_item_id using errcode = 'P0002';
  end if;
  -- Ровно все фото предмета, каждое один раз: иначе часть фото потеряла бы место.
  if coalesce(cardinality(p_image_ids), 0) <> (select count(*) from item_images where item_id = p_item_id)
     or (select count(distinct x) from unnest(p_image_ids) as x) <> coalesce(cardinality(p_image_ids), 0)
     or exists (
       select 1 from unnest(p_image_ids) as u(id)
        where not exists (select 1 from item_images i where i.id = u.id and i.item_id = p_item_id))
  then
    raise exception 'image list does not match item %', p_item_id using errcode = '22023';
  end if;
  update item_images i
     set sort_order = o.ord - 1,
         is_primary = (o.ord = 1)
    from unnest(p_image_ids) with ordinality as o(id, ord)
   where i.id = o.id;
end $$;
revoke execute on function reorder_item_images(uuid, uuid[]) from public, anon;
grant execute on function reorder_item_images(uuid, uuid[]) to authenticated;

-- create or replace сохраняет права из 0019 (authenticated — да, anon — нет).
create or replace function set_primary_image(p_item_id uuid, p_image_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- Блокировка предмета: параллельные правки фото одного предмета идут по очереди.
  perform 1 from items where id = p_item_id for update;
  if not found then
    raise exception 'item % not found', p_item_id using errcode = 'P0002';
  end if;
  if not exists (select 1 from item_images where id = p_image_id and item_id = p_item_id) then
    raise exception 'image % does not belong to item %', p_image_id, p_item_id
      using errcode = 'P0002';
  end if;
  -- Выбранное фото — первым; остальные — в порядке, в котором их показывала витрина.
  with ordered as (
    select id,
           row_number() over (
             order by (id = p_image_id) desc, is_primary desc, sort_order, created_at, id) - 1 as rn
      from item_images
     where item_id = p_item_id
  )
  update item_images i
     set sort_order = o.rn, is_primary = (o.rn = 0)
    from ordered o
   where i.id = o.id;
end $$;

-- Один раз выровнять существующие фото: порядок витрины, обложка — первое фото.
with ordered as (
  select id,
         row_number() over (
           partition by item_id order by is_primary desc, sort_order, created_at, id) - 1 as rn
    from item_images
)
update item_images i
   set sort_order = o.rn, is_primary = (o.rn = 0)
  from ordered o
 where i.id = o.id
   and (i.sort_order is distinct from o.rn or i.is_primary is distinct from (o.rn = 0));
