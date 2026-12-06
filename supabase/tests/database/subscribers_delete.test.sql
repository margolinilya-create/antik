begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into subscribers (id, email, source)
values ('70000000-0000-4000-8000-000000000001', 'pgtap-sub@example.com', 'pgtap');
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000b4', 'pgtap-owner4@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b4', 'owner')
  on conflict (id) do update set role = 'owner';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000b5', 'pgtap-viewer@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b5', 'viewer')
  on conflict (id) do update set role = 'viewer';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000b6', 'pgtap-manager@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b6', 'manager')
  on conflict (id) do update set role = 'manager';

set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
delete from subscribers where id = '70000000-0000-4000-8000-000000000001';
reset role;
select is((select count(*)::int from subscribers where id = '70000000-0000-4000-8000-000000000001'), 1,
  'аноним не удаляет подписчика');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b5","role":"authenticated"}';
delete from subscribers where id = '70000000-0000-4000-8000-000000000001';
reset role;
select is((select count(*)::int from subscribers where id = '70000000-0000-4000-8000-000000000001'), 1,
  'пользователь без роли админа не удаляет подписчика');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b6","role":"authenticated"}';
delete from subscribers where id = '70000000-0000-4000-8000-000000000001';
reset role;
select is((select count(*)::int from subscribers where id = '70000000-0000-4000-8000-000000000001'), 1,
  'менеджер не удаляет подписчика: только владелец (решение владельца)');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b4","role":"authenticated"}';
select lives_ok($$delete from subscribers where id = '70000000-0000-4000-8000-000000000001'$$,
  'владелец удаляет подписчика (отзыв согласия)');
reset role;
select is((select count(*)::int from subscribers where id = '70000000-0000-4000-8000-000000000001'), 0,
  'строки подписчика больше нет');

select * from finish();
rollback;
