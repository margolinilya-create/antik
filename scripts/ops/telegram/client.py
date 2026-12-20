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
DIAGNOSTICS = """set -eu
test "$(id -u)" = 0
test -s /opt/reliqua/release
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' /srv/reliqua/current/.env.local
timeout 12 /usr/bin/python3 -IB - <<'FIREWALL'
""" + (HERE / "firewall.py").read_text() + """
FIREWALL
timeout 55 runuser -u reliqua -- /usr/bin/python3 -IB - <<'NETWORK'
""" + (HERE / "network.py").read_text() + """
NETWORK
"""

# Все поля завершённого запуска читаем одним запросом к systemd.
TIMER = """set -eu
systemctl -q is-active reliqua-notifier.timer
systemctl -q is-enabled reliqua-notifier.timer
snapshot=$(systemctl show reliqua-notifier.service -p ActiveState -p ExecMainStatus -p Result -p ExecMainExitTimestampMonotonic)
if grep -qx 'ActiveState=activating' <<<"$snapshot"; then
    printf 'TIMER_RUNNING\\n'
    exit 0
fi
grep -qx 'ActiveState=inactive' <<<"$snapshot"
grep -qx 'ExecMainStatus=0' <<<"$snapshot"
grep -qx 'Result=success' <<<"$snapshot"
printf 'TIMER_ACTIVE\\nsuccess\\n'
sed -n 's/^ExecMainExitTimestampMonotonic=//p' <<<"$snapshot"
"""

STATUS = """set -eu
test "$(id -u)" = 0
test -s /opt/reliqua/release
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' /srv/reliqua/current/.env.local
for unit in reliqua nginx docker reliqua-health.timer; do systemctl -q is-active "$unit"; done
if systemctl -q is-active reliqua-notifier.timer; then
    /bin/bash /opt/reliqua-notifier/dispatch.sh --probe >/dev/null
""" + TIMER + """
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
timeout 50 runuser -u reliqua -- /usr/bin/python3 -IB - <<'PROBE'
import sqlite3, sys
assert sys.version_info >= (3, 9)
""" + (HERE / "probe.py").read_text() + """
PROBE
"""

NETWORK = {
    "DNS": "Сервер не смог определить адрес api.telegram.org.",
    "TCP": "Сервер не смог подключиться к api.telegram.org на порту 443. Проверьте IPv4 и IPv6 через --diagnose.",
    "TCP_TIMEOUT": "Сервер не дождался соединения с api.telegram.org на порту 443.",
    "CERT": "Сервер не подтвердил сертификат api.telegram.org. Проверьте часы и доверенные сертификаты VPS.",
    "TLS": "Сервер подключился к порту 443, но согласование TLS завершилось ошибкой.",
    "TLS_TIMEOUT": "Соединение установлено, но Telegram не завершил согласование TLS вовремя.",
    "HTTP": "Соединение TLS установлено, но ответ Telegram прочитать не удалось.",
    "HTTP_TIMEOUT": "Соединение TLS установлено, но сервер не дождался ответа Telegram.",
    "TIMEOUT": "Истекло время проверки соединения с Telegram.",
    "ENV": "На сервере не удалось подготовить проверку TLS.",
}


def network_error(lines):
    if len(lines) == 2:
        code = lines[1].decode("ascii", "replace")
        if code in {"TELEGRAM_" + reason for reason in NETWORK} or re.fullmatch(r"TELEGRAM_HTTP_[1-5][0-9]{2}", code):
            return code
    return "TELEGRAM"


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


def diagnose():
    """В журнал допускаются только известные метки. Адреса и правила не выводим."""
    print("Проверяю исходящие соединения на REG.RU. Токен не нужен.", flush=True)
    r = subprocess.run(ssh_args()+["bash -se"], input=DIAGNOSTICS.encode(), capture_output=True, timeout=85)
    if r.returncode:
        return "SSH" if r.returncode == 255 else "CHECK"
    lines = r.stdout.decode("ascii").splitlines()
    network = runpy.run_path(str(HERE / "network.py"))
    labels = ["iptables OUTPUT", "ip6tables OUTPUT", "IPv6 CONFIG"]
    labels.extend(f"{host} {version}" for host in network["HOSTS"] for version in network["FAMILIES"])
    allowed = {"OK", "DNS", "NO_ADDRESS", "NON_PUBLIC", "CERT"}
    allowed.update(f"{stage}_{err}" for stage in ("TCP", "TLS") for err in (*network["ERRORS"].values(), "ERROR"))
    if len(lines) != len(labels):
        return "CHECK"
    for i, (line, label) in enumerate(zip(lines, labels)):
        name, _, result = line.rpartition(" ")
        if name != label:
            return "CHECK"
        if i < 2:
            if result not in ("ACCEPT_NO_DROP_FOUND", "DEFAULT_DROP", "POSSIBLE_DROP", "REVIEW", "UNKNOWN"):
                return "CHECK"
        elif label == "IPv6 CONFIG":
            if result not in ("DEFAULT_ROUTE", "NO_GLOBAL_ADDRESS", "NO_DEFAULT_ROUTE", "UNAVAILABLE", "UNKNOWN"):
                return "CHECK"
        elif len(result.split("/")) > 2 or not set(result.split("/")) <= allowed:
            return "CHECK"
    print("\n".join(lines))
    return "DIAGNOSED"


def status(poll=False):
    # При ожидании нового запуска повторно не обращаемся к Telegram и к базе.
    script = TIMER if poll else with_control(STATUS)
    r = subprocess.run(ssh_args()+["bash -se"], input=script.encode(), capture_output=True, timeout=20 if poll else 90)
    lines = r.stdout.splitlines()
    if not poll and r.returncode in (32, 124) and lines[:1] == [b"DB_OK"]:
        return ("TELEGRAM_TIMEOUT" if r.returncode == 124 else network_error(lines)), None
    if r.returncode:
        return {255: "SSH", 31: "DUPLICATE"}.get(r.returncode, "CHECK"), None
    if not poll and lines == [b"DB_OK", b"TELEGRAM_OK"]:
        return "READY", None
    if lines == [b"TIMER_RUNNING"]:
        return "RUNNING", None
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


def two_completed_runs(stage, stamp):
    # Можем попасть в середину запуска. Службе даётся до 110 с на завершение.
    for _ in range(12):
        if stage != "RUNNING":
            break
        time.sleep(10)
        stage, stamp = status(poll=True)
    if stage != "ACTIVE" or stamp is None:
        return False
    # Следующий запуск начинается через 60 с после окончания предыдущего.
    for _ in range(18):
        time.sleep(10)
        state, new_stamp = status(poll=True)
        if state == "RUNNING":
            continue
        if state != "ACTIVE" or new_stamp is None or new_stamp < stamp:
            return False
        if new_stamp > stamp:
            return True
    return False


def main(args):
    if args == ["--diagnose"]:
        return diagnose()
    if args not in (["--check"], ["--install"]):
        print("Для проверки сети используйте --diagnose, для проверки службы --check, для установки --install.")
        return "CHECK"
    print("Проверяю службы RELIQUA и подключение к Telegram…", flush=True)
    stage, stamp = status()
    if stage in ("ACTIVE", "RUNNING"):
        print("Таймер уже включён. Проверяю два завершённых запуска…", flush=True)
        return "ACTIVE" if two_completed_runs(stage, stamp) else "CHECK"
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
    return "VERIFIED" if two_completed_runs(*status(poll=True)) else "CHECK"


MESSAGES = {
    "DIAGNOSED": "Проверка сети завершена. Настройки сервера не менялись.",
    "SSH": "Нет соединения по SSH. Проверьте доступ к VPS с этого Mac.",
    "READY": "VPS, Telegram и контрольная запись доступны. Установка не запускалась.",
    "TELEGRAM": "Сервер доступен, но Telegram не отвечает. Установка не запускалась.",
    "DUPLICATE": "На сайте уже есть настройки Telegram. Проверьте дублирующую отправку.",
    "PAIR": "Не удалось подтвердить бота и личный чат. Установка не запускалась.",
    "ACTIVE": "Таймер включён. Два запуска прошли успешно. Контрольное сообщение повторно не отправлялось.",
    "VERIFIED": "Служба работает. Telegram принял проверку, таймер повторно запустил проверку очереди.",
    "CHECK": "Не удалось подтвердить работу. Оставьте резервные уведомления на Mac.",
}


def entry(args):
    try:
        result = main(args)
    except (Exception, KeyboardInterrupt):
        result = "CHECK"
    reason = result.removeprefix("TELEGRAM_")
    if reason in NETWORK:
        print(NETWORK[reason], "Установка не запускалась.")
    elif re.fullmatch(r"TELEGRAM_HTTP_[1-5][0-9]{2}", result):
        print(f"api.telegram.org ответил HTTP {result[-3:]}. Установка не запускалась.")
    else:
        print(MESSAGES.get(result, "Установка не подтверждена. Этап " + result))
    return result


if __name__ == "__main__":
    sys.exit(0 if entry(sys.argv[1:]) in ("VERIFIED", "READY", "ACTIVE", "DIAGNOSED") else 1)
