-- 0030: справочник марок фарфора. Публично — только опубликованные марки опубликованных
-- фабрик; приватные заметки — только админу; search_marks не падает на мусорном вводе.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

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

-- Тексты фабрик, связи и источники: у черновой фабрики не видны анониму (черновик не проверен).
insert into maker_reference_texts (maker_id, body_ru)
values ('00000000-0000-4000-8000-00000000e001', 'История опубликованной фабрики'),
       ('00000000-0000-4000-8000-00000000e002', 'Черновик истории, не проверен');
insert into reference_sources (id, title) values ('00000000-0000-4000-8000-00000000e201', 'Источник');
insert into maker_sources (maker_id, source_id)
values ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000e201'),
       ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000e201');
insert into maker_relations (from_maker_id, to_maker_id, relation)
values ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000e001', 'acquired');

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
  $$select slug from marks
    where maker_id in ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000e002')
    order by slug$$,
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
  search_marks('{"q":"meisen","maker":"zz-test"}')->'marks'->0->>'slug', 'pub-mark',
  'опечатка в надписи находит марку (pg_trgm)');
select is(
  -- Другие тестовые фабрики тоже могут выпускать синие марки.
  (search_marks('{"maker":"zz-test","year":"абв","limit":"x","color":"blue"}')->>'total')::int, 1,
  'мусор в числовых полях игнорируется');
select is(
  (search_marks('{"q":"100%_"}')->>'total')::int, 0,
  'спецсимволы ilike экранируются');
select results_eq(
  $$select body_ru from maker_reference_texts
    where maker_id in ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000e002')$$,
  array['История опубликованной фабрики'],
  'аноним видит историю только опубликованной фабрики');
select is(
  (select count(*)::int from maker_sources), 1,
  'аноним видит источники только опубликованной фабрики');
select is(
  (select count(*)::int from maker_relations), 0,
  'связь с черновой фабрикой анониму не видна');
select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public' and table_name = 'makers' and column_name = 'reference_body_ru'),
  0, 'черновик истории не лежит в публичной строке makers');
select throws_ok(
  $$insert into maker_reference_texts (maker_id, body_ru) values ('00000000-0000-4000-8000-00000000e001', 'x')$$,
  '42501', null, 'аноним не пишет тексты фабрик');
select throws_ok(
  $$insert into marks (maker_id, slug, name_ru) values ('00000000-0000-4000-8000-00000000e001', 'anon-mark', 'x')$$,
  '42501', null, 'аноним не пишет марки');
reset role;

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS включён на всех таблицах public, включая справочные');

-- 0033: рисунок марки из книги — отдельный вид источника фото.
select ok(
  'book' = any(enum_range(null::public.mark_image_source)::text[]),
  'mark_image_source: есть вид «book» (рисунок из книги)'
);

select ok(
  'museum' = any(enum_range(null::public.mark_image_source)::text[]),
  'mark_image_source: есть вид «museum»'
);
select ok(
  'tradition' = any(enum_range(null::public.maker_kind)::text[]),
  'maker_kind: есть вид «tradition»'
);

select * from finish();
rollback;
