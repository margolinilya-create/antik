-- Версия со старой вкладки, быстрая смена, полный состав и отмена сделки.
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

insert into auth.users (id, email) values
 ('00000000-0000-4000-8000-0000000000d6', 'manager36@reliqua.test'),
 ('00000000-0000-4000-8000-0000000000e6', 'viewer36@reliqua.test');
insert into profiles (id, role) values
 ('00000000-0000-4000-8000-0000000000d6', 'manager'),
 ('00000000-0000-4000-8000-0000000000e6', 'viewer') on conflict (id) do update set role = excluded.role;

insert into items (id, slug, title_ru, status, updated_at) values
 ('36000000-0000-4000-8000-000000000001', 'qa-sale-a', 'Ваза', 'in_stock', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000002', 'qa-sale-b', 'Кресло', 'in_stock', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000003', 'qa-sale-c', 'Лампа', 'reserved', '2020-01-01');
insert into materials (id, slug, name_ru) values ('36000000-0000-4000-8000-000000000011', 'qa-mat', 'Бронза');
insert into techniques (id, slug, name_ru) values ('36000000-0000-4000-8000-000000000012', 'qa-tech', 'Литьё');
insert into item_materials values ('36000000-0000-4000-8000-000000000001', '36000000-0000-4000-8000-000000000011');
insert into item_techniques values ('36000000-0000-4000-8000-000000000001', '36000000-0000-4000-8000-000000000012');
insert into inquiries (id, type, customer_name, phone, items_snapshot, updated_at) values
 ('36000000-0000-4000-8000-000000000021', 'reserve', 'Тест', '+70000000000',
  '[{"item_id":"36000000-0000-4000-8000-000000000001"},{"slug":"qa-sale-b"}]', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000022', 'reserve', 'Тест', '+70000000000',
  '[{"slug":"qa-sale-a"},{"item_id":"36000000-0000-4000-8000-000000000099","slug":"qa-sale-b"}]', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000023', 'reserve', 'Тест', '+70000000000',
  '[{"slug":"qa-sale-b"}]', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000024', 'reserve', 'Тест', '+70000000000',
  '[{"slug":"qa-sale-b"},{"slug":"qa-sale-b"}]', '2020-01-01'),
 ('36000000-0000-4000-8000-000000000025', 'reserve', 'Тест', '+70000000000',
  '[{"slug":"qa-sale-a"},7]', '2020-01-01');

-- Видимый резерв не доказывает, что сохранилась связь с каждой позицией.
insert into items(id,slug,title_ru,status) values
 ('36000000-0000-4000-8000-000000000004','qa-sale-d','Старый резерв','reserved');
insert into inquiries(id,type,customer_name,phone,status,items_snapshot) values
 ('36000000-0000-4000-8000-000000000026','reserve','Тест','+70000000000','new',
  '[{"slug":"qa-sale-b","item_id":"bad-id"}]'),
 ('36000000-0000-4000-8000-000000000027','reserve','Тест','+70000000000','in_progress',
  '[{"slug":"qa-sale-d"}]');
update internal.legacy_inquiry_items set item_id=null
 where inquiry_id='36000000-0000-4000-8000-000000000027';
insert into item_reservations (item_id,inquiry_id) values
 ('36000000-0000-4000-8000-000000000004','36000000-0000-4000-8000-000000000027');

set local role anon;
select throws_ok($$select set_item_status('36000000-0000-4000-8000-000000000001','sold','2020-01-01')$$,
 '42501', null, 'аноним не меняет статус');
select throws_ok($$select cancel_inquiry_sale(null, '{}', null)$$, '42501', null, 'аноним не отменяет продажу');
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000e6","role":"authenticated"}';
select throws_ok($$select set_item_status('36000000-0000-4000-8000-000000000001','sold','2020-01-01')$$,
 '42501', null, 'viewer не меняет статус');
select throws_ok($$select save_item(null, '{"title_ru":"Тест","slug":"qa-viewer"}')$$, '42501', null, 'viewer не пишет карточку');
select throws_ok($$select change_inquiry_reservation(null,'reserve',null,'{}')$$, '42501', null, 'viewer не резервирует');
select throws_ok($$select cancel_inquiry_sale(null, '{}', null)$$, '42501', null, 'viewer не отменяет продажу');
select is((select count(*)::int from inquiry_linked_items(array['36000000-0000-4000-8000-000000000021']::uuid[])),
 0, 'viewer не получает предметы заявки через функцию с правами владельца');

set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000d6","role":"authenticated"}';
select throws_ok($$select * from internal.inquiry_composition('{}')$$,
 '42501', null, 'служебный разбор корзины недоступен напрямую');
select ok((select count(*)=2 and bool_and(composition_verified) from admin_inbox_items(
 array['36000000-0000-4000-8000-000000000021']::uuid[])), 'проверены обе позиции корзины');
select ok((select not composition_verified from admin_inbox_items(
 array['36000000-0000-4000-8000-000000000024']::uuid[])), 'карточка замечает дубль после объединения строк');
select ok((select not composition_verified from admin_inbox_items(
 array['36000000-0000-4000-8000-000000000026']::uuid[])), 'совпадение slug не исправляет повреждённый UUID');
select ok((select reserved_here and not composition_verified from admin_inbox_items(
 array['36000000-0000-4000-8000-000000000027']::uuid[])), 'старый резерв виден, но состав не подтверждён');
select throws_ok($$select internal.save_item(null, '{"title_ru":"Тест","slug":"qa-bypass"}')$$,
 '42501', null, 'прежняя реализация сохранения недоступна напрямую');
select throws_ok($$delete from item_materials where item_id='36000000-0000-4000-8000-000000000001'$$,
 '42501', null, 'неверсионированное изменение материалов закрыто');
select throws_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000024', 'reserve', '2020-01-01',
 array['36000000-0000-4000-8000-000000000002']::uuid[])$$,
 'RQ008', null, 'дубликат предмета в снимке не превращается в одиночный резерв');
select throws_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000025', 'reserve', '2020-01-01',
 array['36000000-0000-4000-8000-000000000001']::uuid[])$$,
 'RQ007', null, 'повреждённая позиция блокирует весь резерв');
select throws_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000022', 'reserve', '2020-01-01',
 array['36000000-0000-4000-8000-000000000001']::uuid[])$$, 'RQ007', null,
 'вторая позиция не найдена по id — нельзя подменить её slug или зарезервировать первую отдельно');
select is((select count(*)::int from items where slug in ('qa-sale-a','qa-sale-b') and status='in_stock'), 2,
 'оба предмета остались свободны');
select lives_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000021','reserve','2020-01-01',
 array['36000000-0000-4000-8000-000000000001','36000000-0000-4000-8000-000000000002']::uuid[])$$,
 'менеджер резервирует сразу оба предмета');
select throws_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000023', 'reserve', '2020-01-01',
 array['36000000-0000-4000-8000-000000000002']::uuid[])$$,
 'RQ002', null, 'у второй заявки нет доступа к тому же предмету');
select throws_ok($$select save_item(id, '{"status":"in_stock"}', '{}','{}','2020-01-01') from items where slug='qa-sale-a'$$,
 'IT001', null, 'старая форма не снимает резерв');
select throws_ok($$select set_item_status(id,'in_stock','2020-01-01') from items where slug='qa-sale-a'$$,
 'IT001', null, 'устаревшая быстрая смена недоступна');
select throws_ok($$select save_item(id, '{"status":"in_stock"}') from items where slug='qa-sale-a'$$,
 'IT001', null, 'старый клиент без версии не меняет карточку');
select throws_ok($$select set_item_status(id,'sold',updated_at) from items where slug='qa-sale-a'$$,
 'RQ005', null, 'быстрая продажа не обходит заявку даже со свежей версией');
select throws_ok($$select save_item(id,'{"status":"archived"}', '{}','{}',updated_at) from items where slug='qa-sale-a'$$,
 'RQ005', null, 'архив через свежую форму не обходит резерв');
select throws_ok($$update item_reservations set closed_at=now(), close_reason='released'$$,
 '42501', null, 'обход через прямую запись в резерв закрыт');
select throws_ok($$update inquiries set items_snapshot='[]' where id='36000000-0000-4000-8000-000000000021'$$,
 '42501', null, 'состав нельзя подменить после резерва');
select throws_ok($$select edit_inquiry(id,updated_at,'lost') from inquiries where id='36000000-0000-4000-8000-000000000021'$$,
 'RQ005', null, 'отказ при активном резерве невозможен');
select throws_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000021','released','2020-01-01',
 array['36000000-0000-4000-8000-000000000001','36000000-0000-4000-8000-000000000002']::uuid[])$$,
 'RQ008', null, 'устаревшая заявка не снимает более новый резерв');
select lives_ok($$select save_item(id, '{"description_ru":"Обновлено"}', p_expected_updated_at=>updated_at)
  from items where slug='qa-sale-a'$$, 'описание можно править, сохранив резерв и классификацию');
select lives_ok($$select save_item(id, '{"slug":"qa-sale-renamed"}', p_expected_updated_at=>updated_at)
  from items where slug='qa-sale-b'$$, 'смена адреса у старой корзины без id');
select lives_ok($$select change_inquiry_reservation(id,'sold',updated_at,
 array['36000000-0000-4000-8000-000000000001','36000000-0000-4000-8000-000000000002']::uuid[]) from inquiries
 where id='36000000-0000-4000-8000-000000000021'$$, 'продажа из заявки');
select ok((select status='won' from inquiries where id='36000000-0000-4000-8000-000000000021')
 and (select count(*)=2 from items where slug in ('qa-sale-a','qa-sale-renamed') and status='sold'),
 'оба предмета проданы, заявка закрыта');
select throws_ok($$select save_item(id, '{"status":"in_stock"}', '{}','{}','2020-01-01',true) from items where slug='qa-sale-a'$$,
 'IT001', null, 'старая форма не отменяет продажу даже с подтверждением');
select ok(exists(select 1 from item_materials where item_id='36000000-0000-4000-8000-000000000001')
 and exists(select 1 from item_techniques where item_id='36000000-0000-4000-8000-000000000001'),
 'материал и техника сохранились');
select throws_ok($$select edit_inquiry(id,updated_at,'new') from inquiries where id='36000000-0000-4000-8000-000000000021'$$,
 'RQ006', null, 'проданная заявка остаётся сделкой');
select throws_ok($$select set_item_status(id,'in_stock',updated_at,true) from items where slug='qa-sale-a'$$,
 'RQ009', null, 'нельзя вернуть одну позицию из проданной корзины');
select throws_ok($$select cancel_inquiry_sale(id, array['36000000-0000-4000-8000-000000000001']::uuid[], updated_at)
 from inquiries where id='36000000-0000-4000-8000-000000000021'$$,
 'RQ008', null, 'возврат без подтверждения полного состава запрещён');
select lives_ok($$select cancel_inquiry_sale(id, array['36000000-0000-4000-8000-000000000002',
 '36000000-0000-4000-8000-000000000001']::uuid[], updated_at)
 from inquiries where id='36000000-0000-4000-8000-000000000021'$$, 'отмена всей продажи');
select ok((select status='in_progress' from inquiries where id='36000000-0000-4000-8000-000000000021')
 and (select count(*)=2 from items where slug in ('qa-sale-a','qa-sale-renamed') and status='in_stock' and sold_at is null)
 and (select count(*)=2 from item_reservations where inquiry_id='36000000-0000-4000-8000-000000000021'
   and close_reason='sale_cancelled'), 'предметы снова доступны, заявка в работе, история отмены сохранена');
select throws_ok($$select cancel_inquiry_sale(id, array['36000000-0000-4000-8000-000000000001',
 '36000000-0000-4000-8000-000000000002']::uuid[], updated_at)
 from inquiries where id='36000000-0000-4000-8000-000000000021'$$,
 'RQ008', null, 'повторная отмена не срабатывает даже с актуальной версией');
select lives_ok($$select change_inquiry_reservation('36000000-0000-4000-8000-000000000023', 'reserve', '2020-01-01',
 array['36000000-0000-4000-8000-000000000002']::uuid[])$$,
 'можно поставить новый резерв по другой заявке');
select lives_ok($$select change_inquiry_reservation(id, 'sold', updated_at,
 array['36000000-0000-4000-8000-000000000002']::uuid[]) from inquiries where id='36000000-0000-4000-8000-000000000023'$$,
 'повторная продажа со старым адресом через другую заявку');
select lives_ok($$select edit_inquiry(id,updated_at,'lost') from inquiries where id='36000000-0000-4000-8000-000000000021'$$,
 'отменённая продажа не возобновляется при новой продаже через другую заявку');
select is((select count(*)::int from item_reservations
 where item_id='36000000-0000-4000-8000-000000000002' and close_reason='sold'), 1,
 'только последняя продажа действительна');
select lives_ok($$select set_item_status(id,'sold',updated_at) from items where slug='qa-sale-c'$$,
 'ручной резерв без заявки можно продать отдельно');
select throws_ok($$select set_item_status(id,'in_stock',updated_at) from items where slug='qa-sale-c'$$,
 'IT002', null, 'возврат ручной продажи без подтверждения запрещён');
select lives_ok($$select save_item(id,'{"status":"in_stock"}','{}','{}',updated_at,true) from items where slug='qa-sale-c'$$,
 'явная отмена ручной продажи из свежей карточки');

select * from finish();
rollback;
