-- =====================================================================
-- First-touch атрибуция заявок и подписок: метки UTM, yclid/gclid, домен
-- реферера, страница входа. Только объект и не больше 2 КБ.
-- =====================================================================
alter table inquiries add column attribution jsonb;
alter table subscribers add column attribution jsonb;

drop policy inquiries_public_insert on inquiries;
create policy inquiries_public_insert on inquiries
  for insert
  with check (
    char_length(coalesce(customer_name, '')) <= 200
    and char_length(coalesce(phone, '')) <= 64
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(telegram, '')) <= 128
    and char_length(coalesce(message_ru, '')) <= 5000
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 2048))
  );

drop policy subscribers_public_insert on subscribers;
create policy subscribers_public_insert on subscribers
  for insert
  with check (
    char_length(email) between 3 and 254
    and (attribution is null
         or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 2048))
  );
