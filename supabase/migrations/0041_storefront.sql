-- Один выбор для главной и по одному на видимый раздел.
set lock_timeout = '5s';
create table public.storefront_slots (
  slot text primary key,
  category_id uuid references public.categories(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  image_id uuid references public.item_images(id) on delete set null,
  caption_ru text not null default '' check (char_length(caption_ru) <= 220),
  mobile_caption_ru text not null default '' check (char_length(mobile_caption_ru) <= 110),
  updated_at timestamptz not null default now(),
  check (slot = coalesce(category_id::text, 'home')),
  check (slot = 'home' or (caption_ru = '' and mobile_caption_ru = ''))
);
create trigger storefront_version before update on public.storefront_slots
  for each row execute function internal.next_record_version();
alter table public.storefront_slots enable row level security;
revoke all on public.storefront_slots from public, anon, authenticated;
grant select on public.storefront_slots to anon, authenticated;
grant insert (slot, category_id, item_id, image_id, caption_ru, mobile_caption_ru),
      update (item_id, image_id, caption_ru, mobile_caption_ru) on public.storefront_slots to authenticated;
create policy storefront_public on public.storefront_slots for select using (
  exists (select from public.items i join public.item_images p on p.item_id = i.id
          where i.id = storefront_slots.item_id and i.status = 'in_stock' and i.archived_at is null
          and (storefront_slots.category_id is null or (i.category_id = storefront_slots.category_id and
            exists (select from public.categories c where c.id = i.category_id and c.is_visible)))
          and (storefront_slots.image_id is null or p.id = storefront_slots.image_id))
);
create policy storefront_staff on public.storefront_slots for all to authenticated
  using ((select is_admin())) with check ((select is_admin()) and (
    (item_id is null and image_id is null and caption_ru = '' and mobile_caption_ru = '') or
    exists (select from public.items i join public.item_images p on p.item_id = i.id
            where i.id = storefront_slots.item_id and i.status = 'in_stock' and i.archived_at is null
            and p.id = storefront_slots.image_id
            and (storefront_slots.category_id is null or (i.category_id = storefront_slots.category_id and
              exists (select from public.categories c where c.id = i.category_id and c.is_visible))))
  ));

-- Одним запросом выбираем доступные обложки по всему каталогу, независимо от пагинации.
create function public.storefront_covers()
returns table (category_slug text, item_slug text, image_id uuid, storage_path text,
               caption_ru text, mobile_caption_ru text)
language sql stable security invoker set search_path = public, pg_temp as $$
  with targets as (
    select c.slug, c.id, s.item_id, s.image_id, ''::text as caption_ru, ''::text as mobile_caption_ru
    from categories c left join storefront_slots s on s.category_id = c.id where c.is_visible
    union all
    select null, null, s.item_id, s.image_id, s.caption_ru, s.mobile_caption_ru
    from storefront_slots s where s.slot = 'home'
  )
  select t.slug, cover.slug, cover.id, cover.storage_path, t.caption_ru, t.mobile_caption_ru
  from targets t cross join lateral (
    select i.slug, p.id, p.storage_path
    from items i join item_images p on p.item_id = i.id
    where i.status = 'in_stock' and i.archived_at is null
      and (i.category_id = t.id or (t.id is null and i.id = t.item_id))
    order by (i.id = t.item_id) desc, i.published_at desc nulls last, i.id,
             (p.id = t.image_id) desc, p.is_primary desc nulls last, p.sort_order, p.id
    limit 1
  ) cover;
$$;
revoke all on function public.storefront_covers() from public;
grant execute on function public.storefront_covers() to anon, authenticated;

-- Начальные настройки согласованной витрины. Ручной порядок справочника сохраняем.
with defaults(slug, old_pos, new_pos) as (
  values ('zhivopis',1,1), ('ikony',2,6), ('skulptura',3,4), ('farfor',4,2),
         ('steklo',5,3), ('serebro-i-metally',6,5)
)
update public.categories c set sort_order = d.new_pos from defaults d
where c.slug = d.slug and d.new_pos <> d.old_pos and
  (select count(*) from public.categories x join defaults y on x.slug=y.slug and x.sort_order=y.old_pos) = 6;

insert into public.storefront_slots (slot, category_id, item_id, image_id)
select c.id::text, c.id, i.id, p.id from public.categories c join public.items i on i.category_id = c.id
cross join lateral (select id from public.item_images where item_id = i.id
  order by is_primary desc nulls last, sort_order, id limit 1) p
where (c.slug, i.slug) in (('farfor','dama-i-kavaler-volkstedt'), ('steklo','biches-lalique'))
  and i.status = 'in_stock' and i.archived_at is null and c.is_visible;

insert into public.storefront_slots (slot, item_id, image_id, caption_ru, mobile_caption_ru)
select 'home', i.id, p.id,
  'Лепестки маргариток расходятся от центра чаши. На просвет особенно хорошо виден рельеф сатинированного стекла.',
  'На просвет виден рельеф маргариток на сатинированном стекле.'
from public.items i join (
  select id, item_id, row_number() over (partition by item_id order by is_primary desc nulls last, sort_order, id) as n
  from public.item_images
) p on p.item_id = i.id
where i.slug = 'marguerites-lalique' and i.status = 'in_stock' and i.archived_at is null
order by (p.n = 2) desc, p.n limit 1;
