begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000b6', 'pgtap-owner6@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b6', 'owner')
  on conflict (id) do update set role = 'owner';
insert into items (id, slug, title_ru, status) values
  ('61000000-0000-4000-8000-000000000001', 'pgtap-media', 'Фото', 'draft'),
  ('61000000-0000-4000-8000-000000000002', 'pgtap-media-other', 'Чужой', 'draft');
insert into item_images (id, item_id, storage_path, sort_order, is_primary) values
  ('62000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000001', 'pgtap/m1.webp', 3, true),
  ('62000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000001', 'pgtap/m2.webp', 0, false),
  ('62000000-0000-4000-8000-000000000003', '61000000-0000-4000-8000-000000000001', 'pgtap/m3.webp', 1, false),
  ('62000000-0000-4000-8000-000000000004', '61000000-0000-4000-8000-000000000002', 'pgtap/x.webp', 0, true);

-- blur_data_url
select lives_ok(
  $$update item_images set blur_data_url = 'data:image/webp;base64,UklGRiQAAABXRUJQ'
     where id = '62000000-0000-4000-8000-000000000001'$$,
  'короткий data URL WebP принимается');
select throws_ok(
  $$update item_images set blur_data_url = 'javascript:alert(1)'
     where id = '62000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'не data URL картинки — отказ');
select throws_ok(
  $$update item_images set blur_data_url = 'data:image/webp;base64,' || repeat('A', 5000)
     where id = '62000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'больше 4 КБ — отказ');

-- bucket
select is((select file_size_limit from storage.buckets where id = 'item-images'), 26214400::bigint,
  'лимит файла в bucket — 25 МиБ');
select is((select allowed_mime_types from storage.buckets where id = 'item-images'),
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[],
  'bucket принимает только картинки');

-- reorder_item_images
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select throws_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-000000000001',
    array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000001',
          '62000000-0000-4000-8000-000000000002']::uuid[])$$,
  '42501', null, 'аноним не переставляет фото');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b6","role":"authenticated"}';
select lives_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-000000000001',
    array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000001',
          '62000000-0000-4000-8000-000000000002']::uuid[])$$,
  'владелец задаёт порядок одним вызовом');
select results_eq(
  $$select id::text from item_images where item_id = '61000000-0000-4000-8000-000000000001' order by sort_order$$,
  array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000001',
        '62000000-0000-4000-8000-000000000002'],
  'порядок — как в списке');
select results_eq(
  $$select id::text from item_images where item_id = '61000000-0000-4000-8000-000000000001' and is_primary$$,
  array['62000000-0000-4000-8000-000000000003'],
  'обложка — первое фото, и она одна');
select throws_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-000000000001',
    array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000001']::uuid[])$$,
  '22023', null, 'неполный список — отказ');
select throws_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-000000000001',
    array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000001',
          '62000000-0000-4000-8000-000000000004']::uuid[])$$,
  '22023', null, 'фото другого предмета — отказ');
select throws_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-000000000001',
    array['62000000-0000-4000-8000-000000000003', '62000000-0000-4000-8000-000000000003',
          '62000000-0000-4000-8000-000000000001']::uuid[])$$,
  '22023', null, 'повтор id — отказ');
select throws_ok(
  $$select reorder_item_images('61000000-0000-4000-8000-0000000000ff', array[]::uuid[])$$,
  'P0002', null, 'предмета нет — P0002');
select throws_ok(
  $$select set_primary_image('61000000-0000-4000-8000-0000000000ff', '62000000-0000-4000-8000-000000000001')$$,
  'P0002', null, 'обложка несуществующего предмета — P0002');

-- set_primary_image переносит обложку в начало
select lives_ok(
  $$select set_primary_image('61000000-0000-4000-8000-000000000001', '62000000-0000-4000-8000-000000000002')$$,
  'обложка сменилась');
select results_eq(
  $$select id::text from item_images where item_id = '61000000-0000-4000-8000-000000000001' order by sort_order$$,
  array['62000000-0000-4000-8000-000000000002', '62000000-0000-4000-8000-000000000003',
        '62000000-0000-4000-8000-000000000001'],
  'новая обложка первой, остальные — в прежнем порядке');

select * from finish();
rollback;
