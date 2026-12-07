begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS включён на всех таблицах public');

set local role anon;
select is((select count(*)::int from inquiries), 0, 'anon не читает заявки');
select is((select count(*)::int from items where status = 'draft'), 0, 'anon не видит черновики');

select * from finish();
rollback;
