begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- Без SELECT-политики Storage не видит объекты bucket: list() отдаёт [], а remove() —
-- это DELETE … RETURNING по видимым строкам, он ничего не удаляет (0027).
select policy_cmd_is('storage', 'objects', 'item_images_admin_select', 'select',
  'на storage.objects есть SELECT-политика для админа');

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000c1', 'pgtap-owner-st@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000c1', 'owner')
  on conflict (id) do update set role = 'owner';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000c2', 'pgtap-manager-st@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000c2', 'manager')
  on conflict (id) do update set role = 'manager';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000c3', 'pgtap-viewer-st@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000c3', 'viewer')
  on conflict (id) do update set role = 'viewer';

insert into storage.objects (bucket_id, name) values
  ('item-images', 'items/pgtap-storage/a.webp'),
  ('item-images', 'journal/pgtap-storage/b.webp');

set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select is((select count(*)::int from storage.objects where name like '%/pgtap-storage/%'), 0,
  'аноним не видит объекты bucket (список файлов закрыт, 0004)');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000c3","role":"authenticated"}';
select is((select count(*)::int from storage.objects where name like '%/pgtap-storage/%'), 0,
  'пользователь без роли админа не видит объекты bucket');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}';
select is((select count(*)::int from storage.objects where name like '%/pgtap-storage/%'), 2,
  'владелец видит объекты bucket — list() и remove() работают');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000c2","role":"authenticated"}';
select is((select count(*)::int from storage.objects where name like '%/pgtap-storage/%'), 2,
  'менеджер видит объекты bucket');
reset role;

select is(
  (select count(*)::int from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT'
      and roles @> array['anon']::name[]),
  0, 'SELECT-политики для anon на storage.objects нет');

select * from finish();
rollback;
