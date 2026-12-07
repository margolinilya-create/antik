-- Анонимная вставка заявок и подписок (0029, D-03 / SEC-4): прямой POST в REST с публичным
-- ключом проходит мимо согласия, Zod, ловушки и лимитера, поэтому политика сама требует то,
-- что всегда пишет сайт: имя, хотя бы один контакт, почту по форме, дату «сейчас» (по умолчанию),
-- тип из тех, что пишет сайт, и поля типа (сумма — только у предложения, снимок и сумма корзины —
-- только у корзины, лист ожидания — только с предметом), предмет — только опубликованный.
begin;
create extension if not exists pgtap with schema extensions;
select plan(40);

insert into items (id, slug, title_ru, status) values
  ('73000000-0000-4000-8000-000000000001', 'pgtap-lead-in-stock', 'В наличии', 'in_stock'),
  ('73000000-0000-4000-8000-000000000002', 'pgtap-lead-reserved', 'В резерве', 'reserved'),
  ('73000000-0000-4000-8000-000000000003', 'pgtap-lead-sold', 'Продано', 'sold'),
  ('73000000-0000-4000-8000-000000000004', 'pgtap-lead-draft', 'Черновик', 'draft'),
  ('73000000-0000-4000-8000-000000000005', 'pgtap-lead-archived', 'Архив', 'archived');

set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

-- Каждая форма сайта — ровно так, как её пишет действие (app/(storefront)/leads.ts, cart/actions.ts).
select lives_ok(
  $$insert into inquiries (type, customer_name, email, message_ru, items_snapshot, total_estimate, source, attribution)
    values ('reserve', 'Анна', 'anna@example.com', 'Позвоните вечером',
            '[{"item_id":"73000000-0000-4000-8000-000000000001","slug":"pgtap-lead-in-stock","title":"В наличии","price":null}]',
            null, 'cart', '{"utm_source":"yandex"}')$$,
  'корзина (submitCartInquiry)');
select lives_ok(
  $$insert into inquiries (type, customer_name, phone, items_snapshot, total_estimate, source)
    values ('reserve', 'Анна', '+70000000000',
            '[{"item_id":"73000000-0000-4000-8000-000000000001","slug":"pgtap-lead-in-stock","title":"В наличии","price":150000}]',
            150000, 'cart')$$,
  'корзина с суммой');
select lives_ok(
  $$insert into inquiries (item_id, type, customer_name, telegram, offer_amount, source)
    values ('73000000-0000-4000-8000-000000000001', 'offer', 'Анна', '@anna', 50000, 'make_offer')$$,
  'предложение цены (makeOffer)');
select lives_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, message_ru, offer_amount, source)
    values (null, 'offer', 'Анна', '+70000000000', 'Предмет (slug): pgtap-lead-in-stock', 50000, 'make_offer')$$,
  'предложение без привязки к предмету (поиск предмета не удался)');
select lives_ok(
  $$insert into inquiries (item_id, type, customer_name, email, message_ru, source)
    values ('73000000-0000-4000-8000-000000000003', 'question', 'Анна', 'anna@example.com',
            'Прошу прислать дополнительные фото / видео и отчёт о состоянии предмета.', 'media_request')$$,
  'запрос фото (requestInfo), проданный предмет');
select lives_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, message_ru, source)
    values (null, 'question', 'Анна', '+70000000000', 'Прошу прислать фото', 'media_request')$$,
  'запрос фото без предмета');
select lives_ok(
  $$insert into inquiries (type, customer_name, phone, message_ru, source)
    values ('sell', 'Анна', '+70000000000', 'Хочу продать вазу', 'sell')$$,
  'продажа / оценка (sellRequest)');
select lives_ok(
  $$insert into inquiries (type, customer_name, email, message_ru, source)
    values ('sourcing', 'Анна', 'anna@example.com', 'Ищу самовар', 'concierge')$$,
  'подбор (sourcingRequest)');
select lives_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, message_ru, source)
    values ('73000000-0000-4000-8000-000000000002', 'waitlist', 'Анна', '+70000000000',
            'Сообщить, если освободится: В резерве', 'waitlist')$$,
  'лист ожидания (waitlistRequest)');
select lives_ok(
  $$insert into inquiries (id, type, customer_name, phone, item_id, source)
    values (gen_random_uuid(), 'question', 'E2E резерв', '+70000000000',
            '73000000-0000-4000-8000-000000000001', 'e2e')$$,
  'заявка с id клиента, как в e2e админки');

-- Имя и контакт.
select throws_ok($$insert into inquiries (type, customer_name, phone) values ('sell', '', '+70000000000')$$,
  '42501', null, 'пустое имя');
select throws_ok($$insert into inquiries (type, customer_name, phone) values ('sell', E' \t\n', '+70000000000')$$,
  '42501', null, 'имя из одних пробелов');
select throws_ok($$insert into inquiries (type, customer_name) values ('sell', 'Анна')$$,
  '42501', null, 'нет ни одного контакта');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, email, telegram) values ('sell', 'Анна', ' ', '', E'\t')$$,
  '42501', null, 'контакты из одних пробелов');
select throws_ok($$insert into inquiries (type, customer_name, email) values ('sell', 'Анна', 'QA-D-zz')$$,
  '42501', null, 'почта не по форме');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, email) values ('sell', 'Анна', '+70000000000', 'q@d')$$,
  '42501', null, 'почта без домена верхнего уровня, даже рядом с телефоном');

-- Дата.
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, created_at) values ('sell', 'Анна', '+70000000000', '1970-01-01')$$,
  '42501', null, 'дата заявки задним числом (1970)');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, created_at)
    values ('sell', 'Анна', '+70000000000', now() - interval '10 minutes')$$,
  '42501', null, 'дата заявки на 10 минут раньше');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, created_at)
    values ('sell', 'Анна', '+70000000000', now() + interval '1 minute')$$,
  '42501', null, 'дата заявки из будущего');

-- Предмет.
select throws_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, source)
    values ('73000000-0000-4000-8000-000000000004', 'question', 'Анна', '+70000000000', 'media_request')$$,
  '42501', null, 'предмет-черновик');
select throws_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, source)
    values ('73000000-0000-4000-8000-000000000005', 'question', 'Анна', '+70000000000', 'media_request')$$,
  '42501', null, 'архивный предмет');
select throws_ok(
  $$insert into inquiries (item_id, type, customer_name, phone, source)
    values ('73000000-0000-4000-8000-0000000000ff', 'question', 'Анна', '+70000000000', 'media_request')$$,
  '42501', null, 'несуществующий предмет');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, source) values ('waitlist', 'Анна', '+70000000000', 'waitlist')$$,
  '42501', null, 'лист ожидания без предмета');

-- Тип и поля типа.
select throws_ok($$insert into inquiries (type, customer_name, phone) values ('buy', 'Анна', '+70000000000')$$,
  '42501', null, 'тип buy сайт не пишет');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, offer_amount) values ('sell', 'Анна', '+70000000000', 100)$$,
  '42501', null, 'сумма предложения — только у предложения');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, source) values ('offer', 'Анна', '+70000000000', 'make_offer')$$,
  '42501', null, 'предложение без суммы');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, offer_amount) values ('offer', 'Анна', '+70000000000', 0)$$,
  '42501', null, 'предложение с нулевой суммой');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, items_snapshot) values ('question', 'Анна', '+70000000000', '[]')$$,
  '42501', null, 'снимок корзины — только у корзины');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, total_estimate) values ('sell', 'Анна', '+70000000000', 100)$$,
  '42501', null, 'сумма корзины — только у корзины');

-- Прежние правила 0022 на месте.
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, status) values ('sell', 'Анна', '+70000000000', 'won')$$,
  '42501', null, 'статус по-прежнему только new');
select throws_ok(
  $$insert into inquiries (type, customer_name, phone, admin_note) values ('sell', 'Анна', '+70000000000', 'x')$$,
  '42501', null, 'заметка владельца по-прежнему не для анонима');

-- Подписка.
select lives_ok($$insert into subscribers (email, source) values ('pgtap-lead@example.com', 'footer')$$,
  'подписка, как её пишет сайт (subscribeNewsletter)');
select lives_ok(
  $$insert into subscribers (email, source, attribution) values ('pgtap-lead2@example.com', 'site', '{"utm_source":"vk"}')$$,
  'подписка с атрибуцией');
select throws_ok($$insert into subscribers (email) values ('QA-D-zz')$$, '42501', null, 'подписка: не почта');
select throws_ok($$insert into subscribers (email) values ('q@d')$$, '42501', null, 'подписка: почта без домена');
select throws_ok($$insert into subscribers (email) values ('a b@example.com')$$, '42501', null, 'подписка: пробел в почте');
select throws_ok($$insert into subscribers (email, created_at) values ('pgtap-lead3@example.com', '1970-01-01')$$,
  '42501', null, 'подписка задним числом');
select throws_ok(
  $$insert into subscribers (email, created_at) values ('pgtap-lead4@example.com', now() - interval '10 minutes')$$,
  '42501', null, 'подписка на 10 минут раньше');
-- Принятое решение: повтор адреса по-прежнему 23505 (сайт отвечает «успех»); прямой POST
-- может так узнать, подписан ли адрес — в отчёте W2-S.
select throws_ok($$insert into subscribers (email) values ('PGTAP-LEAD@example.com')$$,
  '23505', null, 'повтор адреса — 23505, как раньше');

reset role;
select is((select count(*)::int from inquiries where created_at = now()), 10,
  'все десять заявок формы сайта записаны');

select * from finish();
rollback;
