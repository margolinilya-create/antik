begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users(id, email) values
 ('13000000-0000-4000-8000-000000000040','crm-manager@reliqua.test'),
 ('14000000-0000-4000-8000-000000000040','crm-viewer@reliqua.test'),
 ('15000000-0000-4000-8000-000000000040','crm-owner@reliqua.test');
insert into profiles(id,role) values
 ('13000000-0000-4000-8000-000000000040','manager'),
 ('14000000-0000-4000-8000-000000000040','viewer'),
 ('15000000-0000-4000-8000-000000000040','owner')
 on conflict (id) do update set role=excluded.role;
insert into items(id,slug,title_ru,status,price_on_request) values
 ('71000000-0000-4000-8000-000000000040','crm-cup','Чашка CRM','in_stock',true),
 ('71000000-0000-4000-8000-000000000041','crm-vase','Ваза CRM','sold',true);

select ok((select relrowsecurity from pg_class where oid='item_interests'::regclass),'RLS включена');
set local request.headers to '{"x-reliqua-intake":"1111111111111111111111111111111111111111111111111111111111111111"}';
set local role anon;
select ok(not has_table_privilege('item_interests','select'),'анониму недоступны контакты');
select ok(not has_function_privilege('admin_interest_search(text)','execute'),'поиск закрыт для анонима');
select lives_ok($$insert into inquiries(id,type,customer_name,phone,item_id)
  values ('72000000-0000-4000-8000-000000000040','question','CRM test','+70000000000',
          '71000000-0000-4000-8000-000000000040')$$,'обычная форма получает номер без доступа к счётчику');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"13000000-0000-4000-8000-000000000040","role":"authenticated"}';
select is((select count(*) from admin_inbox_search('№ ' || (select inquiry_no from inquiries
  where id='72000000-0000-4000-8000-000000000040'),null) where customer_name='CRM test'),1::bigint,'поиск по номеру');
select ok(not has_column_privilege('inquiries','inquiry_no','update'),'номер нельзя менять');

select lives_ok($$insert into item_interests(item_id, customer_name, contact, follow_up_on)
  values ('71000000-0000-4000-8000-000000000040','CRM Person','+7 (900) 000-00-01',current_date)$$,'менеджер добавляет');
select throws_ok($$insert into item_interests(item_id,customer_name,contact)
  values ('71000000-0000-4000-8000-000000000040','CRM Person','89000000001')$$,'23505',null,'дубль не создаётся');
select lives_ok($$insert into item_interests(item_id,customer_name,contact)
  values ('71000000-0000-4000-8000-000000000041','CRM Person','89000000001')$$,'можно добавить интерес к другому предмету');
select is((select count(*) from admin_interest_search('9000000001')),2::bigint,'поиск по контакту');
select is((select status::text from items where slug='crm-cup'),'in_stock','интерес не резервирует');
select throws_ok($$update item_interests set state='closed' where contact='+7 (900) 000-00-01'$$,'23514',null,'закрытый интерес без срока');
select lives_ok($$update item_interests set state='closed',follow_up_on=null where contact='+7 (900) 000-00-01'$$,'закрываем запись');
delete from item_interests where customer_name='CRM Person';
select is((select count(*) from item_interests where customer_name='CRM Person'),2::bigint,'менеджер не удаляет');
set local request.jwt.claims to '{"sub":"14000000-0000-4000-8000-000000000040","role":"authenticated"}';
select is((select count(*) from item_interests),0::bigint,'viewer не видит контакты');
select is((select count(*) from admin_interest_search('CRM')),0::bigint,'viewer не ищет клиентов');
select throws_ok($$insert into item_interests(item_id,customer_name,contact)
  values ('71000000-0000-4000-8000-000000000040','Viewer','viewer@reliqua.test')$$,'42501',null,'viewer не создаёт');
set local request.jwt.claims to '{"sub":"15000000-0000-4000-8000-000000000040","role":"authenticated"}';
delete from item_interests where customer_name='CRM Person';
select is((select count(*) from item_interests where customer_name='CRM Person'),0::bigint,'владелец удаляет');
reset role;
select * from finish();
rollback;
