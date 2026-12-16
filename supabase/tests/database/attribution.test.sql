begin;
create extension if not exists pgtap with schema extensions;
select plan(11);
-- Клиент локальной формы сохраняет действующие ограничения полей.
set local request.headers to '{"x-reliqua-intake":"1111111111111111111111111111111111111111111111111111111111111111"}';
set local role anon;

select lives_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', '{"utm_source":"yandex"}')$$,
  'аноним сохраняет небольшую атрибуцию'
);
select lives_ok(
  $$insert into inquiries (customer_name, phone, attribution) values ('Тест', '+70000000000', null)$$,
  'заявка без атрибуции'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', jsonb_build_object('x', repeat('a', 3000)))$$,
  '42501', null, 'слишком большая атрибуция отклоняется'
);
select throws_ok(
  $$insert into subscribers (email, attribution) values ('t@example.com', '[1,2]')$$,
  '42501', null, 'атрибуция подписки — только объект'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution) values ('Тест', '+70000000000', '[1,2]')$$,
  '42501', null, 'атрибуция заявки — только объект (массив)'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution) values ('Тест', '+70000000000', '"yandex"')$$,
  '42501', null, 'атрибуция заявки — только объект (строка)'
);
-- Значения — только строки: иначе запись мимо сайта роняла бы инбокс админки.
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', '{"utm_source":{"toString":1}}')$$,
  '42501', null, 'значение атрибуции — объект'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', '{"utm_source":["yandex"]}')$$,
  '42501', null, 'значение атрибуции — массив строк'
);
select throws_ok(
  $$insert into subscribers (email, attribution) values ('t2@example.com', '{"utm_source":1}')$$,
  '42501', null, 'значение атрибуции подписки — число'
);
select lives_ok(
  $$insert into subscribers (email, attribution)
    values ('t3@example.com', '{"utm_source":"yandex","landing":"/","ts":"2026-12-06T10:00:00.000Z"}')$$,
  'подписка с атрибуцией'
);
select lives_ok(
  $$insert into subscribers (email, attribution) values ('t4@example.com', null)$$,
  'подписка без атрибуции'
);

select * from finish();
rollback;
