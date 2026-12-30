-- Локальные фикстуры (НЕ прод): владелец для входа в /admin на 127.0.0.1 и учётная запись без роли
-- админа (e2e: «нет доступа к админке»). Пароли известны намеренно — эти пользователи существуют
-- только в локальном стеке.
do $$ begin if exists (select 1 from auth.users where id not in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a3')) then raise exception 'seed.fixtures.sql: только для локальной БД (в auth.users есть посторонние пользователи)'; end if; end $$;
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a1',
  'authenticated', 'authenticated', 'owner@reliqua.test',
  extensions.crypt('reliqua-local-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 'email',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","email":"owner@reliqua.test","email_verified":true}',
  now(), now(), now()
);
insert into profiles (id, role, full_name)
values ('00000000-0000-4000-8000-0000000000a1', 'owner', 'Локальный владелец')
on conflict (id) do update set role = excluded.role;

-- Вошедший без роли админа (viewer — роль по умолчанию): /admin показывает «нет доступа».
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a2',
  'authenticated', 'authenticated', 'viewer@reliqua.test',
  extensions.crypt('reliqua-local-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a2', 'email',
  '{"sub":"00000000-0000-4000-8000-0000000000a2","email":"viewer@reliqua.test","email_verified":true}',
  now(), now(), now()
);
insert into profiles (id, role, full_name)
values ('00000000-0000-4000-8000-0000000000a2', 'viewer', 'Локальный посетитель')
on conflict (id) do update set role = excluded.role;

-- Менеджер может вести каталог и заявки, выгрузки доступны только владельцу.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a3',
  'authenticated', 'authenticated', 'manager@reliqua.test',
  extensions.crypt('reliqua-local-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000a3', 'email',
  '{"sub":"00000000-0000-4000-8000-0000000000a3","email":"manager@reliqua.test","email_verified":true}',
  now(), now(), now()
);
insert into profiles (id, role, full_name)
values ('00000000-0000-4000-8000-0000000000a3', 'manager', 'Локальный менеджер')
on conflict (id) do update set role = excluded.role;

-- e2e: старый адрес предмета → актуальный (smoke.spec.ts проверяет 308).
insert into slug_redirects (old_path, new_path)
select '/item/e2e-staryj-adres', '/item/' || slug
from items where status = 'in_stock' order by created_at desc limit 1;

-- Только локальные E2E: опубликованный справочник существующего бренда и отдельная
-- справочная фабрика. Тексты и клейма явно тестовые; производственный контент не импортируем.
-- Meissen остаётся одним из 20 брендов витрины, KPM не добавляет /maker/ в их список.
update makers
set reference_status = 'published', name_original = 'MEISSEN', country_code = 'DE',
    reference_updated_at = now()
where id = 'e717ac5e-059e-469e-ac19-3353c3b5d682' and slug = 'meissen';

insert into makers (id, slug, name_ru, name_original, country_code, show_in_store, reference_status)
values ('ee250000-0000-4000-8000-000000000001', 'kpm', 'KPM — тестовая мануфактура',
        'KPM', 'DE', false, 'published');

insert into maker_reference_texts (maker_id, body_ru)
values
  ('e717ac5e-059e-469e-ac19-3353c3b5d682',
   'Тестовый материал для локальной проверки справочника Meissen. Не предназначен для публикации.'),
  ('ee250000-0000-4000-8000-000000000001',
   'Тестовый материал для локальной проверки отдельной справочной фабрики KPM. Не предназначен для публикации.');

insert into marks (id, maker_id, slug, name_ru, period_text, description_ru, confidence, status, motifs, colors, mark_type)
values
  ('ee250000-0000-4000-8000-000000000002', 'e717ac5e-059e-469e-ac19-3353c3b5d682',
   'e2e-meissen-mark', 'Тестовое клеймо Meissen', 'Тестовый пример без исторической атрибуции',
   'Синтетическая запись для локальной проверки опубликованного клейма. Не является справочным материалом.', 'low', 'published', '{crossed_swords}', '{}', null),
  ('ee250000-0000-4000-8000-000000000003', 'ee250000-0000-4000-8000-000000000001',
   'e2e-kpm-mark', 'Тестовое клеймо KPM', 'Тестовый пример без исторической атрибуции',
   'Синтетическая запись для локальной проверки клейма отдельной справочной фабрики. Не является справочным материалом.', 'low', 'published', '{crown}', '{blue}', 'stamp');

-- Только изолированное окружение с фикстурами, без рабочих ключей.
insert into internal.intake_config(key_hash)
values (sha256(convert_to(repeat('1', 64), 'UTF8'))) on conflict (singleton) do nothing;
