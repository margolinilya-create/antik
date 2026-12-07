begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

insert into categories (id, slug, name_ru)
values ('10000000-0000-4000-8000-000000000011', 'pgtap-kat', 'Категория');
insert into items (slug, title_ru, category_id, status) values
  ('pgtap-a', 'Опубликованный', '10000000-0000-4000-8000-000000000011', 'in_stock'),
  ('pgtap-draft-a', 'Черновик', '10000000-0000-4000-8000-000000000011', 'draft'),
  ('pgtap-x', 'Второй', '10000000-0000-4000-8000-000000000011', 'in_stock');

update items set slug = 'pgtap-b' where slug = 'pgtap-a';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/item/pgtap-b',
  'переименование оставляет редирект');

update items set slug = 'pgtap-c' where slug = 'pgtap-b';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/item/pgtap-c',
  'цепочка A→B→C схлопывается в A→C');

update items set slug = 'pgtap-a' where slug = 'pgtap-c';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-a'), 0,
  'живой адрес никуда не редиректит');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-c'), '/item/pgtap-a',
  'C ведёт обратно на A');

update items set slug = 'pgtap-draft-b' where slug = 'pgtap-draft-a';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-draft-a'), 0,
  'у неопубликованного черновика редиректа нет');

update items set status = 'archived' where slug = 'pgtap-a';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-a'), '/category/pgtap-kat',
  'архивный предмет ведёт в свой раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-c'), '/category/pgtap-kat',
  'старые адреса тоже ведут в раздел');

update items set status = 'in_stock' where slug = 'pgtap-a';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-a'), 0,
  'снятие с архива убирает редирект');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-c'), '/item/pgtap-a',
  'после снятия с архива старые алиасы снова ведут на предмет (c)');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-b'), '/item/pgtap-a',
  'после снятия с архива старые алиасы снова ведут на предмет (b)');

update items set slug = 'pgtap-y', status = 'archived' where slug = 'pgtap-x';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-x'), '/category/pgtap-kat',
  'смена slug и архив одним сохранением: старый адрес → раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-y'), '/category/pgtap-kat',
  'смена slug и архив одним сохранением: новый адрес → раздел');

update items set slug = 'pgtap-z' where slug = 'pgtap-y';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-y'), '/category/pgtap-kat',
  'переименование архивного предмета: прежний адрес → раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-z'), '/category/pgtap-kat',
  'переименование архивного предмета: новый адрес → раздел');

update categories set slug = 'pgtap-kat-2' where slug = 'pgtap-kat';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-x'), '/category/pgtap-kat-2',
  'переименование раздела подтягивает редиректы предметов');

-- Занятие адреса: алиас с этим адресом исчезает.
insert into items (slug, title_ru, status) values ('pgtap-r1', 'Первый', 'in_stock');
update items set slug = 'pgtap-r2' where slug = 'pgtap-r1';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-r1'), 1, 'алиас r1 создан');
insert into items (slug, title_ru, status) values ('pgtap-r1', 'Новый на старом адресе', 'draft');
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-r1'), 0,
  'новый предмет с адресом алиаса снимает алиас');

insert into items (slug, title_ru, status) values ('pgtap-s1', 'Опубликованный', 'in_stock'), ('pgtap-d2', 'Черновик 2', 'draft');
update items set slug = 'pgtap-s2' where slug = 'pgtap-s1';
update items set slug = 'pgtap-s1' where slug = 'pgtap-d2';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-s1'), 0,
  'черновик, переименованный на адрес алиаса, снимает алиас');
update items set status = 'in_stock' where slug = 'pgtap-s1';
select is((select count(*)::int from slug_redirects where old_path = '/item/pgtap-s1'), 0,
  'опубликованный черновик не редиректит сам на себя');

insert into categories (slug, name_ru) values ('pgtap-c1', 'Раздел C');
update categories set slug = 'pgtap-c1b' where slug = 'pgtap-c1';
insert into categories (slug, name_ru) values ('pgtap-c1', 'Раздел C снова');
select is((select count(*)::int from slug_redirects where old_path = '/category/pgtap-c1'), 0,
  'повторно занятый slug раздела снимает алиас');

-- Архивный предмет переехал в другой раздел: редиректы ведут в новый.
insert into categories (id, slug, name_ru) values ('10000000-0000-4000-8000-000000000012', 'pgtap-kat3', 'Третий');
update items set category_id = '10000000-0000-4000-8000-000000000012' where slug = 'pgtap-z';
select is((select new_path from slug_redirects where old_path = '/item/pgtap-z'), '/category/pgtap-kat3',
  'перенос архивного предмета: адрес ведёт в новый раздел');
select is((select new_path from slug_redirects where old_path = '/item/pgtap-x'), '/category/pgtap-kat3',
  'перенос архивного предмета: старый алиас тоже');

-- Удаление переименованного раздела уводит алиас в каталог.
insert into categories (slug, name_ru) values ('pgtap-del', 'Удаляемый');
update categories set slug = 'pgtap-del2' where slug = 'pgtap-del';
delete from categories where slug = 'pgtap-del2';
select is((select new_path from slug_redirects where old_path = '/category/pgtap-del'), '/catalog',
  'удаление раздела: алиас уходит в каталог');

select throws_ok($$insert into slug_redirects values ('/item/evil', '//evil.com')$$, '23514', null,
  'new_path не может быть протокол-относительным адресом');

set local role anon;
select throws_ok($$insert into slug_redirects values ('/item/z', '/item/w')$$, '42501', null,
  'anon не пишет редиректы');

select * from finish();
rollback;
