#!/bin/bash
# Запуск только на VPS. Доступ к Docker остаётся у процесса чтения.
set -euo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
cd /opt/reliqua-notifier
query() {
  timeout 14 docker exec -i supabase-db psql -X -qAt -U supabase_admin -d postgres \
    -v ON_ERROR_STOP=1 -v "control=$1" 2>/dev/null <<'SQL'
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
\if :control
SELECT id, type::text FROM public.inquiries WHERE inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
  AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__';
\else
SELECT id, type::text FROM public.inquiries WHERE status = 'new'
  AND NOT (inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
           AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__')
  ORDER BY inquiry_no;
\endif
COMMIT;
SELECT 'RELIQUA_OK';
SQL
}
sender() {
  exec setpriv --reuid=reliqua-notify --regid=reliqua-notify --clear-groups --no-new-privs \
    env -i PATH=/usr/bin:/bin LANG=C.UTF-8 /usr/bin/python3 -I -B /opt/reliqua-notifier/worker.py "$@"
}
case "$#:${1-}" in
  0:) query false | sender ;;
  1:--test) query true | sender --test ;;
  1:--probe) sender --probe ;;
  *) exit 64 ;;
esac
