-- 0030: справочник марок фарфора. Публично — только опубликованные марки опубликованных
-- фабрик; приватные заметки — только админу; search_marks не падает на мусорном вводе.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into makers (id, slug, name_ru, reference_status, country_code, name_original)
values
  ('00000000-0000-4000-8000-00000000e001', 'zz-test', 'Тестовая фабрика', 'published', 'DE', 'Testfabrik'),
  ('00000000-0000-4000-8000-00000000e002', 'zz-draft', 'Черновая фабрика', 'draft', 'DE', null);

insert into marks (id, maker_id, slug, name_ru, inscription_text, inscription_translit, year_from, year_to, status, colors)
values
  ('00000000-0000-4000-8000-00000000e101', '00000000-0000-4000-8000-00000000e001', 'pub-mark',
   'Опубликованная марка', 'Meissen', 'Мейсен', 1924, 1934, 'published', '{blue}'),
  ('00000000-0000-4000-8000-00000000e102', '00000000-0000-4000-8000-00000000e001', 'draft-mark',
   'Марка на проверке', 'Review', null, null, null, 'review', '{}'),
  ('00000000-0000-4000-8000-00000000e103', '00000000-0000-4000-8000-00000000e002', 'hidden-mark',
   'Марка черновой фабрики', 'Hidden', null, 1900, null, 'published', '{}');

insert into mark_private_notes (mark_id, note)
values ('00000000-0000-4000-8000-00000000e101', 'Приватная заметка владельца');

insert into dating_clues (slug, phrase, year_from, year_to, status)
values ('zz-made-in', 'Made in Test', 1891, null, 'published'),
       ('zz-draft-clue', 'Draft clue', null, null, 'draft');

-- CHECK -----------------------------------------------------------------
select throws_ok(
  $$insert into marks (maker_id, slug, name_ru) values ('00000000-0000-4000-8000-00000000e001', 'Bad Slug', 'x')$$,
  '23514', null, 'slug марки — по правилу адреса');
select throws_ok(
  $$insert into makers (slug, name_ru) values ('strana', 'Занятый адрес')$$,
  '23514', null, 'slug фабрики не может быть strana');
select throws_ok(
  $$insert into makers (slug, name_ru) values ('priznaki', 'Занятый адрес')$$,
  '23514', null, 'slug фабрики не может быть priznaki');
select throws_ok(
  $$insert into marks (maker_id, slug, name_ru, year_from, year_to)
    values ('00000000-0000-4000-8000-00000000e001', 'bad-years', 'x', 1900, 1800)$$,
  '23514', null, '«год от» не позже «года до»');
select throws_ok(
  $$insert into makers (slug, name_ru, country_code) values ('zz-bad-country', 'x', 'deu')$$,
  '23514', null, 'код страны — две заглавные латинские буквы');
select throws_ok(
  $$insert into reference_sources (title, url) values ('x', 'javascript:alert(1)')$$,
  '23514', null, 'ссылка на источник — только http(s)');

-- Аноним ----------------------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select results_eq(
  $$select slug from marks order by slug$$,
  array['pub-mark'],
  'аноним видит только опубликованную марку опубликованной фабрики');
select is((select count(*)::int from mark_private_notes), 0, 'аноним не видит приватные заметки');
select results_eq(
  $$select slug from dating_clues order by slug$$,
  array['zz-made-in'],
  'аноним видит только опубликованные датирующие надписи');
select is(
  (search_marks('{"maker":"zz-test"}')->>'total')::int, 1,
  'search_marks отдаёт только опубликованное');
select is(
  (search_marks(jsonb_build_object('q', repeat('я', 500)))->>'total')::int, 0,
  'длинный запрос не падает');
select is(
  search_marks('{"q":"meisen"}')->'marks'->0->>'slug', 'pub-mark',
  'опечатка в надписи находит марку (pg_trgm)');
select is(
  (search_marks('{"year":"абв","limit":"x","color":"blue"}')->>'total')::int, 1,
  'мусор в числовых полях игнорируется');
select is(
  (search_marks('{"q":"100%_"}')->>'total')::int, 0,
  'спецсимволы ilike экранируются');
select throws_ok(
  $$insert into marks (maker_id, slug, name_ru) values ('00000000-0000-4000-8000-00000000e001', 'anon-mark', 'x')$$,
  '42501', null, 'аноним не пишет марки');
reset role;

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS включён на всех таблицах public, включая справочные');

select * from finish();
rollback;
