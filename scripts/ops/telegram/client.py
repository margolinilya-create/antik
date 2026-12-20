#!/usr/bin/python3 -I
"""Вручную с доверенного Mac. Секреты передаются на свой сервер только по stdin SSH."""
from datetime import date
import getpass
import json
import os
from pathlib import Path
import re
import runpy
import secrets
import shlex
import subprocess
import sys
import time
import warnings

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
FILES = ("worker.py", "dispatch.sh", "reliqua-notifier.service", "reliqua-notifier.timer")
TELEGRAM = runpy.run_path(str(HERE / "worker.py"))
# Фиксированный запрос состояния. Установщик выполняет более строгие проверки перед записью.
STATUS = """set -eu
test "$(id -u)" = 0
test -s /opt/reliqua/release
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' /srv/reliqua/current/.env.local
for unit in reliqua nginx docker reliqua-health.timer; do systemctl -q is-active "$unit"; done
if systemctl -q is-active reliqua-notifier.timer; then
    systemctl -q is-enabled reliqua-notifier.timer
    /bin/bash /opt/reliqua-notifier/dispatch.sh --probe >/dev/null
    test "$(systemctl show reliqua-notifier.service -p ActiveState --value)" = inactive
    test "$(systemctl show reliqua-notifier.service -p ExecMainStatus --value)" = 0
    printf 'TIMER_ACTIVE\\n'
    systemctl show reliqua-notifier.service -p Result --value
    systemctl show reliqua-notifier.service -p ExecMainExitTimestampMonotonic --value
    exit 0
fi
test ! -e /etc/reliqua-notifier
test ! -e /opt/reliqua-notifier
test ! -e /etc/systemd/system/reliqua-notifier.service
test ! -e /etc/systemd/system/reliqua-notifier.timer
if grep -Eq '^TELEGRAM_(BOT_TOKEN|CHAT_ID)=.+' /srv/reliqua/current/.env.local; then exit 31; fi
timeout 15 docker exec -i supabase-db psql -X -qAt -U supabase_admin -d postgres -v ON_ERROR_STOP=1 <<'SQL'
BEGIN READ ONLY;
SET LOCAL statement_timeout = '4s';
SELECT 'DB_OK' FROM public.inquiries WHERE inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
  AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__' AND id IS NOT NULL;
COMMIT;
SQL
runuser -u reliqua -- /usr/bin/python3 -I - <<'PROBE'
import http.client, ssl, sqlite3, sys
assert sys.version_info >= (3, 9)
try:
    c = http.client.HTTPSConnection('api.telegram.org', timeout=9, context=ssl.create_default_context())
    c.request('GET', '/')
    if c.getresponse().status not in (200, 301, 302, 307, 308):
        raise ValueError()
    print('TELEGRAM_OK')
except Exception:
    sys.exit(32)
PROBE
"""


def site_settings():
    local = json.loads((PROJECT/"artifacts/private/telegram-server.json").read_text())
    if (not re.fullmatch(r"[a-zA-Z0-9_]{2,29}bot", local["bot"], re.I)
            or type(local["control_number"]) is not int or not 1 <= local["control_number"] < 2**63
            or date.fromisoformat(local["control_msk"]).isoformat() != local["control_msk"]):
        raise ValueError()
    return local


def with_control(text):
    local = site_settings()
    return text.replace("__CONTROL_NO__", str(local["control_number"])).replace("__CONTROL_DAY__", local["control_msk"])


def ssh_args():
    # Из памятки читаются только три значения. Её содержимое не исполняется.
    info = {}
    for line in (PROJECT / ".codex/runtime/DEPLOY.local.md").read_text().splitlines():
        if line.startswith("export RELIQUA_"):
            key, value = shlex.split(line)[1].split("=", 1)
            info[key] = value.replace("$HOME", str(Path.home()))
    host = info["RELIQUA_TARGET"]
    paths = [Path(info[k]) for k in ("RELIQUA_IDENTITY", "RELIQUA_HOSTS")]
    if not re.fullmatch(r'root@[A-Za-z0-9.-]+', host) or not all(
            p.is_file() and p.resolve().parent == Path.home()/".ssh" for p in paths):
        raise ValueError()
    return ["/usr/bin/ssh", "-F", "/dev/null", "-T", "-o", "ConnectTimeout=9", "-o", "BatchMode=yes",
            "-o", "IdentitiesOnly=yes", "-o", "StrictHostKeyChecking=yes", "-o", "GlobalKnownHostsFile=/dev/null",
            "-o", "UserKnownHostsFile="+str(paths[1]), "-o", "ForwardAgent=no", "-o", "ClearAllForwardings=yes",
            "-i", str(paths[0]), host]


def paired(entries, code, since, now):
    ids = set()
    for entry in entries:
        msg = entry.get("message") or {}
        chat, sender = msg.get("chat") or {}, msg.get("from") or {}
        cid, stamp = chat.get("id"), msg.get("date")
        if (msg.get("text") == code and chat.get("type") == "private"
                and type(cid) is int and cid > 0 and sender.get("id") == cid
                and sender.get("is_bot") is False and type(stamp) is int and since-10 <= stamp <= now+10
                and now-stamp <= 300 and not any(k.startswith("forward_") for k in msg)
                and not any(k in msg for k in ("edit_date", "via_bot", "sender_chat", "is_automatic_forward"))):
            ids.add(cid)
    return ids.pop() if len(ids) == 1 else None


def credentials():
    if not sys.stdin.isatty() or not sys.stderr.isatty():
        raise ValueError()
    bot = site_settings()["bot"]
    print(f"Откройте @BotFather и скопируйте действующий токен @{bot}.")
    print("Токен будет сохранён только на проверенном сервере RELIQUA.")
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        token = getpass.getpass("Вставьте токен и нажмите Enter. Ввод скрыт. ").strip()
    TELEGRAM["probe"](token, bot)
    code = "RELIQUA " + secrets.token_hex(12)
    start = int(time.time())
    print(f"Отправьте следующую строку в личный чат @{bot} в течение 5 минут.")
    print(code, flush=True)
    while time.time() < start + 300:
        updates = TELEGRAM["api"](token, "getUpdates", {"limit": 100, "timeout": 0})
        chat = paired(updates, code, start, int(time.time()))
        if chat and time.time() < start + 300:
            return {"token": token, "chat": chat, "bot": bot}
        if len(updates) == 100:
            raise RuntimeError()
        time.sleep(3)
    raise TimeoutError()


def status():
    r = subprocess.run(ssh_args()+["bash -se"], input=with_control(STATUS).encode(), capture_output=True, timeout=45)
    if r.returncode:
        return {255: "SSH", 31: "DUPLICATE", 32: "TELEGRAM"}.get(r.returncode, "CHECK"), None
    lines = r.stdout.splitlines()
    if lines == [b"DB_OK", b"TELEGRAM_OK"]:
        return "READY", None
    if len(lines) == 3 and lines[:2] == [b"TIMER_ACTIVE", b"success"] and lines[2].isdigit() and int(lines[2]) > 0:
        return "ACTIVE", int(lines[2])
    return "CHECK", None


def upload(config):
    files = {f: (HERE/f).read_text() for f in FILES}
    files["dispatch.sh"] = with_control(files["dispatch.sh"])
    script = "/usr/bin/python3 -I -B -c " + shlex.quote((HERE/"install.py").read_text())
    r = subprocess.run(ssh_args()+[script], capture_output=True, timeout=330,
                       input=json.dumps({"files": files, "config": config}).encode())
    if r.returncode == 0 and r.stdout.splitlines() == [b"TEST_ACCEPTED", b"TIMER_ACTIVE"]:
        return "STARTED"
    for stage in ("TARGET", "ACCOUNT", "FILES", "SYSTEMD", "TELEGRAM", "TEST", "START", "TIMER", "PACKAGE"):
        if ("FAILED_"+stage).encode() in r.stdout.splitlines():
            return "FAILED_"+stage
    return "CHECK"


def main(args):
    if args not in (["--check"], ["--install"]):
        print("Запустите с --check для диагностики или --install для установки.")
        return "CHECK"
    print("Проверяю службы RELIQUA и подключение к Telegram…", flush=True)
    stage, _ = status()
    if args == ["--check"] or stage != "READY":
        return stage
    print("Связь есть. После привязки установлю службу, проверю доставку и включу таймер.")
    try:
        config = credentials()
    except Exception:
        return "PAIR"
    print("Получатель подтверждён. Устанавливаю службу…", flush=True)
    result = upload(config)
    if result != "STARTED":
        return result
    print("Telegram принял контрольное сообщение с сервера. Проверяю повторный запуск…", flush=True)
    first, stamp = status()
    if first != "ACTIVE":
        return "CHECK"
    for _ in range(10):
        time.sleep(10)
        state, new_stamp = status()
        if state == "ACTIVE" and new_stamp > stamp:
            return "VERIFIED"
    return "CHECK"


MESSAGES = {
    "SSH": "Нет соединения по SSH. Проверьте доступ к VPS с этого Mac.",
    "READY": "VPS, Telegram и контрольная запись доступны. Установка не запускалась.",
    "TELEGRAM": "Сервер доступен, но Telegram не отвечает. Установка не запускалась.",
    "DUPLICATE": "На сайте уже есть настройки Telegram. Проверьте дублирующую отправку.",
    "PAIR": "Не удалось подтвердить бота и личный чат. Установка не запускалась.",
    "ACTIVE": "Таймер уже включён. Последний запуск прошёл успешно.",
    "VERIFIED": "Служба работает. Telegram принял проверку, таймер повторно запустил проверку очереди.",
    "CHECK": "Не удалось подтвердить работу. Оставьте резервные уведомления на Mac.",
}


def entry(args):
    try:
        result = main(args)
    except (Exception, KeyboardInterrupt):
        result = "CHECK"
    print(MESSAGES.get(result, "Установка не подтверждена. Этап " + result))
    return result


if __name__ == "__main__":
    sys.exit(0 if entry(sys.argv[1:]) in ("VERIFIED", "READY", "ACTIVE") else 1)
