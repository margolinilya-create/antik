begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into items (slug, title_ru, status, price, price_on_request)
values ('pgtap-price', 'С ценой', 'draft', 1000, false);

select throws_ok($$update items set price_on_request = true where slug = 'pgtap-price'$$,
  '23514', null, 'у предмета «по запросу» не может быть цены');
select lives_ok($$update items set price_on_request = true, price = null where slug = 'pgtap-price'$$,
  '«по запросу» без цены — можно');
select is((select count(*)::int from items where price_on_request and price is not null), 0,
  'в базе нет предметов «по запросу» с ценой');

select * from finish();
rollback;
