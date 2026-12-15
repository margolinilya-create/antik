-- Админка справочника марок (0031): загрузка фото марок в marks/<uuid>/<файл>, марки предмета
-- видны анониму только у опубликованного предмета, используемый источник и фабрика с марками
-- не удаляются, набор марок предмета — одной RPC set_item_marks.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000f1', 'pgtap-ref-admin@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000f1', 'manager')
  on conflict (id) do update set role = 'manager';

insert into makers (id, slug, name_ru, reference_status) values
  ('a1000000-0000-4000-8000-000000000001', 'pgtap-ra-fab', 'RA фабрика', 'published'),
  ('a1000000-0000-4000-8000-000000000002', 'pgtap-ra-empty', 'RA пустая', 'draft');
insert into marks (id, maker_id, slug, name_ru, status) values
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'ra-a', 'RA a', 'published'),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'ra-b', 'RA b', 'published'),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 'ra-c', 'RA c', 'published');
insert into items (id, slug, title_ru, status) values
  ('c1000000-0000-4000-8000-000000000001', 'pgtap-ra-live', 'RA в наличии', 'in_stock'),
  ('c1000000-0000-4000-8000-000000000002', 'pgtap-ra-draft', 'RA черновик', 'draft');
insert into item_marks (item_id, mark_id) values
  ('c1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001'),
  ('c1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000001');
insert into reference_sources (id, title) values
  ('d1000000-0000-4000-8000-000000000001', 'RA источник занят'),
  ('d1000000-0000-4000-8000-000000000002', 'RA источник свободен');
insert into mark_sources (mark_id, source_id) values
  ('b1000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001');
insert into maker_sources (maker_id, source_id) values
  ('a1000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001');

-- 1. Storage: фото марки.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000f1","role":"authenticated"}';
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'marks/b1000000-0000-4000-8000-000000000001/5a1c3d1e-1c9a-4b55-9f1e-2d7c1a0b9e11.webp')$$,
  'фото марки: marks/<uuid>/<файл>');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('item-images', 'marks/x/a.webp')$$,
  '42501', null, 'папка марки — не uuid');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'reference/marks/b1000000-0000-4000-8000-000000000001/a.webp')$$,
  '42501', null, 'старый префикс reference/ не принимается');
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'items/c1000000-0000-4000-8000-000000000001/7a1c3d1e-1c9a-4b55-9f1e-2d7c1a0b9e11.webp')$$,
  'фото предмета по-прежнему загружается');

-- 2. set_item_marks: замена набора, очистка, неизвестная марка.
select lives_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001',
  array['b1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000003']::uuid[],
  array['b1000000-0000-4000-8000-000000000001']::uuid[])$$,
  'админ задаёт марки предмета');
select results_eq(
  $$select mark_id from item_marks where item_id = 'c1000000-0000-4000-8000-000000000001' order by mark_id$$,
  $$values ('b1000000-0000-4000-8000-000000000002'::uuid), ('b1000000-0000-4000-8000-000000000003'::uuid)$$,
  'набор заменён: {a} → {b, c}');
select throws_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001', '{}'::uuid[], array['b1000000-0000-4000-8000-000000000001']::uuid[])$$,
  'IT001', null, 'старая форма не может снять новые марки');
select throws_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001', '{}'::uuid[], null)$$,
  'IT001', null, 'неизвестный исходный набор не позволяет очистить марки');
select throws_ok($$delete from item_marks where item_id = 'c1000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'напрямую удалить связи из клиента нельзя');
select ok(to_regprocedure('public.set_item_marks(uuid,uuid[])') is null, 'нет старой RPC без проверки исходного набора');
select results_eq(
  $$select mark_id from item_marks where item_id = 'c1000000-0000-4000-8000-000000000001' order by mark_id$$,
  $$values ('b1000000-0000-4000-8000-000000000002'::uuid), ('b1000000-0000-4000-8000-000000000003'::uuid)$$,
  'после отказов обе новые марки на месте');
select lives_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001',
  array['b1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002']::uuid[],
  array['b1000000-0000-4000-8000-000000000003', 'b1000000-0000-4000-8000-000000000002']::uuid[])$$,
  'повтор в списке не ломает');
select is((select count(*)::int from item_marks where item_id = 'c1000000-0000-4000-8000-000000000001'), 1,
  'осталась одна марка');
select throws_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001',
  array['b1000000-0000-4000-8000-0000000000ff']::uuid[],
  array['b1000000-0000-4000-8000-000000000002']::uuid[])$$, '23503', null, 'неизвестная марка — 23503');
select throws_ok($$select set_item_marks('c1000000-0000-4000-8000-0000000000ff', '{}'::uuid[],
  array[]::uuid[])$$,
  'P0002', null, 'неизвестный предмет — P0002');
select lives_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001', '{}'::uuid[],
  array['b1000000-0000-4000-8000-000000000002']::uuid[])$$,
  'пустой набор очищает');
select is((select count(*)::int from item_marks where item_id = 'c1000000-0000-4000-8000-000000000001'), 0,
  'марок у предмета нет');
select lives_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001',
  array['b1000000-0000-4000-8000-000000000001']::uuid[],
  array[]::uuid[])$$, 'вернули марку a');
reset role;

-- 3. Аноним: марки предмета — только у опубликованного предмета; RPC недоступна.
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select results_eq(
  $$select item_id from item_marks where mark_id = 'b1000000-0000-4000-8000-000000000001'$$,
  $$values ('c1000000-0000-4000-8000-000000000001'::uuid)$$,
  'аноним видит марку только у предмета в наличии, не у черновика');
select throws_ok($$select set_item_marks('c1000000-0000-4000-8000-000000000001', '{}'::uuid[],
  array['b1000000-0000-4000-8000-000000000001']::uuid[])$$,
  '42501', null, 'аноним не вызывает set_item_marks');
reset role;

-- 4. Защита удаления: источник и фабрика с марками.
select throws_ok($$delete from reference_sources where id = 'd1000000-0000-4000-8000-000000000001'$$,
  '23503', null, 'используемый источник не удаляется');
select is((select count(*)::int from mark_sources where source_id = 'd1000000-0000-4000-8000-000000000001'), 1,
  'ссылка марки на источник на месте');
select lives_ok($$delete from reference_sources where id = 'd1000000-0000-4000-8000-000000000002'$$,
  'свободный источник удаляется');
select throws_ok($$delete from makers where id = 'a1000000-0000-4000-8000-000000000001'$$,
  'RF001', null, 'фабрика с марками не удаляется (марки не уходят каскадом)');

select * from finish();
rollback;
