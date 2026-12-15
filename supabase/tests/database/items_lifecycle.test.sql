begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into categories (id, slug, name_ru)
values ('10000000-0000-4000-8000-000000000001', 'pgtap-cat', 'PGTAP категория');
insert into items (slug, title_ru, category_id, status) values
  ('pgtap-draft', 'Черновик', '10000000-0000-4000-8000-000000000001', 'draft'),
  ('pgtap-live',  'В продаже', '10000000-0000-4000-8000-000000000001', 'in_stock');

select is((select published_at from items where slug = 'pgtap-draft'), null, 'черновик без published_at');
select isnt((select published_at from items where slug = 'pgtap-live'), null, 'in_stock ставит published_at');

update items set published_at = '2020-01-01' where slug = 'pgtap-live';
update items set status = 'sold' where slug = 'pgtap-live';
select isnt((select sold_at from items where slug = 'pgtap-live'), null, 'sold ставит sold_at');
select is((select published_at from items where slug = 'pgtap-live'), '2020-01-01'::timestamptz,
  'первая дата публикации не перезаписывается');

select throws_ok($$update items set status = 'archived' where slug = 'pgtap-live'$$, 'IT002', null,
  'нельзя скрыть продажу через архив');
insert into items (slug, title_ru, status) values ('pgtap-archive','Для архива','in_stock');
update items set status = 'archived' where slug = 'pgtap-archive';
select isnt((select archived_at from items where slug = 'pgtap-archive'), null, 'archived ставит archived_at');
update items set status = 'in_stock' where slug = 'pgtap-archive';
select is((select archived_at from items where slug = 'pgtap-archive'), null, 'выход из архива снимает archived_at');

select throws_ok($$delete from items where slug = 'pgtap-live'$$, 'P0001', null,
  'опубликованный предмет удалить нельзя');
select lives_ok($$delete from items where slug = 'pgtap-draft'$$, 'черновик без публикации удаляется');

select * from finish();
rollback;
