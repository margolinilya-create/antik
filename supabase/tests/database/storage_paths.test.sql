-- Пути в bucket item-images (0029, D-10): админ загружает и переименовывает только
-- items/<uuid>/<файл> и journal/<uuid>/<файл> — так пишут ImageUploader и JournalCoverUploader
-- (lib/images/upload.ts). Удаление не ограничено путём: неправильно названный файл можно убрать.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000e2', 'pgtap-paths-owner@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000e2', 'owner')
  on conflict (id) do update set role = 'owner';
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000e3', 'pgtap-paths-manager@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000e3', 'manager')
  on conflict (id) do update set role = 'manager';
-- Файл с неправильным путём, записанный до 0029 (мимо RLS).
insert into storage.objects (bucket_id, name) values ('item-images', 'pgtap-root-legacy.jpg');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000e3","role":"authenticated"}';
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'items/74000000-0000-4000-8000-000000000001/3f0c3d1e-1c9a-4b55-9f1e-2d7c1a0b9e11.webp')$$,
  'фото предмета: items/<uuid>/<файл>');
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'journal/74000000-0000-4000-8000-000000000002/0b8f6c2a-77e4-4b0e-a1d2-5c3e9f8a7b61.jpg')$$,
  'обложка статьи: journal/<uuid>/<файл>');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('item-images', 'qa-d-manager-root.jpg')$$,
  '42501', null, 'файл в корне bucket');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('item-images', 'other/74000000-0000-4000-8000-000000000001/x.jpg')$$,
  '42501', null, 'чужая папка');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('item-images', 'items/not-a-uuid/x.jpg')$$,
  '42501', null, 'папка предмета — не uuid');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('item-images', 'items/74000000-0000-4000-8000-000000000001/a/x.jpg')$$,
  '42501', null, 'вложенная папка');
select throws_ok(
  $$update storage.objects set name = 'evil.jpg'
    where name = 'items/74000000-0000-4000-8000-000000000001/3f0c3d1e-1c9a-4b55-9f1e-2d7c1a0b9e11.webp'$$,
  '42501', null, 'переименование в неправильный путь');
-- Storage API удаляет с этим флагом (storage.protect_delete запрещает прямой DELETE без него).
set local storage.allow_delete_query = 'true';
select lives_ok($$delete from storage.objects where name = 'pgtap-root-legacy.jpg'$$,
  'неправильно названный файл админ удаляет');
reset role;
select is((select count(*)::int from storage.objects where name = 'pgtap-root-legacy.jpg'), 0, 'файла больше нет');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000e2","role":"authenticated"}';
select throws_ok($$insert into storage.objects (bucket_id, name) values ('item-images', 'x.jpg')$$,
  '42501', null, 'владелец тоже пишет только в items/ и journal/');
reset role;

set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('item-images', 'items/74000000-0000-4000-8000-000000000001/anon.webp')$$,
  '42501', null, 'аноним не загружает даже по правильному пути');
reset role;

select * from finish();
rollback;
