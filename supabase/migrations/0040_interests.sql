-- Номера для сотрудников. UUID остаётся ключом всех связей и адресов.
-- PostgreSQL проставит номера существующим заявкам без UPDATE и смены updated_at.
set lock_timeout = '5s';
alter table public.inquiries add column inquiry_no bigint generated always as identity;
alter table public.inquiries add constraint inquiries_number_key unique (inquiry_no);
revoke all on sequence public.inquiries_inquiry_no_seq from public, anon, authenticated;

-- Отдельная запись на пару «предмет + контакт». Никаких изменений items или inquiries.
create table public.item_interests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete restrict,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  customer_name text not null check (length(btrim(customer_name)) between 1 and 120),
  contact text not null check (length(btrim(contact)) between 3 and 254 and contact !~ '[[:cntrl:]]'),
  contact_key text generated always as (
    case when contact ~ '^[+()0-9 .-]+$'
      then regexp_replace(regexp_replace(contact, '[^0-9]', '', 'g'), '^8([0-9]{10})$', '7\1')
      else lower(btrim(contact)) end
  ) stored,
  note text not null default '' check (char_length(note) <= 2000),
  state text not null default 'interested' check (state in ('interested','contacted','closed')),
  follow_up_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint item_interests_contact unique (item_id, contact_key),
  constraint closed_has_no_follow_up check (state <> 'closed' or follow_up_on is null)
);
alter table public.item_interests enable row level security;
revoke all on table public.item_interests from public, anon, authenticated;
grant select, delete on public.item_interests to authenticated;
grant insert (item_id, inquiry_id, customer_name, contact, note, state, follow_up_on),
      update (customer_name, contact, note, state, follow_up_on) on public.item_interests to authenticated;
create policy interests_read on public.item_interests for select to authenticated using ((select is_admin()));
create policy interests_create on public.item_interests for insert to authenticated with check ((select is_admin()));
create policy interests_edit on public.item_interests for update to authenticated
  using ((select is_admin())) with check ((select is_admin()));
create policy interests_delete on public.item_interests for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner'));
create trigger interests_version before update on public.item_interests
  for each row execute function internal.next_record_version();
create index item_interests_follow_up on public.item_interests(follow_up_on, updated_at desc)
  where state <> 'closed';
create index item_interests_inquiry on public.item_interests(inquiry_id) where inquiry_id is not null;

-- Контакт в поиске передаётся только в теле POST.
create function public.admin_interest_search(p_term text)
returns setof public.item_interests
language sql stable security invoker set search_path = public, pg_temp as $$
  select i.* from public.item_interests i join public.items t on t.id = i.item_id
  where (select is_admin()) and (
    strpos(lower(concat_ws(chr(10), i.customer_name, i.contact, t.title_ru, t.slug)), lower(btrim(p_term))) > 0
    or (p_term ~ '^[+()0-9 .-]+$' and
        strpos(i.contact_key, nullif(regexp_replace(p_term, '[^0-9]', '', 'g'), '')) > 0)
  );
$$;
revoke all on function public.admin_interest_search(text) from public, anon;
grant execute on function public.admin_interest_search(text) to authenticated;

-- Номер ищется целиком, со знаком № или # и без него. Общие фильтры и CSV используют ту же функцию.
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
       or q.inquiry_no::text = coalesce(nullif(ltrim(regexp_replace(n.term, '^[№#][[:space:]]*', ''), '0'), ''), '0')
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

reset lock_timeout;
