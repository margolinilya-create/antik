#!/bin/bash
# Запуск локально на VPS каждые 5 минут. Только проверки чтения.
set -euo pipefail
umask 077
cd /opt/reliqua
errors=()
check() {
  local name=$1
  shift
  if ! timeout 18 "$@" >/dev/null 2>&1; then errors+=("$name"); fi
}
for unit in reliqua.service nginx.service docker.service reliqua-backup.timer certbot.timer; do
  check "$unit" systemctl is-active --quiet "$unit"
done
for name in db auth envoy storage imgproxy rest; do
  [[ $(timeout 8 docker inspect --format '{{.State.Health.Status}}' "supabase-$name" 2>/dev/null || true) == healthy ]] || errors+=("$name")
done
check postgres docker exec supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -c 'SELECT 1 FROM public.items LIMIT 1'
for page in / /catalog /sitemap.xml /login; do
  code=$(curl -sS -o /dev/null --max-time 12 --resolve reliqua.ru:443:127.0.0.1 -w '%{http_code}' "https://reliqua.ru$page" || true)
  [[ $code == 200 ]] || errors+=("http-$page")
done
check tls openssl x509 -in /etc/letsencrypt/live/reliqua.ru/fullchain.pem -noout -checkend 1209600
[[ $(df --output=pcent / | tail -1 | tr -dc 0-9) -lt 85 ]] || errors+=(disk)
[[ $(awk '/^MemAvailable:/{print $2}' /proc/meminfo) -gt 262144 ]] || errors+=(ram)
if [[ ! -s last-offsite || -z $(find last-offsite -mmin -1560 -print) ]]; then
  errors+=(s3-stale)
else
  tag=$(cat last-offsite)
  if [[ ! $tag =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{6}$ || ! -s backups/$tag.sha256 ]]; then errors+=(backup); fi
fi
if systemctl is-failed --quiet reliqua-backup.service; then errors+=(backup-failed); fi
if (( ${#errors[@]} )); then
  printf '%s\n' "${errors[*]}" | tee health.failed >&2
  exit 1
fi
date -u +%FT%TZ > health.ok
: > health.failed
echo 'RELIQUA OK'
