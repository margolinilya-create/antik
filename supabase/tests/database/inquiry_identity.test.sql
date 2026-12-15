-- Старую ссылку может занять другой предмет. Исторический sold_at переживал возврат.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email) values ('38000000-0000-4000-8000-000000000001', 'review36@reliqua.test');
insert into profiles (id, role) values ('38000000-0000-4000-8000-000000000001', 'manager')
 on conflict (id) do update set role = 'manager';

insert into items(id, slug, title_ru, status, price_on_request) values
 ('38000000-0000-4000-8000-000000000011','qa-first-owner','А','in_stock',true),
 ('38000000-0000-4000-8000-000000000012','qa-next-owner','Б','in_stock',true),
 ('38000000-0000-4000-8000-000000000013','qa-old-sale','Старая продажа','sold',true);
insert into inquiries(id, type, customer_name, phone, items_snapshot, status) values
 ('38000000-0000-4000-8000-000000000021','reserve','А','+70000000000','[{"slug":"qa-first-owner"}]','new'),
 ('38000000-0000-4000-8000-000000000022','reserve','Б','+70000000000','[{"slug":"qa-first-owner"}]','new'),
 ('38000000-0000-4000-8000-000000000023','reserve','В','+70000000000',
  '[{"item_id":"38000000-0000-4000-8000-000000000013","slug":"qa-old-sale"}]','won');

-- Предмет продали по заявке ещё до появления учёта текущей продажи. Старая история
-- выглядит так же после ручного возврата и новой продажи за пределами заявки.
delete from internal.current_item_sales where item_id='38000000-0000-4000-8000-000000000013';
insert into item_reservations(item_id, inquiry_id, closed_at, close_reason)
 values ('38000000-0000-4000-8000-000000000013','38000000-0000-4000-8000-000000000023',now(),'sold');

-- А переименован, Б занял его прежний адрес. Историческая заявка 22 имитирует
-- перенос из старой БД уже ПОСЛЕ переезда, без надёжной привязки номера позиции.
update items set slug='qa-renamed' where slug='qa-first-owner';
update items set slug='qa-first-owner' where slug='qa-next-owner';
delete from internal.legacy_inquiry_items where inquiry_id='38000000-0000-4000-8000-000000000022';
select internal.bind_legacy_inquiry_items(id,items_snapshot,'2000-01-01')
  from inquiries where id='38000000-0000-4000-8000-000000000022';

set local role authenticated;
set local request.jwt.claims to '{"sub":"38000000-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$select * from internal.legacy_inquiry_items$$,'42501',null,'нельзя переписать привязку старой позиции');
select throws_ok($$select * from internal.current_item_sales$$,'42501',null,'связь текущей продажи закрыта');
select is((select item_id from inquiry_linked_items(array['38000000-0000-4000-8000-000000000021']::uuid[])),
 '38000000-0000-4000-8000-000000000011'::uuid, 'адрес занял Б, предмет старой заявки по-прежнему А');
select ok((select 'qa-first-owner'=any(prior_slugs) from admin_inbox_items(array['38000000-0000-4000-8000-000000000021']::uuid[])),
 'карточка знает прежний адрес даже после удаления редиректа');
select throws_ok($$select change_inquiry_reservation(id,'reserve',updated_at,
 array['38000000-0000-4000-8000-000000000012']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000022'$$,
 'RQ007',null,'неоднозначный адрес при переносе не даёт забронировать нового владельца');
select throws_ok($$select change_inquiry_reservation(id,'reserve',updated_at,
 array['38000000-0000-4000-8000-000000000012']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'RQ008',null,'версия совпала, но UUID с экрана не совпал');
select throws_ok($$select change_inquiry_reservation(id,'reserve',updated_at,null)
 from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'RQ008',null,'нет показанного состава — нет резерва');
select lives_ok($$select change_inquiry_reservation(id,'reserve',updated_at,
 array['38000000-0000-4000-8000-000000000011']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'резерв по надёжной привязке старой позиции к А');
select is((select status::text from items where slug='qa-first-owner'),'in_stock','Б по прежнему адресу остался свободным');
select throws_ok($$select change_inquiry_reservation(id,'released',updated_at,
 array['38000000-0000-4000-8000-000000000012']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'RQ008',null,'нельзя снять резерв, подтверждая другой состав');
select throws_ok($$select change_inquiry_reservation(id,'sold',updated_at,
 array['38000000-0000-4000-8000-000000000012']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'RQ008',null,'нельзя продать, подтверждая другой состав');
select lives_ok($$select change_inquiry_reservation(id,'sold',updated_at,
 array['38000000-0000-4000-8000-000000000011']::uuid[]) from inquiries where id='38000000-0000-4000-8000-000000000021'$$,
 'новая продажа связана с А');
select ok((select sold_here and not sale_needs_review from admin_inbox_items(array['38000000-0000-4000-8000-000000000021']::uuid[])),
 'новая продажа подтверждена связанным резервом');
select ok((select not sold_here and sale_needs_review from admin_inbox_items(array['38000000-0000-4000-8000-000000000023']::uuid[])),
 'историческая продажа требует сверки');
select throws_ok($$select cancel_inquiry_sale(id,array['38000000-0000-4000-8000-000000000013']::uuid[],updated_at)
 from inquiries where id='38000000-0000-4000-8000-000000000023'$$,
 'RQ010',null,'по исторической заявке нельзя снять более позднюю ручную продажу');
select throws_ok($$select set_item_status(id,'in_stock',updated_at,true) from items where slug='qa-old-sale'$$,
 'RQ010',null,'явный возврат из карточки тоже требует сверки');
select is((select status::text from items where slug='qa-old-sale'),'sold','старая продажа осталась закрыта');
select is((select close_reason from item_reservations where inquiry_id='38000000-0000-4000-8000-000000000023'),
 'sold','попытка отмены не переписывает старую историю');
select * from finish();
rollback;
