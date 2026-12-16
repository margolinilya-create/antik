#!/bin/bash
# Серверная часть. stdin — git archive без .env и production-данных.
set -euo pipefail
umask 077
sha=${1:?commit}
[[ $sha =~ ^[0-9a-f]{40}$ ]]
cd /opt/reliqua
exec 8>publish.lock
flock -n 8
old=$(readlink -f /srv/reliqua/current)
[[ $old == /srv/reliqua/rel-* && -s $old/.env.local ]]
test "$(df --output=avail -k / | tail -1)" -gt 6291456
new=$(mktemp -d "/srv/reliqua/rel-${sha:0:12}.XXXXXX")
chown reliqua:reliqua "$new"
node=/opt/node-v22.24.0-linux-x64/bin
unit=reliqua-preview-${sha:0:12}
switched=0
cleanup() {
  result=$?
  trap - EXIT
  if [[ $switched == 1 ]]; then
    echo 'Rolling back to previous release' >&2
    ln -sfn "$old" /srv/reliqua/current.rollback
    mv -Tf /srv/reliqua/current.rollback /srv/reliqua/current
    systemctl restart reliqua
  fi
  systemctl stop "$unit" 2>/dev/null || true
  exit "$result"
}
trap cleanup EXIT
runuser -u reliqua -- tar --no-same-owner -xf - -C "$new"
runuser -u reliqua -- bash -se -- "$new" "$old" "$node" > "build-$sha.log" 2>&1 <<'BUILD'
set -euo pipefail
cd "$1"
export PATH="$3:$PATH"
test ! -e .env.local
sed -E '/^(VERCEL_ENV|RELIQUA_ENV)=/d' "$2/.env.local" > .env.local
printf '\nRELIQUA_ENV=production\n' >> .env.local
chmod 600 .env.local
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' .env.local
grep -qx 'NEXT_PUBLIC_SUPABASE_URL=https://reliqua.ru' .env.local
grep -q '^NEXT_PUBLIC_SUPABASE_ANON_KEY=.' .env.local
test "$(grep -c '^RELIQUA_INTAKE_KEY=' .env.local)" = 1
grep -Eq '^RELIQUA_INTAKE_KEY=[0-9a-f]{64}$' .env.local
if grep -Eq '^RELIQUA_INTAKE_KEY=1{64}$' .env.local; then exit 1; fi
corepack pnpm install --frozen-lockfile --prefer-offline
corepack pnpm build
node -e 'if(require("./.next/required-server-files.json").config.env.RELIQUA_BUILD_API!=="https://reliqua.ru") process.exit(1)'
if sed -n 's/^RELIQUA_INTAKE_KEY=//p' .env.local | grep -rFqf - .next/static .next/server/app; then exit 1; fi
if grep -rEq 'https://[a-z0-9-]+\.supabase\.co' .next/static .next/server/app; then exit 1; fi
BUILD
systemd-run --quiet --unit="$unit" --uid=reliqua --gid=reliqua --working-directory="$new" \
  -p NoNewPrivileges=yes -p RuntimeMaxSec=300 "$node/node" node_modules/next/dist/bin/next start -H 127.0.0.1 -p 13001
probe() {
  local base=http://127.0.0.1:$1
  curl -fsS --max-time 10 --retry 8 --retry-delay 1 --retry-connrefused "$base/" -o /dev/null 2>/dev/null || return 1
  "$node/node" - "$base" <<'PROBE'
const base = process.argv[2];
async function get(path, status=200) {
  const r = await fetch(new URL(path,base), {redirect:"manual",signal:AbortSignal.timeout(15000)});
  if(r.status !== status) throw Error(path+" HTTP "+r.status);
  return r;
}
(async () => {
  for (const p of ["/login", "/robots.txt", "/sitemap.xml", "/indexnow-key.txt"]) await get(p);
  const admin = await get("/admin",307);
  await get("/admin/security",307);
  await get("/login/verify",307);
  if (!admin.headers.get("location")?.includes("/login")) throw Error("admin");
  const catalog = await (await get("/catalog")).text();
  const link = catalog.match(/href="(\/item\/[a-zA-Z0-9_-]+)"/)?.[1];
  if (!link) throw Error("empty catalog");
  const item = await (await get(link)).text();
  const img = item.match(/\/media\/w\d+\/[a-zA-Z0-9_.\/-]+/)?.[0];
  const js = item.match(/\/_next\/static\/[a-zA-Z0-9_./%~-]+\.js/)?.[0];
  if(!img || !js || !item.includes('"Product"')) throw Error("item");
  const photo = await get(img);
  if(!photo.headers.get("content-type")?.startsWith("image/") || (await photo.arrayBuffer()).byteLength<100) throw Error("photo");
  await get(js);
  console.log("Site probe OK",base);
})().catch(err=>{console.error(err.message);process.exit(1)});
PROBE
}
probe 13001
systemctl stop "$unit"
ln -s "$new" /srv/reliqua/current.next
switched=1
mv -Tf /srv/reliqua/current.next /srv/reliqua/current
systemctl restart reliqua
probe 13000
/opt/reliqua/health
printf '%s\n' "$sha" > release.new
mv release.new release
switched=0
echo "Published $sha"
