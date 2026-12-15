#!/bin/bash
# Запуск от root на VPS. Временный ключ репетиции никогда не используется таймером.
set -euo pipefail
umask 077
cd /opt/reliqua
out=backups
recipient=backup.pub
if [[ ${1:-} == --drill ]]; then
  [[ $2 =~ ^/dev/shm/reliqua-drill\.[a-zA-Z0-9]+$ && -d $2 ]]
  out=$2
  recipient=$out/drill.pub
elif (( $# )); then exit 2
fi
exec 8>backups/lock
flock -w 60 8
tag=$(date -u +%F-%H%M%S)
test -s "$recipient"
test "$(df --output=avail -k / | tail -1)" -gt 5242880
config=$(docker inspect supabase-db -f '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Source}}{{end}}{{end}}')
[[ $config == /var/lib/docker/volumes/*/_data && -d $config ]]
# Не создаём открытых промежуточных файлов с паролями.
seal() { age -R "$recipient" -o "$out/$tag.$1.age.part"; }
docker exec supabase-db pg_dumpall -U supabase_admin --roles-only | seal roles
docker exec supabase-db pg_dump -U supabase_admin -d postgres --format=custom | seal db
dbfiles=(/opt/reliqua/docker/volumes/db/*.sql)
tar -C / -cf - opt/reliqua/docker/{.env,docker-compose.yml,volumes/{api,storage}} "${dbfiles[@]#/}" \
  "${config#/}" etc/nginx/sites-available/reliqua etc/systemd/system/reliqua.service \
  srv/reliqua/current/.env.local opt/reliqua/release | seal files
(
  cd "$out"
  for p in roles db files; do mv "$tag.$p.age.part" "$tag.$p.age"; done
  sha256sum "$tag".*.age > "$tag.sha256.part"
  sha256sum -c "$tag.sha256.part"
  mv "$tag.sha256.part" "$tag.sha256"
)
if [[ $out == backups ]]; then
  if [[ -x /opt/reliqua/offsite ]]; then /opt/reliqua/offsite "$tag"; fi
  find backups -type f -mtime +6 \( -name '????-??-??-??????.db.age' -o -name '????-??-??-??????.files.age' -o -name '????-??-??-??????.roles.age' -o -name '????-??-??-??????.sha256' \) -delete
fi
