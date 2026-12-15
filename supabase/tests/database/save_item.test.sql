begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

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
    array['30000000-0000-4000-8000-000000000002']::uuid[], '{}'::uuid[], %L)$$,
  (select id from items where slug = 'pgtap-save'), (select updated_at from items where slug = 'pgtap-save')), 'save_item обновляет');
select results_eq(
  $$select m.slug from item_materials im
      join materials m on m.id = im.material_id
      join items i on i.id = im.item_id where i.slug = 'pgtap-save'$$,
  array['pgtap-bronza'], 'обновление заменяет материалы');

select throws_ok(format(
  $$select save_item(%L, '{"title_ru":"Сломано","slug":"pgtap-save","status":"draft"}'::jsonb,
    array['30000000-0000-4000-8000-0000000000ff']::uuid[], '{}'::uuid[], %L)$$,
  (select id from items where slug = 'pgtap-save'), (select updated_at from items where slug = 'pgtap-save')), '23503', null, 'неизвестный материал валит вызов');
select is((select title_ru from items where slug = 'pgtap-save'), 'Тест 2',
  'неудачный вызов не изменил предмет (атомарность)');

-- set_primary_image: два предмета, у первого два фото.
select save_item(null, '{"title_ru":"Обложки","slug":"pgtap-cover","status":"draft"}'::jsonb, '{}'::uuid[], '{}'::uuid[]);
select save_item(null, '{"title_ru":"Чужой","slug":"pgtap-other","status":"draft"}'::jsonb, '{}'::uuid[], '{}'::uuid[]);
insert into item_images (id, item_id, storage_path, is_primary) values
  ('40000000-0000-4000-8000-000000000001', (select id from items where slug = 'pgtap-cover'), 'pgtap/a.jpg', true),
  ('40000000-0000-4000-8000-000000000002', (select id from items where slug = 'pgtap-cover'), 'pgtap/b.jpg', false),
  ('40000000-0000-4000-8000-000000000003', (select id from items where slug = 'pgtap-other'), 'pgtap/c.jpg', true);

select lives_ok(format($$select set_primary_image(%L, '40000000-0000-4000-8000-000000000002')$$,
  (select id from items where slug = 'pgtap-cover')), 'set_primary_image меняет обложку');
select results_eq(
  $$select id::text from item_images where item_id = (select id from items where slug = 'pgtap-cover') and is_primary$$,
  array['40000000-0000-4000-8000-000000000002'], 'ровно одна обложка — выбранное фото');
select throws_ok(format($$select set_primary_image(%L, '40000000-0000-4000-8000-000000000003')$$,
  (select id from items where slug = 'pgtap-cover')), 'P0002', null, 'фото другого предмета отклоняется');
select results_eq(
  $$select id::text from item_images where item_id = (select id from items where slug = 'pgtap-cover') and is_primary$$,
  array['40000000-0000-4000-8000-000000000002'], 'после отказа обложка не сброшена');

-- Частичное обновление: отсутствующий ключ сохраняет значение, явный null очищает.
select save_item(null, '{"title_ru":"Частичный","slug":"pgtap-part","status":"in_stock","is_featured":true,"subtitle_ru":"Подзаголовок"}'::jsonb, '{}'::uuid[], '{}'::uuid[]);
select lives_ok(format($$select save_item(%L, '{"seo_title":"SEO"}'::jsonb, '{}'::uuid[], '{}'::uuid[], %L)$$,
  (select id from items where slug = 'pgtap-part'), (select updated_at from items where slug = 'pgtap-part')), 'частичный payload принимается');
select is((select status::text from items where slug = 'pgtap-part'), 'in_stock', 'частичный payload не сбрасывает статус');
select is((select is_featured from items where slug = 'pgtap-part'), true, 'частичный payload не сбрасывает is_featured');
select is((select title_ru from items where slug = 'pgtap-part'), 'Частичный', 'частичный payload не меняет название');
select lives_ok(format($$select save_item(%L, '{"subtitle_ru":null}'::jsonb, '{}'::uuid[], '{}'::uuid[], %L)$$,
  (select id from items where slug = 'pgtap-part'), (select updated_at from items where slug = 'pgtap-part')), 'явный null принимается');
select is((select subtitle_ru from items where slug = 'pgtap-part'), null, 'явный null очищает поле');

reset role;
insert into auth.users (id, email)
values ('00000000-0000-4000-8000-0000000000b2', 'pgtap-viewer@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b2', 'viewer')
  on conflict (id) do update set role = 'viewer';
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}';
select throws_ok(format($$select set_primary_image(%L, '40000000-0000-4000-8000-000000000002')$$,
  (select id from items where slug = 'pgtap-cover')), '42501', null, 'не-админ не вызывает set_primary_image');
reset role;
set local role anon;
select throws_ok(
  $$select set_primary_image('00000000-0000-4000-8000-000000000000', '40000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'anon не вызывает set_primary_image');
select throws_ok(
  $$select save_item(null, '{"title_ru":"x","slug":"pgtap-anon"}'::jsonb, '{}'::uuid[], '{}'::uuid[])$$,
  '42501', null, 'anon не вызывает save_item');

select * from finish();
rollback;
