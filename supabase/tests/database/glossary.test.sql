-- 0032: словарь терминов /slovar. Публично — только опубликованные термины и их источники;
-- пишет только админ; используемый источник не удаляется; slug — по правилу адреса.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000f2', 'pgtap-glossary-admin@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000f2', 'manager')
  on conflict (id) do update set role = 'manager';

insert into glossary_terms (id, slug, term_ru, short_def_ru, status) values
  ('e3000000-0000-4000-8000-000000000001', 'zz-biskvit', 'Бисквит', 'Неглазурованный фарфор', 'published'),
  ('e3000000-0000-4000-8000-000000000002', 'zz-lyustr', 'Люстр', 'Металлизированное покрытие', 'review');
insert into reference_sources (id, title) values
  ('e3000000-0000-4000-8000-000000000101', 'Словарь: источник'),
  ('e3000000-0000-4000-8000-000000000102', 'Словарь: свободный источник');
insert into glossary_sources (term_id, source_id, supports) values
  ('e3000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000101', '{description}'),
  ('e3000000-0000-4000-8000-000000000002', 'e3000000-0000-4000-8000-000000000101', '{description}');

-- CHECK
select throws_ok(
  $$insert into glossary_terms (slug, term_ru) values ('Bad Slug', 'x')$$,
  '23514', null, 'slug термина — по правилу адреса');
select throws_ok(
  $$insert into glossary_terms (slug, term_ru) values ('zz-empty', '   ')$$,
  '23514', null, 'термин не пустой');
select throws_ok(
  $$insert into glossary_terms (slug, term_ru) values ('zz-biskvit', 'Дубль')$$,
  '23505', null, 'slug термина уникален');

-- Аноним
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select results_eq($$select slug from glossary_terms where slug like 'zz-%' order by slug$$, array['zz-biskvit'],
  'аноним видит только опубликованный термин');
select is((select count(*)::int from glossary_sources where source_id = 'e3000000-0000-4000-8000-000000000101'), 1,
  'аноним видит источники только опубликованного термина');
select throws_ok($$insert into glossary_terms (slug, term_ru) values ('zz-anon', 'x')$$,
  '42501', null, 'аноним не пишет термины');
select throws_ok(
  $$insert into glossary_sources (term_id, source_id) values ('e3000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000102')$$,
  '42501', null, 'аноним не пишет источники терминов');
reset role;

-- Админ
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000f2","role":"authenticated"}';
select is((select count(*)::int from glossary_terms where slug like 'zz-%'), 2, 'админ видит термины на проверке');
select lives_ok($$insert into glossary_terms (slug, term_ru, status) values ('zz-admin', 'Админский', 'draft')$$,
  'админ создаёт термин');
select lives_ok($$update glossary_terms set status = 'published' where slug = 'zz-lyustr'$$, 'админ публикует термин');
select throws_ok(
  $$delete from reference_sources where id = 'e3000000-0000-4000-8000-000000000101'$$,
  '23503', null, 'источник, на который ссылается термин, не удаляется');
select lives_ok($$delete from reference_sources where id = 'e3000000-0000-4000-8000-000000000102'$$,
  'свободный источник удаляется');
select lives_ok($$delete from glossary_terms where slug = 'zz-admin'$$, 'админ удаляет термин');
reset role;

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS включён на всех таблицах public, включая словарь');

select * from finish();
rollback;
