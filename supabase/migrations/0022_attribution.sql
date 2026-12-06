-- =====================================================================
-- First-touch атрибуция заявок и подписок: метки UTM, yclid/gclid, домен
-- реферера, страница входа. Только объект со строковыми значениями, не больше 2 КБ.
--
-- Заодно insert-политики (открыты анониму с публичным ключом) пропускают только
-- то, что пишет сайт: без статуса, заметки владельца и даты из будущего,
-- снимок корзины — массив до 32 КБ, источник — до 200 символов.
-- alter policy, а не drop + create: атомарно и громко падает, если политики нет.
-- Строгий jsonpath: в lax-режиме фильтр разворачивает массивы, и ["x"] прошёл бы
-- как строка; silent = true — без ошибки на не-объекте (его отсекает jsonb_typeof).
-- =====================================================================
alter table inquiries add column attribution jsonb;
alter table subscribers add column attribution jsonb;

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
    and created_at <= now()
    and (items_snapshot is null
         or (jsonb_typeof(items_snapshot) = 'array'
             and octet_length(items_snapshot::text) <= 32768))
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object'
             and octet_length(attribution::text) <= 2048
             and not jsonb_path_exists(attribution, 'strict $.* ? (@.type() != "string")', '{}', true)))
  );

alter policy subscribers_public_insert on subscribers
  with check (
    char_length(email) between 3 and 254
    and char_length(coalesce(source, '')) <= 200
    and created_at <= now()
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object'
             and octet_length(attribution::text) <= 2048
             and not jsonb_path_exists(attribution, 'strict $.* ? (@.type() != "string")', '{}', true)))
  );
