begin;
create extension if not exists pgtap with schema extensions;
select plan(8);
insert into auth.users (id,email) values ('38000000-0000-4000-8000-000000000001','manager38@reliqua.test');
insert into profiles (id,role) values ('38000000-0000-4000-8000-000000000001','manager')
 on conflict (id) do update set role = excluded.role;
insert into inquiries (id,type,customer_name,phone,updated_at)
 values ('38000000-0000-4000-8000-000000000002','question','Тест','+70000000000','2020-01-01');
set local role anon;
select throws_ok($$select edit_inquiry('38000000-0000-4000-8000-000000000002','2020-01-01','lost')$$,
 '42501',null,'аноним не меняет заявку');
set local role authenticated;
select throws_ok($$select edit_inquiry('38000000-0000-4000-8000-000000000002','2020-01-01','lost')$$,
 '42501',null,'без роли заявка недоступна');
set local request.jwt.claims to '{"sub":"38000000-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$update inquiries set admin_note='устаревшая запись'$$,'42501',null,'старый клиент не меняет заметку');
select throws_ok($$update inquiries set status='won'$$,'42501',null,'старый клиент не меняет статус');
select ok(edit_inquiry('38000000-0000-4000-8000-000000000002','2020-01-01',null,' тест '),'менеджер сохраняет заметку');
select ok(not edit_inquiry('38000000-0000-4000-8000-000000000002','2020-01-01','lost'),'статус со старой версией отклонён');
select ok(not edit_inquiry('38000000-0000-4000-8000-000000000002','2020-01-01',null,'вторая'),'заметка со старой версией отклонена');
select is((select admin_note from inquiries where id='38000000-0000-4000-8000-000000000002'),'тест','первая заметка сохранена');
select * from finish();
rollback;
