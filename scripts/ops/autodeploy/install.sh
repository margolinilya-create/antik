#!/bin/bash
set -euo pipefail
umask 077
[[ $EUID == 0 && $1 =~ ^[0-9a-f]{40}$ ]]
for tool in git python3 systemctl flock runuser; do command -v "$tool" >/dev/null; done
test -x /opt/reliqua/health
test -s /srv/reliqua/current/.env.local
systemctl is-active --quiet reliqua
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' /srv/reliqua/current/.env.local
d=/opt/reliqua/autodeploy
src=scripts/ops/autodeploy
unit=reliqua-autodeploy
exec 9>/opt/reliqua/autodeploy-install.lock
flock -n 9
if systemctl is-active --quiet "$unit.timer"; then
  test "$(cat "$d/baseline")" = "$1"
  echo "Timer already active"
  cat /opt/reliqua/release
  exit 0
fi
install -d -m 700 "$d"
exec 8>"$d/poll.lock"
flock -n 8
git init -q --bare "$d/repo.git"
test "$(git hash-object scripts/ops/release.sh)" = a8023f32bdbf487a5cd7c0aa60d8d49ec68e0b42
sed -e '/^flock -n 8$/a\
test "$(cat release)" = "$2"
' -e '/^probe 13001$/a\
/usr/bin/python3 -IB /opt/reliqua/autodeploy/poll.py --confirm "$3" "$1"
' scripts/ops/release.sh > "$d/release.sh"
bash -n "$d/release.sh"
grep -q -- '--confirm' "$d/release.sh"
grep -q 'cat release' "$d/release.sh"
install -m 600 "$src/poll.py" "$d/poll.py"
echo "$1" > "$d/baseline"
flock -u 8
/usr/bin/python3 -IB "$d/poll.py" --check
for ext in service timer; do
  install -m 644 "$src/$unit.$ext" "/etc/systemd/system/$unit.$ext"
done
systemctl daemon-reload
systemctl enable --now "$unit.timer"
systemctl start "$unit.service" || { journalctl -u "$unit.service" -n 12 --no-pager; exit 1; }
systemctl is-active "$unit.timer"
cat /opt/reliqua/release
