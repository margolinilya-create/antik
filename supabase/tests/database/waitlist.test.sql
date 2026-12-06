begin;
create extension if not exists pgtap with schema extensions;
select plan(1);
set local role anon;
select lives_ok(
  $$insert into inquiries (customer_name, phone, type, source)
    values ('Тест', '+70000000000', 'waitlist', 'waitlist')$$,
  'аноним оставляет заявку в лист ожидания'
);
select * from finish();
rollback;
