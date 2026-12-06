begin;
create extension if not exists pgtap with schema extensions;
select plan(3);
set local role anon;

select lives_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', '{"utm_source":"yandex"}')$$,
  'аноним сохраняет небольшую атрибуцию'
);
select throws_ok(
  $$insert into inquiries (customer_name, phone, attribution)
    values ('Тест', '+70000000000', jsonb_build_object('x', repeat('a', 3000)))$$,
  '42501', null, 'слишком большая атрибуция отклоняется'
);
select throws_ok(
  $$insert into subscribers (email, attribution) values ('t@example.com', '[1,2]')$$,
  '42501', null, 'атрибуция — только объект'
);

select * from finish();
rollback;
