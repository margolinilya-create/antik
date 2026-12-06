begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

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

set local role anon;
select throws_ok($$insert into slug_redirects values ('/item/z', '/item/w')$$, '42501', null,
  'anon не пишет редиректы');

select * from finish();
rollback;
