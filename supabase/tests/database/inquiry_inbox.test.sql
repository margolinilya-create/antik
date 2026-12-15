begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('13000000-0000-4000-8000-000000000037', 'inbox-manager@reliqua.test'),
  ('14000000-0000-4000-8000-000000000037', 'inbox-viewer@reliqua.test');
insert into profiles (id, role) values
  ('13000000-0000-4000-8000-000000000037', 'manager'),
  ('14000000-0000-4000-8000-000000000037', 'viewer')
  on conflict (id) do update set role = excluded.role;

insert into items(id, slug, title_ru, status, price_on_request) values
  ('71000000-0000-4000-8000-000000000037', 'pgtap-inbox-old', 'pg-inbox pottery', 'in_stock', true);
update items set slug = 'pgtap-inbox-new' where id = '71000000-0000-4000-8000-000000000037';
insert into inquiries(id, item_id, type, customer_name, phone, email, items_snapshot, created_at) values
  ('72000000-0000-4000-8000-000000000037', null, 'reserve', 'pg-inbox-a', '+7 (999) 991-99-81', null,
   '[{"slug":"pgtap-inbox-old","title":"pg-inbox porcelain"}]', '2026-03-01 20:59:59+00'),
  ('72000000-0000-4000-8000-000000000038', '71000000-0000-4000-8000-000000000037', 'question',
   'pg-inbox-b', null, 'pg-inbox_b@example.com', null, '2026-03-01 21:00:00+00'),
  ('72000000-0000-4000-8000-000000000039', null, 'reserve', 'pg-inbox-c', null, 'pg-inbox-c@example.com',
   '[{"item_id":"71000000-0000-4000-8000-000000000037","slug":"gone","title":"test"}]', '2026-03-01 21:00:00+00');

set local role anon;
select throws_ok($$ select * from admin_inbox_search(null,null) $$,'42501',null,'аноним не ищет по контактам');
select throws_ok($$ select * from admin_inbox_counts(null,null,null,null,null) $$,'42501',null,'аноним не видит счётчики');
select throws_ok($$ select * from admin_inbox_items('{}') $$,'42501',null,'аноним не видит связи');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"14000000-0000-4000-8000-000000000037","role":"authenticated"}';
select is((select count(*) from admin_inbox_search(null,null)), 0::bigint,'viewer не видит заявок');

set local request.jwt.claims to '{"sub":"13000000-0000-4000-8000-000000000037","role":"authenticated"}';
select is((select count(*) from admin_inbox_search('PG-INBOX-', '71000000-0000-4000-8000-000000000037')),
          3::bigint,'прямая связь и обе корзины, включая переименованный предмет');
select is((select count(*) from admin_inbox_search('pg-inbox_',null)), 1::bigint,'нижнее подчёркивание ищем буквально');
select is((select customer_name from admin_inbox_search('79999919981',null) where customer_name like 'pg-inbox-%'),
          'pg-inbox-a','телефон без форматирования');
select is((select customer_name from admin_inbox_search('pg-inbox porcelain',null)),
          'pg-inbox-a','название на момент обращения');
select is((select count(*) from admin_inbox_search('pg-inbox pottery',null)), 3::bigint,'нынешнее название');
select is((select n from admin_inbox_counts('pg-inbox-',null,'reserve','2026-03-02 00:00+03','2026-03-03 00:00+03')),
          1::bigint,'счётчик по типу и московским суткам');
select change_inquiry_reservation(id, 'reserve', updated_at,
  array['71000000-0000-4000-8000-000000000037']::uuid[]) from inquiries
  where id = '72000000-0000-4000-8000-000000000037';
select is((select held_by from admin_inbox_items(array['72000000-0000-4000-8000-000000000038'::uuid])),
          '72000000-0000-4000-8000-000000000037'::uuid,'связь с другой заявкой, удерживающей резерв');
select * from finish();
rollback;
