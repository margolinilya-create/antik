-- Роли админки (0029, D-01): писать в profiles может только владелец; свою роль и свою строку
-- не меняет никто; последнего владельца нельзя ни понизить, ни удалить (PR001, PR002).
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

select policies_are('public', 'profiles',
  array['profiles_self_read', 'profiles_owner_insert', 'profiles_owner_update', 'profiles_owner_delete'],
  'на profiles нет общей админской политики записи: только чтение и запись владельца');
select has_trigger('public', 'profiles', 'profiles_00_role_guard', 'на profiles есть триггер защиты ролей');

-- O1, O2 — владельцы, M — менеджер, V — без роли админа, N — пользователь без профиля.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000d1', 'pgtap-roles-o1@reliqua.test'),
  ('00000000-0000-4000-8000-0000000000d2', 'pgtap-roles-o2@reliqua.test'),
  ('00000000-0000-4000-8000-0000000000d3', 'pgtap-roles-m@reliqua.test'),
  ('00000000-0000-4000-8000-0000000000d4', 'pgtap-roles-v@reliqua.test'),
  ('00000000-0000-4000-8000-0000000000d5', 'pgtap-roles-n@reliqua.test');
insert into profiles (id, role) values
  ('00000000-0000-4000-8000-0000000000d1', 'owner'),
  ('00000000-0000-4000-8000-0000000000d2', 'owner'),
  ('00000000-0000-4000-8000-0000000000d3', 'manager'),
  ('00000000-0000-4000-8000-0000000000d4', 'viewer');

-- Менеджер ------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000d3","role":"authenticated"}';
select is((select count(*)::int from profiles where id::text like '00000000-0000-4000-8000-0000000000d%'), 4,
  'менеджер читает все профили (админке нужны роли)');
update profiles set role = 'owner' where id = '00000000-0000-4000-8000-0000000000d3';
update profiles set role = 'manager' where id = '00000000-0000-4000-8000-0000000000d1';
update profiles set role = 'owner' where id = '00000000-0000-4000-8000-0000000000d4';
delete from profiles where id = '00000000-0000-4000-8000-0000000000d1';
select throws_ok(
  $$insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000d5', 'owner')$$,
  '42501', null, 'менеджер не создаёт профиль (в том числе владельца)');
reset role;
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d3'), 'manager',
  'менеджер не повышает себя до владельца');
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d1'), 'owner',
  'менеджер не понижает владельца');
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d4'), 'viewer',
  'менеджер не выдаёт роль владельца другому');
select is((select count(*)::int from profiles where id = '00000000-0000-4000-8000-0000000000d1'), 1,
  'менеджер не удаляет профиль владельца');

-- Без роли админа -------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000d4","role":"authenticated"}';
select is((select count(*)::int from profiles where id::text like '00000000-0000-4000-8000-0000000000d%'), 1,
  'пользователь без роли админа видит только свой профиль');
update profiles set role = 'owner' where id = '00000000-0000-4000-8000-0000000000d4';
reset role;
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d4'), 'viewer',
  'пользователь без роли админа не повышает себя');

-- Аноним ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select throws_ok(
  $$insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000d5', 'owner')$$,
  '42501', null, 'аноним не создаёт профиль');
reset role;

-- Владелец -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}';
select lives_ok(
  $$update profiles set role = 'manager' where id = '00000000-0000-4000-8000-0000000000d4'$$,
  'владелец назначает пользователя менеджером');
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d4'), 'manager',
  'роль менеджера записана');
select lives_ok(
  $$update profiles set role = 'viewer' where id = '00000000-0000-4000-8000-0000000000d4'$$,
  'владелец снимает роль менеджера');
select is((select role from profiles where id = '00000000-0000-4000-8000-0000000000d4'), 'viewer',
  'роль снята');
select lives_ok(
  $$insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000d5', 'manager')$$,
  'владелец создаёт профиль менеджера');
select lives_ok(
  $$delete from profiles where id = '00000000-0000-4000-8000-0000000000d5'$$,
  'владелец удаляет чужой профиль');
select throws_ok(
  $$update profiles set role = 'manager' where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'PR002', null, 'владелец не меняет свою роль');
select throws_ok(
  $$delete from profiles where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'PR002', null, 'владелец не удаляет свой профиль');
select lives_ok(
  $$update profiles set role = 'manager' where id = '00000000-0000-4000-8000-0000000000d2'$$,
  'владелец понижает другого владельца, пока владелец остаётся');
reset role;

-- Последний владелец (даже из SQL без сессии: роли меняют через SQL/MCP) --------------
set local request.jwt.claims to '';
update profiles set role = 'manager'
  where role = 'owner' and id <> '00000000-0000-4000-8000-0000000000d1';
select is((select count(*)::int from profiles where role = 'owner'), 1, 'остался один владелец');
select throws_ok(
  $$update profiles set role = 'viewer' where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'PR001', null, 'последнего владельца нельзя понизить');
select throws_ok(
  $$delete from profiles where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'PR001', null, 'последнего владельца нельзя удалить');
select throws_ok(
  $$delete from auth.users where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'PR001', null, 'удаление пользователя-последнего владельца (каскад) тоже отклоняется');
select throws_ok(
  $$insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000d5', 'admin')$$,
  '23514', null, 'роль — только owner, manager или viewer');

select * from finish();
rollback;
