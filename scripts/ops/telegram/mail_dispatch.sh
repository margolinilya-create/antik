#!/bin/bash
# Данные покупателей остаются в админке. У отправителя нет доступа к Docker.
set -euo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
cd /opt/reliqua-mail
query() {
  timeout 14 docker exec -i supabase-db psql -X -qAt -U supabase_admin -d postgres \
    -v ON_ERROR_STOP=1 -v "control=$1" 2>/dev/null <<'SQL'
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
WITH chosen AS (
  SELECT id, type, inquiry_no, item_id, items_snapshot, offer_amount
  FROM public.inquiries
\if :control
  WHERE inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
    AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__'
\else
  WHERE status = 'new'
    AND NOT (inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
             AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__')
\endif
)
SELECT q.id, q.type::text, jsonb_build_object(
  'number', q.inquiry_no,
  'offer', CASE WHEN q.type::text = 'offer' THEN q.offer_amount END,
  'items', CASE
    WHEN q.type::text = 'reserve' AND jsonb_typeof(q.items_snapshot) = 'array' THEN (
      -- Название только из каталога, цена и валюта на момент заявки.
      -- Произвольные поля JSON из публичной формы не передаём.
      SELECT jsonb_agg(jsonb_build_object(
        'title', i.title_ru,
        'price', CASE WHEN i.id IS NOT NULL AND jsonb_typeof(line.part->'price') = 'number'
                      THEN line.part->'price' END,
        'currency', CASE WHEN line.part->>'currency' IN ('RUB','USD','EUR')
                         THEN line.part->>'currency' END
      ) ORDER BY line.ord)
      FROM jsonb_array_elements(q.items_snapshot) WITH ORDINALITY AS line(part, ord)
      LEFT JOIN public.items i ON i.id::text = line.part->>'item_id'
        AND i.status IN ('in_stock','reserved','sold')
      WHERE line.ord <= 51
    )
    WHEN item.id IS NOT NULL THEN jsonb_build_array(jsonb_build_object(
      'title', item.title_ru, 'currency', item.currency,
      'price', CASE WHEN NOT item.price_on_request THEN item.price END
    ))
  END
)
FROM chosen q LEFT JOIN public.items item ON item.id = q.item_id
  AND item.status IN ('in_stock','reserved','sold')
ORDER BY q.inquiry_no;
COMMIT;
SELECT 'RELIQUA_OK';
SQL
}
sender() {
  exec setpriv --reuid=reliqua-mail --regid=reliqua-mail --clear-groups --no-new-privs \
    env -i PATH=/usr/bin:/bin LANG=C.UTF-8 /usr/bin/python3 -I -B /opt/reliqua-mail/mail_worker.py "$@"
}
case "$#:${1-}" in
  0:) query false | sender ;;
  1:--test) query true | sender --test ;;
  1:--probe) sender --probe ;;
  *) exit 64 ;;
esac
