-- =====================================================================
-- Полный тест проекта, волна 2 (W2-S): границы, которые держала только админка или вежливость
-- клиента, теперь держит БД. Одна миграция — применяется в бою одним вызовом.
--
-- 1. Роли (QA D-01, High). profiles_admin_all (0001) давала любому админу, в том числе
--    менеджеру, писать в profiles: менеджер повышал себя до владельца, выдавал роль owner
--    кому угодно, понижал и удалял владельца — и вместе с этим получал всё, что «только для
--    владельца» (выгрузки CSV, удаление подписчиков, 0026). Теперь писать в profiles может
--    только владелец; читать все профили по-прежнему могут оба админа (админке нужны роли).
--    Триггер: свою роль и свой профиль не меняет никто (PR002), последнего владельца нельзя
--    ни понизить, ни удалить — даже из SQL без сессии и каскадом из auth.users (PR001).
--    Роль — только owner, manager или viewer (CHECK).
-- 2. Редиректы (QA D-02). CHECK цели «начинается с /, но не с //» обходился обратным слэшем,
--    табом и переводом строки: прокси (url.pathname = цель) получал «//evil.example» и отдавал
--    308 на чужой сайт. Теперь адреса slug_redirects — только страницы витрины со slug по
--    общему правилу, цель — такая же страница или ровно /catalog, /journal (триггеры 0018
--    других не пишут). Тот же белый список проверяет прокси (lib/redirects.ts).
-- 3. Адреса (QA D-04). slug предметов, справочников и статей — латиница, цифры, одиночные
--    дефисы, не длиннее 100 символов: SLUG_PATTERN / SLUG_MAX из lib/validation/slug.ts
--    (совпадение держит tests/unit/db-rules-sync.test.ts). Раньше slug «a/../../admin»
--    сохранялся, ссылка в каталоге вела в /admin, а предмет нельзя было архивировать.
--    Имена CHECK — <таблица>_slug_check: админка переводит их в текст про адрес.
-- 4. Заявки и подписки (QA D-03 / SEC-4). Анонимная вставка остаётся (её делают действия
--    сайта), но политика требует то, что сайт пишет всегда: имя; хотя бы один контакт; почта —
--    по форме; дата — «сейчас» (значение по умолчанию; задним числом заявку больше не закопать
--    в конец инбокса); тип — из тех, что пишет сайт (не buy); сумма предложения — только у
--    предложения и больше нуля; снимок и сумма корзины — только у корзины; лист ожидания —
--    только с предметом; предмет — только опубликованный (in_stock, reserved, sold).
--    Повтор адреса подписки по-прежнему 23505 — принятый риск (см. отчёт W2-S).
-- 5. Storage (QA D-10). Админ загружает и переименовывает файлы bucket item-images только по
--    путям, которые пишет админка: items/<uuid>/<файл>, journal/<uuid>/<файл>. Удаление не
--    ограничено путём — неправильно названный файл можно убрать.
-- =====================================================================

create schema if not exists internal;

-- 1. Роли ---------------------------------------------------------------

alter table profiles drop constraint if exists profiles_role_check;
alter table profiles
  add constraint profiles_role_check check (role in ('owner', 'manager', 'viewer'));

drop policy if exists profiles_admin_all on profiles;

-- Проверка владельца — подзапрос под RLS вызывающего (как 0026), без security definer:
-- свою строку видит каждый (profiles_self_read), у её политики подзапросов нет — рекурсии нет.
drop policy if exists profiles_owner_insert on profiles;
create policy profiles_owner_insert on profiles
  for insert to authenticated
  with check (exists (select 1 from profiles p where p.id = (select auth.uid()) and p.role = 'owner'));

drop policy if exists profiles_owner_update on profiles;
create policy profiles_owner_update on profiles
  for update to authenticated
  using (exists (select 1 from profiles p where p.id = (select auth.uid()) and p.role = 'owner'))
  with check (exists (select 1 from profiles p where p.id = (select auth.uid()) and p.role = 'owner'));

drop policy if exists profiles_owner_delete on profiles;
create policy profiles_owner_delete on profiles
  for delete to authenticated
  using (exists (select 1 from profiles p where p.id = (select auth.uid()) and p.role = 'owner'));

-- security definer: число владельцев считается по всем строкам, независимо от RLS вызывающего
-- (каскад из auth.users идёт под ролью Auth). Схема internal — вне API, как 0028.
create or replace function internal.profiles_role_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_drops_owner boolean;
begin
  if tg_op = 'DELETE' then
    if v_uid is not null and old.id = v_uid then
      raise exception 'Свой профиль удалить нельзя' using errcode = 'PR002';
    end if;
    v_drops_owner := old.role = 'owner';
  else
    if v_uid is not null and old.id = v_uid
       and (new.role is distinct from old.role or new.id is distinct from old.id) then
      raise exception 'Свою роль менять нельзя' using errcode = 'PR002';
    end if;
    v_drops_owner := old.role = 'owner' and new.role is distinct from 'owner';
  end if;

  if v_drops_owner then
    -- Две параллельные транзакции не понизят двух последних владельцев: проверки идут по очереди,
    -- и вторая видит уже зафиксированное понижение первой.
    perform pg_advisory_xact_lock(hashtext('public.profiles:last-owner'));
    if not exists (select 1 from profiles where role = 'owner' and id <> old.id) then
      raise exception 'Последнего владельца нельзя понизить или удалить' using errcode = 'PR001';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;

drop trigger if exists profiles_00_role_guard on profiles;
create trigger profiles_00_role_guard before update or delete on profiles
  for each row execute function internal.profiles_role_guard();

-- 2. Редиректы ----------------------------------------------------------

alter table slug_redirects
  drop constraint if exists slug_redirects_old_path_check,
  drop constraint if exists slug_redirects_new_path_check;
alter table slug_redirects
  add constraint slug_redirects_old_path_check check (
    old_path ~ '^/(item|category|era|maker|journal)/[a-z0-9]+(-[a-z0-9]+)*$'
    and char_length(substring(old_path from '[^/]+$')) <= 100
  ),
  add constraint slug_redirects_new_path_check check (
    new_path ~ '^/((item|category|era|maker|journal)/[a-z0-9]+(-[a-z0-9]+)*|catalog|journal)$'
    and char_length(substring(new_path from '[^/]+$')) <= 100
  );

-- 3. Адреса (slug) ------------------------------------------------------

alter table items drop constraint if exists items_slug_check;
alter table items
  add constraint items_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table categories drop constraint if exists categories_slug_check;
alter table categories
  add constraint categories_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table eras drop constraint if exists eras_slug_check;
alter table eras
  add constraint eras_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table makers drop constraint if exists makers_slug_check;
alter table makers
  add constraint makers_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table materials drop constraint if exists materials_slug_check;
alter table materials
  add constraint materials_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table techniques drop constraint if exists techniques_slug_check;
alter table techniques
  add constraint techniques_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

alter table journal_posts drop constraint if exists journal_posts_slug_check;
alter table journal_posts
  add constraint journal_posts_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100);

-- 4. Заявки и подписки --------------------------------------------------
-- Первые строки — правила 0022 без изменений, кроме даты: было «не из будущего», стало
-- «последние 5 минут» (сайт дату не передаёт, срабатывает default now()).

alter policy inquiries_public_insert on inquiries
  with check (
    char_length(coalesce(customer_name, '')) <= 200
    and char_length(coalesce(phone, '')) <= 64
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(telegram, '')) <= 128
    and char_length(coalesce(message_ru, '')) <= 5000
    and char_length(coalesce(source, '')) <= 200
    and status = 'new'
    and admin_note is null
    and created_at between now() - interval '5 minutes' and now()
    and (items_snapshot is null
         or (jsonb_typeof(items_snapshot) = 'array'
             and octet_length(items_snapshot::text) <= 32768))
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object'
             and octet_length(attribution::text) <= 2048
             and not jsonb_path_exists(attribution, 'strict $.* ? (@.type() != "string")', '{}', true)))
    -- имя и хотя бы один контакт (не из одних пробелов); почта — по форме
    and customer_name ~ '\S'
    and (coalesce(phone, '') ~ '\S' or coalesce(email, '') ~ '\S' or coalesce(telegram, '') ~ '\S')
    and (email is null or email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
    -- типы, которые пишет сайт, и поля типа
    and type in ('reserve', 'offer', 'question', 'sell', 'sourcing', 'waitlist')
    and (case when type = 'offer' then offer_amount > 0 else offer_amount is null end)
    and (type = 'reserve' or (items_snapshot is null and total_estimate is null))
    and (type <> 'waitlist' or item_id is not null)
    -- предмет — только опубликованный
    and (item_id is null
         or exists (select 1 from items i
                    where i.id = inquiries.item_id and i.status in ('in_stock', 'reserved', 'sold')))
  );

alter policy subscribers_public_insert on subscribers
  with check (
    char_length(email) between 3 and 254
    and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and char_length(coalesce(source, '')) <= 200
    and created_at between now() - interval '5 minutes' and now()
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object'
             and octet_length(attribution::text) <= 2048
             and not jsonb_path_exists(attribution, 'strict $.* ? (@.type() != "string")', '{}', true)))
  );

-- 5. Storage: пути загрузки ---------------------------------------------

alter policy item_images_admin_insert on storage.objects
  with check (
    bucket_id = 'item-images'
    and (select is_admin())
    and name ~ '^(items|journal)/[0-9a-f-]{36}/[^/]+$'
  );

alter policy item_images_admin_update on storage.objects
  using (bucket_id = 'item-images' and (select is_admin()))
  with check (
    bucket_id = 'item-images'
    and (select is_admin())
    and name ~ '^(items|journal)/[0-9a-f-]{36}/[^/]+$'
  );
