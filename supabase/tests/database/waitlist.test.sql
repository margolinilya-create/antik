begin;
create extension if not exists pgtap with schema extensions;
select plan(1);
-- Лист ожидания сайт пишет только с предметом в резерве (waitlistRequest); без предмета — 0029.
insert into items (id, slug, title_ru, status)
  values ('73000000-0000-4000-8000-0000000000a1', 'pgtap-waitlist', 'В резерве', 'reserved');
-- Клиент локальной формы сохраняет действующие ограничения полей.
set local request.headers to '{"x-reliqua-intake":"1111111111111111111111111111111111111111111111111111111111111111"}';
set local role anon;
select lives_ok(
  $$insert into inquiries (item_id, customer_name, phone, type, source)
    values ('73000000-0000-4000-8000-0000000000a1', 'Тест', '+70000000000', 'waitlist', 'waitlist')$$,
  'аноним оставляет заявку в лист ожидания'
);
select * from finish();
rollback;
