begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- Справочники: по два термина в каждом (один используется, другой нет).
insert into categories (id, slug, name_ru) values
  ('c0000000-0000-4000-8000-000000000001', 'pgtap-g-cat-used', 'G категория занята'),
  ('c0000000-0000-4000-8000-000000000002', 'pgtap-g-cat-free', 'G категория свободна'),
  ('c0000000-0000-4000-8000-000000000003', 'pgtap-g-cat-draft', 'G категория с черновиком'),
  ('c0000000-0000-4000-8000-000000000004', 'pgtap-g-cat-arch', 'G категория с архивом'),
  ('c0000000-0000-4000-8000-000000000005', 'pgtap-g-cat-many', 'G категория с тремя'),
  ('c0000000-0000-4000-8000-000000000006', 'pgtap-g-cat-moved', 'G категория переехала');
insert into eras (id, slug, name_ru) values
  ('e0000000-0000-4000-8000-000000000001', 'pgtap-g-era-used', 'G эпоха занята'),
  ('e0000000-0000-4000-8000-000000000002', 'pgtap-g-era-free', 'G эпоха свободна');
insert into makers (id, slug, name_ru) values
  ('a0000000-0000-4000-8000-000000000001', 'pgtap-g-mk-used', 'G мастер занят'),
  ('a0000000-0000-4000-8000-000000000002', 'pgtap-g-mk-free', 'G мастер свободен');
insert into materials (id, slug, name_ru) values
  ('b0000000-0000-4000-8000-000000000001', 'pgtap-g-mat-used', 'G материал занят'),
  ('b0000000-0000-4000-8000-000000000002', 'pgtap-g-mat-free', 'G материал свободен');
insert into techniques (id, slug, name_ru) values
  ('d0000000-0000-4000-8000-000000000001', 'pgtap-g-tech-used', 'G техника занята'),
  ('d0000000-0000-4000-8000-000000000002', 'pgtap-g-tech-free', 'G техника свободна');

insert into items (id, slug, title_ru, status, category_id, era_id, maker_id) values
  ('f0000000-0000-4000-8000-000000000001', 'pgtap-g-item', 'G предмет', 'in_stock',
   'c0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000002', 'pgtap-g-draft', 'G черновик', 'draft',
   'c0000000-0000-4000-8000-000000000003', null, null),
  ('f0000000-0000-4000-8000-000000000003', 'pgtap-g-arch', 'G архив', 'archived',
   'c0000000-0000-4000-8000-000000000004', null, null),
  ('f0000000-0000-4000-8000-000000000004', 'pgtap-g-m1', 'G много 1', 'draft',
   'c0000000-0000-4000-8000-000000000005', null, null),
  ('f0000000-0000-4000-8000-000000000005', 'pgtap-g-m2', 'G много 2', 'sold',
   'c0000000-0000-4000-8000-000000000005', null, null),
  ('f0000000-0000-4000-8000-000000000006', 'pgtap-g-m3', 'G много 3', 'reserved',
   'c0000000-0000-4000-8000-000000000005', null, null),
  ('f0000000-0000-4000-8000-000000000007', 'pgtap-g-moved', 'G переезд', 'draft',
   'c0000000-0000-4000-8000-000000000006', null, null);
insert into item_materials (item_id, material_id)
  values ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001');
insert into item_techniques (item_id, technique_id)
  values ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001');

-- Занятый термин: отказ 23503, связь не тронута.
select throws_ok($$delete from categories where id = 'c0000000-0000-4000-8000-000000000001'$$, '23503', null,
  'категория с предметом не удаляется');
select is((select category_id from items where id = 'f0000000-0000-4000-8000-000000000001'),
  'c0000000-0000-4000-8000-000000000001'::uuid, 'у предмета осталась категория');
select throws_ok($$delete from eras where id = 'e0000000-0000-4000-8000-000000000001'$$, '23503', null,
  'эпоха с предметом не удаляется');
select is((select era_id from items where id = 'f0000000-0000-4000-8000-000000000001'),
  'e0000000-0000-4000-8000-000000000001'::uuid, 'у предмета осталась эпоха');
select throws_ok($$delete from makers where id = 'a0000000-0000-4000-8000-000000000001'$$, '23503', null,
  'мастер с предметом не удаляется');
select is((select maker_id from items where id = 'f0000000-0000-4000-8000-000000000001'),
  'a0000000-0000-4000-8000-000000000001'::uuid, 'у предмета остался мастер');
select throws_ok($$delete from materials where id = 'b0000000-0000-4000-8000-000000000001'$$, '23503', null,
  'материал со связью не удаляется');
select is((select count(*)::int from item_materials where material_id = 'b0000000-0000-4000-8000-000000000001'), 1,
  'связь предмета с материалом осталась');
select throws_ok($$delete from techniques where id = 'd0000000-0000-4000-8000-000000000001'$$, '23503', null,
  'техника со связью не удаляется');
select is((select count(*)::int from item_techniques where technique_id = 'd0000000-0000-4000-8000-000000000001'), 1,
  'связь предмета с техникой осталась');

-- Свободный термин удаляется как раньше.
select lives_ok($$delete from categories where id = 'c0000000-0000-4000-8000-000000000002'$$,
  'свободная категория удаляется');
select is((select count(*)::int from categories where id = 'c0000000-0000-4000-8000-000000000002'), 0, 'категории нет');
select lives_ok($$delete from eras where id = 'e0000000-0000-4000-8000-000000000002'$$,
  'свободная эпоха удаляется');
select is((select count(*)::int from eras where id = 'e0000000-0000-4000-8000-000000000002'), 0, 'эпохи нет');
select lives_ok($$delete from makers where id = 'a0000000-0000-4000-8000-000000000002'$$,
  'свободный мастер удаляется');
select is((select count(*)::int from makers where id = 'a0000000-0000-4000-8000-000000000002'), 0, 'мастера нет');
select lives_ok($$delete from materials where id = 'b0000000-0000-4000-8000-000000000002'$$,
  'свободный материал удаляется');
select is((select count(*)::int from materials where id = 'b0000000-0000-4000-8000-000000000002'), 0, 'материала нет');
select lives_ok($$delete from techniques where id = 'd0000000-0000-4000-8000-000000000002'$$,
  'свободная техника удаляется');
select is((select count(*)::int from techniques where id = 'd0000000-0000-4000-8000-000000000002'), 0, 'техники нет');

-- Статус предмета не важен.
select throws_ok($$delete from categories where id = 'c0000000-0000-4000-8000-000000000003'$$, '23503', null,
  'категория только с черновиком не удаляется');
select throws_ok($$delete from categories where id = 'c0000000-0000-4000-8000-000000000004'$$, '23503', null,
  'категория только с архивным предметом не удаляется');

-- detail — точное число ссылающихся строк.
create function pg_temp.delete_detail(p_id uuid) returns text language plpgsql as $$
declare d text;
begin
  delete from categories where id = p_id;
  return 'deleted';
exception when foreign_key_violation then
  get stacked diagnostics d = pg_exception_detail;
  return d;
end $$;
select is(pg_temp.delete_detail('c0000000-0000-4000-8000-000000000005'), '3',
  'detail — число предметов (черновик, проданный, в резерве)');
select is(pg_temp.delete_detail('c0000000-0000-4000-8000-000000000001'), '1', 'detail — «1» для одного предмета');

-- После переноса предметов термин удаляется.
update items set category_id = 'c0000000-0000-4000-8000-000000000001' where id = 'f0000000-0000-4000-8000-000000000007';
select lives_ok($$delete from categories where id = 'c0000000-0000-4000-8000-000000000006'$$,
  'после переноса предметов категория удаляется');
select is((select category_id from items where id = 'f0000000-0000-4000-8000-000000000007'),
  'c0000000-0000-4000-8000-000000000001'::uuid, 'перенесённый предмет не затронут');

select * from finish();
rollback;
