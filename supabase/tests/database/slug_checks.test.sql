-- Адреса (slug) в БД (0029, D-04): одно правило для предметов, справочников и статей —
-- латиница, цифры, одиночные дефисы, не длиннее 100 символов (как SLUG_PATTERN / SLUG_MAX
-- в lib/validation/slug.ts). Раньше slug «qa-d-bad/../../admin» сохранялся, ссылка вела в /admin,
-- а предмет нельзя было ни архивировать, ни переименовать.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

select throws_ok($$insert into items (slug, title_ru) values ('qa-d-bad/../../admin', 'Тест')$$,
  '23514', 'new row for relation "items" violates check constraint "items_slug_check"',
  'предмет: slug с «/» и «..» — CHECK items_slug_check (его имя админка переводит в текст про адрес)');
select throws_ok($$insert into items (slug, title_ru) values ('ваза мейсен', 'Тест')$$,
  '23514', null, 'предмет: кириллица и пробел');
select throws_ok($$insert into items (slug, title_ru) values ('Vaza', 'Тест')$$,
  '23514', null, 'предмет: заглавные');
select throws_ok($$insert into items (slug, title_ru) values ('vaza--meissen', 'Тест')$$,
  '23514', null, 'предмет: двойной дефис');
select throws_ok($$insert into items (slug, title_ru) values ('-vaza', 'Тест')$$,
  '23514', null, 'предмет: дефис в начале');
select throws_ok(format($$insert into items (slug, title_ru) values ('%s', 'Тест')$$, repeat('a', 101)),
  '23514', null, 'предмет: длиннее 100 символов');
select lives_ok(format($$insert into items (slug, title_ru) values ('%s', 'Тест')$$, repeat('a', 100)),
  'предмет: ровно 100 символов');
select lives_ok($$insert into items (slug, title_ru) values ('pgtap-vaza-1890', 'Тест')$$,
  'предмет: нормальный slug');
select throws_ok($$update items set slug = 'pgtap vaza' where slug = 'pgtap-vaza-1890'$$,
  '23514', null, 'предмет: смена slug на неверный');

-- save_item (админка) получает тот же отказ — и то же имя ограничения.
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000e1', 'pgtap-slug-owner@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000e1', 'owner')
  on conflict (id) do update set role = 'owner';
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}';
select throws_ok(
  $$select save_item(null, '{"slug":"qa-d-bad/../../admin","title_ru":"Тест","status":"draft"}'::jsonb, '{}'::uuid[], '{}'::uuid[])$$,
  '23514', 'new row for relation "items" violates check constraint "items_slug_check"',
  'save_item: неверный slug отклоняется БД');
reset role;

select throws_ok($$insert into categories (slug, name_ru) values ('a/b', 'Тест')$$,
  '23514', 'new row for relation "categories" violates check constraint "categories_slug_check"', 'раздел');
select throws_ok($$insert into eras (slug, name_ru) values ('a b', 'Тест')$$,
  '23514', 'new row for relation "eras" violates check constraint "eras_slug_check"', 'эпоха');
select throws_ok($$insert into makers (slug, name_ru) values ('Meissen', 'Тест')$$,
  '23514', 'new row for relation "makers" violates check constraint "makers_slug_check"', 'мастер');
select throws_ok($$insert into materials (slug, name_ru) values ('farfor_', 'Тест')$$,
  '23514', 'new row for relation "materials" violates check constraint "materials_slug_check"', 'материал');
select throws_ok($$insert into techniques (slug, name_ru) values ('', 'Тест')$$,
  '23514', 'new row for relation "techniques" violates check constraint "techniques_slug_check"', 'техника');
select throws_ok($$insert into journal_posts (slug, title_ru) values ('../admin', 'Тест')$$,
  '23514', 'new row for relation "journal_posts" violates check constraint "journal_posts_slug_check"', 'статья');
select throws_ok(format($$insert into categories (slug, name_ru) values ('%s', 'Тест')$$, repeat('b', 101)),
  '23514', null, 'раздел: длиннее 100 символов');

select lives_ok($$insert into categories (slug, name_ru) values ('pgtap-razdel', 'Тест')$$, 'раздел: нормальный slug');
select lives_ok($$insert into eras (slug, name_ru) values ('pgtap-xix-vek', 'Тест')$$, 'эпоха: нормальный slug');
select lives_ok($$insert into makers (slug, name_ru) values ('pgtap-meissen', 'Тест')$$, 'мастер: нормальный slug');
select lives_ok($$insert into materials (slug, name_ru) values ('pgtap-bronza', 'Тест')$$, 'материал: нормальный slug');
select lives_ok($$insert into techniques (slug, name_ru) values ('pgtap-litye', 'Тест')$$, 'техника: нормальный slug');
select lives_ok($$insert into journal_posts (slug, title_ru) values ('pgtap-kak-otlichit-1', 'Тест')$$,
  'статья: нормальный slug');
select throws_ok($$update categories set slug = 'pgtap/razdel' where slug = 'pgtap-razdel'$$,
  '23514', null, 'раздел: смена slug на неверный');

select * from finish();
rollback;
