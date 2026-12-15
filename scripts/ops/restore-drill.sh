#!/bin/bash
# Только репетиция. Новая копия создаётся в памяти, закрытый ключ владельца не нужен.
set -euo pipefail
umask 077
cd /opt/reliqua
tmp=$(mktemp -d /dev/shm/reliqua-drill.XXXXXXXX)
container=""
cleanup() {
  if [[ -n $container ]]; then docker stop -t 3 "$container" >/dev/null || true; fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
age-keygen -o "$tmp/key" 2>/dev/null
age-keygen -y "$tmp/key" > "$tmp/drill.pub"
bash "${1:-/opt/reliqua/nightly}" --drill "$tmp"
decrypt() { age -d -i "$tmp/key" "$tmp"/*."$1".age; }
decrypt files | tar -xf - -C "$tmp" --no-same-owner
test -s "$tmp/srv/reliqua/current/.env.local"
test -s "$tmp/opt/reliqua/docker/.env"
test -s "$tmp/opt/reliqua/docker/volumes/api/envoy/envoy.yaml"
storage=opt/reliqua/docker/volumes/storage
manifest() { (cd "$1" && find . -type f -print0 | sort -z | xargs -0 sha256sum); }
manifest "/$storage" > "$tmp/live"
manifest "$tmp/$storage" > "$tmp/restored"
cmp -s "$tmp/live" "$tmp/restored"
echo "Storage identical files: $(wc -l < "$tmp/live")"
container=$(docker run --rm -d --network none --user postgres --cpus=0.8 --memory=1g \
  --tmpfs /scratch:rw,mode=0700,uid=100,gid=101,size=600m --entrypoint sleep \
  "$(docker inspect supabase-db -f '{{.Image}}')" 900)
copydb() { docker exec -i "$container" "$@"; }
copydb initdb -D /scratch/db --no-locale -E UTF8 -U supabase_admin --auth-local=trust --auth-host=reject >/dev/null
copydb pg_ctl -D /scratch/db -l /scratch/log -o "-c listen_addresses='' -k /tmp -c shared_preload_libraries=pg_stat_statements,pg_net,supabase_vault" -w start
sql() { copydb psql -X -v ON_ERROR_STOP=1 -U supabase_admin -h /tmp -d postgres -qAt "$@"; }
decrypt roles | sed '/^CREATE ROLE supabase_admin;$/d' | sql > /dev/null
decrypt db | copydb pg_restore -e -h /tmp -U supabase_admin -d postgres
counts="select (select count(*) from public.items),(select count(*) from public.inquiries),(select count(*) from auth.users where encrypted_password is not null),(select count(*) from storage.objects),(select count(*) from pg_policies),(select count(*) from pg_event_trigger),(select count(*) from public.profiles where role='owner');"
expected=$(docker exec supabase-db psql -X -U supabase_admin -d postgres -Atc "$counts")
actual=$(sql -c "$counts")
echo "items|inquiries|auth|objects|policies|events|owners: $actual"
test "$expected" = "$actual"
test "$(sql -c "select nextval('public.inquiries_inquiry_no_seq') > coalesce(max(inquiry_no),0) from public.inquiries")" = t
test "$(sql -c 'set role anon; select count(*) from public.inquiries')" = 0
test "$(sql -c "select set_config('request.jwt.claim.sub',(select id::text from public.profiles where role='owner' limit 1),false);set role authenticated; select count(*) from public.inquiries" | tail -1)" = "$(sql -c 'select count(*) from public.inquiries')"
echo 'RESTORE OK'
