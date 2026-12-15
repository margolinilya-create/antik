begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000c7', 'pgtap-viewer7@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000c7', 'viewer')
  on conflict (id) do update set role = 'viewer';

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000b7', 'pgtap-owner7@reliqua.test');
insert into profiles (id, role) values ('00000000-0000-4000-8000-0000000000b7', 'owner')
  on conflict (id) do update set role = 'owner';

-- Три предмета «в наличии» и один черновик. Цены нет: всё «по запросу».
insert into items (id, slug, title_ru, status, price_on_request) values
  ('71000000-0000-4000-8000-000000000001', 'pgtap-rez-a', 'Ваза', 'in_stock', true),
  ('71000000-0000-4000-8000-000000000002', 'pgtap-rez-b', 'Кресло', 'in_stock', true),
  ('71000000-0000-4000-8000-000000000003', 'pgtap-rez-c', 'Лампа', 'in_stock', true),
  ('71000000-0000-4000-8000-000000000004', 'pgtap-rez-d', 'Черновик', 'draft', true);

insert into inquiries (id, type, customer_name, phone, item_id, items_snapshot, status) values
  -- q1: новая корзина — item_id в снимке
  ('72000000-0000-4000-8000-000000000001', 'reserve', 'Тест', '+70000000000', null,
   '[{"item_id":"71000000-0000-4000-8000-000000000001","slug":"pgtap-rez-a","title":"Ваза","price":null}]', 'new'),
  -- q2: тот же предмет другой заявкой
  ('72000000-0000-4000-8000-000000000002', 'question', 'Тест', '+70000000000',
   '71000000-0000-4000-8000-000000000001', null, 'new'),
  -- q3: старая корзина без item_id (по slug) + B и занятый A — «всё или ничего»
  ('72000000-0000-4000-8000-000000000003', 'reserve', 'Тест', '+70000000000', null,
   '[{"slug":"pgtap-rez-b","title":"Кресло","price":null},{"slug":"pgtap-rez-a","title":"Ваза","price":null}]', 'new'),
  -- q4: снимок, записанный мимо сайта: мусор не роняет функции
  ('72000000-0000-4000-8000-000000000004', 'reserve', 'Тест', '+70000000000', null,
   '[7, "x", null, {"item_id":"1 or 1=1","slug":"pgtap-rez-c"}, {"item_id":{"a":1}}]', 'new'),
  -- q5: без предметов
  ('72000000-0000-4000-8000-000000000005', 'question', 'Тест', '+70000000000', null, null, 'new'),
  -- q6: закрытая заявка
  ('72000000-0000-4000-8000-000000000006', 'question', 'Тест', '+70000000000',
   '71000000-0000-4000-8000-000000000003', null, 'lost'),
  -- q7: черновик в заявке
  ('72000000-0000-4000-8000-000000000007', 'question', 'Тест', '+70000000000',
   '71000000-0000-4000-8000-000000000004', null, 'new'),
  -- q8: для проверки защиты связанного резерва
  ('72000000-0000-4000-8000-000000000008', 'question', 'Тест', '+70000000000',
   '71000000-0000-4000-8000-000000000002', null, 'new');

-- Аноним и посетитель без роли RPC не вызывают.
set local role anon;
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '42501', null, 'аноним не резервирует');
select throws_ok($$select * from item_reservations$$, '42501', null, 'аноним не видит резервы');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000b7","role":"authenticated"}';

select results_eq(
  $$select slug, reserved_here from inquiry_linked_items(array['72000000-0000-4000-8000-000000000003'::uuid]) order by slug$$,
  $$values ('pgtap-rez-a'::text, false), ('pgtap-rez-b'::text, false)$$,
  'старая заявка без item_id находит предметы по slug');
select results_eq(
  $$select slug from inquiry_linked_items(array['72000000-0000-4000-8000-000000000004'::uuid])$$,
  $$values ('pgtap-rez-c'::text)$$,
  'мусор в снимке пропускается, кривой item_id — не повод падать: ищем по slug');

select results_eq($$select * from change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  $$values ('71000000-0000-4000-8000-000000000001'::uuid)$$, 'резерв по заявке возвращает предмет');
select is((select status::text from items where id = '71000000-0000-4000-8000-000000000001'), 'reserved',
  'предмет в резерве');
select is((select status::text from inquiries where id = '72000000-0000-4000-8000-000000000001'), 'in_progress',
  'новая заявка уходит «в работу»');
select is((select reserved_here from inquiry_linked_items(array['72000000-0000-4000-8000-000000000001'::uuid])),
  true, 'reserved_here — резерв этой заявки');

select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000002', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000002'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  'RQ002', null, 'предмет в резерве другой заявкой — отказ');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000003', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000003'), array['71000000-0000-4000-8000-000000000002','71000000-0000-4000-8000-000000000001']::uuid[])$$,
  'RQ002', null, 'один предмет занят — отказ целиком');
select is((select status::text from items where id = '71000000-0000-4000-8000-000000000002'), 'in_stock',
  'всё или ничего: свободный предмет из той же заявки не тронут');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000005', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000005'), array[]::uuid[])$$,
  'RQ001', null, 'в заявке нет предметов');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000006', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000006'), array['71000000-0000-4000-8000-000000000003']::uuid[])$$,
  'RQ003', null, 'закрытую заявку не резервируем');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000007', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000007'), array['71000000-0000-4000-8000-000000000004']::uuid[])$$,
  'RQ002', null, 'черновик не резервируется');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-0000000000ff', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-0000000000ff'), array[]::uuid[])$$,
  'P0002', null, 'несуществующая заявка');

-- «Снять резерв»: предмет снова в наличии, резерв закрыт с причиной.
select lives_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'released',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$, 'снять резерв');
select is((select status::text || '/' || close_reason from items i
            join item_reservations r on r.item_id = i.id
           where i.id = '71000000-0000-4000-8000-000000000001'),
  'in_stock/released', 'предмет в наличии, резерв закрыт как released');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'sold',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  'RQ004', null, '«Продано» без активного резерва — отказ');

-- «Продано»: предмет продан, дату продажи ставит триггер 0017, заявка — «Сделка».
select change_inquiry_reservation('72000000-0000-4000-8000-000000000002', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000002'), array['71000000-0000-4000-8000-000000000001']::uuid[]);
select lives_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000002', 'sold',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000002'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$, 'продано');
select ok((select status = 'sold' and sold_at is not null from items where id = '71000000-0000-4000-8000-000000000001')
      and (select status = 'won' from inquiries where id = '72000000-0000-4000-8000-000000000002'),
  'предмет продан с датой, заявка — сделка');

-- Старые клиенты не могут обойти защиту резерва прямым UPDATE.
select change_inquiry_reservation('72000000-0000-4000-8000-000000000008', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000008'), array['71000000-0000-4000-8000-000000000002']::uuid[]);
select throws_ok($$update items set status = 'in_stock' where id = '71000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'снятие резерва в обход заявки запрещено');
select throws_ok($$update items set status = 'sold' where id = '71000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'продажа в обход заявки запрещена');
select is((select closed_at is null and close_reason is null from item_reservations
            where item_id = '71000000-0000-4000-8000-000000000002' and inquiry_id = '72000000-0000-4000-8000-000000000008'),
  true, 'после отказов резерв остаётся активным');

-- Неверное действие и «Снять резерв» без активного резерва.
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'bogus',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '22023', null, 'неизвестная причина закрытия — отказ');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', null,
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '22023', null, 'пустая причина закрытия — отказ');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'released',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  'RQ004', null, '«Снять резерв» без активного резерва — отказ');

-- Даже владельцу недоступны старые пути без версии и показанного состава.
select throws_ok($$select reserve_from_inquiry('72000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'нельзя зарезервировать без версии');
select throws_ok($$select mark_inquiry_sold('72000000-0000-4000-8000-000000000008')$$,
  '42501', null, 'нельзя продать без версии');
select throws_ok($$select release_inquiry_reservation('72000000-0000-4000-8000-000000000008')$$,
  '42501', null, 'нельзя снять резерв без версии');
select throws_ok($$select close_inquiry_reservations('72000000-0000-4000-8000-000000000008','sold')$$,
  '42501', null, 'общая функция закрытия тоже недоступна');

-- Вошедший пользователь без роли owner/manager резервы не трогает.
set local request.jwt.claims to '{"sub":"00000000-0000-4000-8000-0000000000c7","role":"authenticated"}';
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'reserve',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '42501', null, 'без роли не резервирует');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'sold',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '42501', null, 'без роли не продаёт');
select throws_ok($$select change_inquiry_reservation('72000000-0000-4000-8000-000000000001', 'released',
  (select updated_at from inquiries where id='72000000-0000-4000-8000-000000000001'), array['71000000-0000-4000-8000-000000000001']::uuid[])$$,
  '42501', null, 'без роли не снимает резерв');

select * from finish();
rollback;
