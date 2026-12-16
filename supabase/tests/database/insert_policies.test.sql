-- Анонимная вставка заявок и подписок: только то, что пишет сайт.
-- Статус, заметка владельца и дата — не для анонима; размеры ограничены.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);
-- Клиент локальной формы сохраняет действующие ограничения полей.
set local request.headers to '{"x-reliqua-intake":"1111111111111111111111111111111111111111111111111111111111111111"}';
set local role anon;

select lives_ok(
  $$insert into inquiries (customer_name, phone, type, items_snapshot, total_estimate, source)
    values ('Тест', '+70000000000', 'reserve',
            '[{"slug":"vaza","title":"Ваза","price":null}]', null, 'cart')$$,
  'заявка из корзины, как её пишет сайт'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, status) values ('Тест', '+70000000000', 'won')$$,
  '42501', null, 'аноним не задаёт статус заявки'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, admin_note) values ('Тест', '+70000000000', 'заметка')$$,
  '42501', null, 'аноним не пишет заметку владельца'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, created_at)
    values ('Тест', '+70000000000', now() + interval '1 day')$$,
  '42501', null, 'дата заявки не из будущего'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, items_snapshot) values ('Тест', '+70000000000', '"oops"')$$,
  '42501', null, 'снимок корзины — только массив'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, items_snapshot)
    values ('Тест', '+70000000000', jsonb_build_array(repeat('a', 33000)))$$,
  '42501', null, 'снимок корзины не больше 32 КБ'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, source) values ('Тест', '+70000000000', repeat('a', 201))$$,
  '42501', null, 'источник заявки не длиннее 200 символов'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone) values (repeat('a', 201), '+70000000000')$$,
  '42501', null, 'прежние ограничения длины полей заявки на месте'
);

select lives_ok(
  $$insert into subscribers (email, source) values ('t@example.com', 'footer')$$,
  'подписка, как её пишет сайт'
);
select throws_ok(
  $$insert into subscribers (email, source) values ('t2@example.com', repeat('a', 201))$$,
  '42501', null, 'источник подписки не длиннее 200 символов'
);
select throws_ok(
  $$insert into subscribers (email, created_at) values ('t3@example.com', now() + interval '1 day')$$,
  '42501', null, 'дата подписки не из будущего'
);
select throws_ok(
  $$insert into subscribers (email) values ('x')$$,
  '42501', null, 'прежнее ограничение длины почты на месте'
);

select * from finish();
rollback;
