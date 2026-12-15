-- Поиск вызывается через POST, чтобы контакты не попали в URL даже у PostgREST.
-- Возврат setof inquiries сохраняет связи для select(..., item:items(...)) и RLS.
create or replace function public.admin_inbox_search(p_search text, p_item_id uuid)
returns setof public.inquiries
language sql stable security invoker set search_path = public, pg_temp as $$
  with needle as (
    select lower(nullif(btrim(p_search), '')) as term,
           case when p_search ~ '^[+()0-9 -]+$'
                then nullif(regexp_replace(p_search, '[^0-9]', '', 'g'), '') end as phone
  )
  select q.*
    from inquiries q cross join needle n
   where (select is_admin())
     and (p_item_id is null or exists (
       select from inquiry_linked_items(array[q.id]) l where l.item_id = p_item_id
     ))
     and (n.term is null
       or strpos(lower(concat_ws(chr(10), q.customer_name, q.email, q.telegram, q.phone,
                                 q.message_ru, q.admin_note)), n.term) > 0
       or strpos(regexp_replace(q.phone, '[^0-9]', '', 'g'), n.phone) > 0
       or exists (
         select from jsonb_array_elements(case when jsonb_typeof(q.items_snapshot) = 'array'
           then q.items_snapshot else '[]'::jsonb end) e
          where strpos(lower(e->>'title'), n.term) > 0
       )
       or exists (
         select from inquiry_linked_items(array[q.id]) l where strpos(lower(l.title_ru), n.term) > 0
       )
     );
$$;

-- Один проход по выдаче для всех счётчиков. Верхняя граница дня исключающая.
create or replace function public.admin_inbox_counts(
  p_search text, p_item_id uuid, p_type public.inquiry_type, p_start timestamptz, p_end timestamptz
) returns table (status public.inquiry_status, n bigint)
language sql stable security invoker set search_path = public, pg_temp as $$
  select q.status, count(*)
    from admin_inbox_search(p_search, p_item_id) q
   where (p_type is null or q.type = p_type)
     and (p_start is null or q.created_at >= p_start)
     and (p_end is null or q.created_at < p_end)
   group by q.status;
$$;

-- Состав определяет та же функция, которой пользуется резерв. Добавляем данные
-- для карточки и связь с активным резервом, не раскрывая контакты клиента.
drop function if exists public.admin_inbox_items(uuid[]);
create function public.admin_inbox_items(p_inquiry_ids uuid[])
returns table (
  inquiry_id uuid, item_id uuid, slug text, title_ru text, status public.item_status,
  reserved_here boolean, held_by uuid, image text, maker text, dating text,
  price numeric, currency public.currency, prior_slugs text[],
  sold_here boolean, sale_needs_review boolean, composition_verified boolean
)
language sql stable security definer set search_path = public, pg_temp as $$
  select l.*, active.inquiry_id,
         (select im.storage_path from item_images im where im.item_id = i.id
           order by im.is_primary desc, im.sort_order, im.id limit 1),
         m.name_ru, i.year_made_text, case when not i.price_on_request then i.price end, i.currency,
         array(select substr(sr.old_path, 7) from slug_redirects sr
                where sr.item_id = i.id and sr.old_path like '/item/%'
               union
               select binding.slug from internal.legacy_inquiry_items binding
                where binding.item_id = i.id and binding.inquiry_id = l.inquiry_id),
         i.status = 'sold' and exists (
           select 1 from item_reservations r where r.id = sale.reservation_id
             and r.inquiry_id = l.inquiry_id and r.close_reason = 'sold'
         ),
         i.status = 'sold' and sale.item_id is null and exists (
           select 1 from item_reservations r where r.item_id = i.id
             and r.inquiry_id = l.inquiry_id and r.close_reason = 'sold'
         ),
         -- Старый резерв может дать видимую строку даже при утраченной связи.
         coalesce(c.missing_pos is null and not c.has_duplicate and l.item_id = any(c.item_ids), false)
    from inquiry_linked_items(p_inquiry_ids) l
    left join internal.inquiry_composition(p_inquiry_ids) c on c.inquiry_id = l.inquiry_id
    join items i on i.id = l.item_id
    left join makers m on m.id = i.maker_id
    left join internal.current_item_sales sale on sale.item_id = i.id
    left join item_reservations active on active.item_id = i.id and active.closed_at is null
   where (select is_admin())
   order by l.inquiry_id, l.item_id;
$$;

revoke execute on function public.admin_inbox_search(text, uuid),
  public.admin_inbox_counts(text, uuid, public.inquiry_type, timestamptz, timestamptz),
  public.admin_inbox_items(uuid[]) from public, anon;
grant execute on function public.admin_inbox_search(text, uuid),
  public.admin_inbox_counts(text, uuid, public.inquiry_type, timestamptz, timestamptz),
  public.admin_inbox_items(uuid[]) to authenticated;
