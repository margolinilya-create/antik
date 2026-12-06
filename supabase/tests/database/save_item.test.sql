begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email)
values ('00000000-0000-4000-8000-0000000000b1', 'pgtap-owner@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b1', 'owner')
  on conflict (id) do update set role = 'owner';
insert into materials (id, slug, name_ru) values
  ('30000000-0000-4000-8000-000000000001', 'pgtap-serebro', 'Серебро'),
  ('30000000-0000-4000-8000-000000000002', 'pgtap-bronza', 'Бронза');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}';

select isnt(
  save_item(null, '{"title_ru":"Тест","slug":"pgtap-save","status":"draft"}'::jsonb,
            array['30000000-0000-4000-8000-000000000001']::uuid[], '{}'::uuid[]),
  null, 'save_item создаёт предмет и возвращает id');
select is(
  (select count(*)::int from item_materials im join items i on i.id = im.item_id where i.slug = 'pgtap-save'),
  1, 'материалы привязаны при создании');

select lives_ok(format(
  $$select save_item(%L, '{"title_ru":"Тест 2","slug":"pgtap-save","status":"draft"}'::jsonb,
    array['30000000-0000-4000-8000-000000000002']::uuid[], '{}'::uuid[])$$,
  (select id from items where slug = 'pgtap-save')), 'save_item обновляет');
select results_eq(
  $$select m.slug from item_materials im
      join materials m on m.id = im.material_id
      join items i on i.id = im.item_id where i.slug = 'pgtap-save'$$,
  array['pgtap-bronza'], 'обновление заменяет материалы');

select throws_ok(format(
  $$select save_item(%L, '{"title_ru":"Сломано","slug":"pgtap-save","status":"draft"}'::jsonb,
    array['30000000-0000-4000-8000-0000000000ff']::uuid[], '{}'::uuid[])$$,
  (select id from items where slug = 'pgtap-save')), '23503', null, 'неизвестный материал валит вызов');
select is((select title_ru from items where slug = 'pgtap-save'), 'Тест 2',
  'неудачный вызов не изменил предмет (атомарность)');

reset role;
set local role anon;
select throws_ok(
  $$select save_item(null, '{"title_ru":"x","slug":"pgtap-anon"}'::jsonb, '{}'::uuid[], '{}'::uuid[])$$,
  '42501', null, 'anon не вызывает save_item');

select * from finish();
rollback;
