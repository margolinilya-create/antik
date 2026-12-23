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


def mail_unit(text):
    return text.replace("reliqua-notifier", "reliqua-mail").replace("reliqua-notify", "reliqua-mail")


SERVICE_STATUS = """set -eu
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
"""
CONTROL = """timeout 15 docker exec -i supabase-db psql -X -qAt -U supabase_admin -d postgres -v ON_ERROR_STOP=1 <<'SQL'
BEGIN READ ONLY;
SET LOCAL statement_timeout = '4s';
SELECT 'DB_OK' FROM public.inquiries WHERE inquiry_no = __CONTROL_NO__ AND type::text = 'reserve'
  AND (created_at AT TIME ZONE 'Europe/Moscow')::date = DATE '__CONTROL_DAY__' AND id IS NOT NULL;
COMMIT;
SQL
"""
MAIL_STATUS = mail_unit(SERVICE_STATUS) + CONTROL + 'echo MAIL_READY\n'
STATUS = SERVICE_STATUS + """if grep -Eq '^TELEGRAM_(BOT_TOKEN|CHAT_ID)=.+' /srv/reliqua/current/.env.local; then exit 31; fi
""" + CONTROL + """timeout 50 runuser -u reliqua -- /usr/bin/python3 -IB - <<'PROBE'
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


def site_settings(*, mail=False):
    folder = PROJECT/"artifacts/private"
    # Параметры известной контрольной записи общие, имя бота почте не требуется.
    path = folder / "inquiry-control.json"
    if not mail or not path.is_file():
        path = folder / "telegram-server.json"
    local = json.loads(path.read_text())
    if not mail and not re.fullmatch(r"[a-zA-Z0-9_]{2,29}bot", local["bot"], re.I):
        raise ValueError()
    if (type(local["control_number"]) is not int or not 1 <= local["control_number"] < 2**63
            or date.fromisoformat(local["control_msk"]).isoformat() != local["control_msk"]):
        raise ValueError()
    return local


def with_control(text, *, mail=False):
    local = site_settings(mail=mail)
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


def status(poll=False, *, mail=False):
    # При ожидании нового запуска повторно не обращаемся к Telegram и к базе.
    if poll:
        script = mail_unit(TIMER) if mail else TIMER
    else:
        script = with_control(MAIL_STATUS if mail else STATUS, mail=mail)
    r = subprocess.run(ssh_args()+["bash -se"], input=script.encode(), capture_output=True, timeout=20 if poll else 90)
    lines = r.stdout.splitlines()
    if not poll and not mail and r.returncode in (32, 124) and lines[:1] == [b"DB_OK"]:
        return ("TELEGRAM_TIMEOUT" if r.returncode == 124 else network_error(lines)), None
    if r.returncode:
        return {255: "SSH", 31: "DUPLICATE"}.get(r.returncode, "CHECK"), None
    if not poll and lines == [b"DB_OK", b"MAIL_READY" if mail else b"TELEGRAM_OK"]:
        return "READY", None
    if lines == [b"TIMER_RUNNING"]:
        return "RUNNING", None
    if len(lines) == 3 and lines[:2] == [b"TIMER_ACTIVE", b"success"] and lines[2].isdigit() and int(lines[2]) > 0:
        return "ACTIVE", int(lines[2])
    return "CHECK", None


def service_files(*, mail=False):
    files = {f: (HERE/f).read_text() for f in FILES}
    if mail:
        # У почты своя выборка. В Telegram по-прежнему уходят только тип и ссылка.
        files = {mail_unit(name): (body if name.endswith(".py") else mail_unit(body))
                 for name, body in files.items()}
        files["dispatch.sh"] = (HERE/"mail_dispatch.sh").read_text()
        service = "reliqua-mail.service"
        files[service] = files[service].replace("Telegram inquiry", "Email inquiry")
        for name in ("mail_worker.py", "mail_transport.py"):
            files[name] = (HERE/name).read_text()
    files["dispatch.sh"] = with_control(files["dispatch.sh"], mail=mail)
    return files


def upload(config, *, mail=False):
    files = service_files(mail=mail)
    script = "/usr/bin/python3 -I -B -c " + shlex.quote((HERE/"install.py").read_text())
    if mail:
        runpy.run_path(str(HERE/"mail_transport.py"))["validate_mail"](config)
        script += " --mail"
    r = subprocess.run(ssh_args()+[script], capture_output=True, timeout=330,
                       input=json.dumps({"files": files, "config": config}).encode())
    if r.returncode == 0 and r.stdout.splitlines() == [b"TEST_ACCEPTED", b"TIMER_ACTIVE"]:
        return "STARTED"
    for stage in ("TARGET", "ACCOUNT", "FILES", "SYSTEMD", "TELEGRAM", "MAIL", "TEST", "START", "TIMER", "PACKAGE"):
        if ("FAILED_"+stage).encode() in r.stdout.splitlines():
            return "FAILED_"+stage
    return "CHECK"


def two_completed_runs(stage, stamp, *, mail=False):
    def poll():
        return status(poll=True, mail=True) if mail else status(poll=True)

    # Можем попасть в середину запуска. Службе даётся до 110 с на завершение.
    for _ in range(12):
        if stage != "RUNNING":
            break
        time.sleep(10)
        stage, stamp = poll()
    if stage != "ACTIVE" or stamp is None:
        return False
    # Следующий запуск начинается через 60 с после окончания предыдущего.
    for _ in range(18):
        time.sleep(10)
        state, new_stamp = poll()
        if state == "RUNNING":
            continue
        if state != "ACTIVE" or new_stamp is None or new_stamp < stamp:
            return False
        if new_stamp > stamp:
            return True
    return False


def confirm_recipient(config):
    """До установки на VPS отправляем только код. Рабочие заявки не читаем."""
    transport = HERE / "mail_transport.py"
    runpy.run_path(str(transport))["validate_mail"](config)
    if not sys.stdin.isatty() or not sys.stderr.isatty():
        return "UNCONFIRMED"
    # Код и настройки передаются только в stdin. Изолированная служба временная.
    send = transport.read_text() + """
import json, sys
try:
    config, proof = json.load(sys.stdin)
    confirm_mail(config, proof)
    print("SENT")
except Exception:
    sys.exit(1)
"""
    script = """set -eu
test "$(id -u)" = 0
test -s /opt/reliqua/release
grep -qx 'NEXT_PUBLIC_SITE_URL=https://reliqua.ru' /srv/reliqua/current/.env.local
exec systemd-run --quiet --pipe --wait --collect -p DynamicUser=yes -p ProtectHome=yes \\
    -p RuntimeMaxSec=60 -p LimitCORE=0 /usr/bin/python3 -IB -c """ + shlex.quote(send)
    code = "%06d" % secrets.randbelow(1000000)
    started = time.monotonic()
    result = subprocess.run(ssh_args()+[script], input=json.dumps([config, code]).encode(),
                            capture_output=True, timeout=85)
    if result.returncode or result.stdout.splitlines() != [b"SENT"]:
        return "SSH" if result.returncode == 255 else "FAILED_MAIL"
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        value = getpass.getpass("Введите 6 цифр из письма «RELIQUA · Подтверждение почты» на этом Mac: ").strip()
    if time.monotonic() - started > 600 or not value.isascii() or not secrets.compare_digest(value, code):
        return "UNCONFIRMED"
    return "CONFIRMED"


def install_mail(config=None):
    """Без параметров только проверяет, без повторного контрольного письма."""
    stage, stamp = status(mail=True)
    if stage in ("ACTIVE", "RUNNING"):
        if not two_completed_runs(stage, stamp, mail=True):
            return "CHECK"
        return "EXISTING" if config is not None else "ACTIVE"
    if stage != "READY" or config is None:
        return stage
    result = confirm_recipient(config)
    if result != "CONFIRMED":
        return result
    result = upload(config, mail=True)
    if result != "STARTED":
        return result
    print("SMTP принял контрольное письмо. Проверяю повторный запуск…", flush=True)
    return "VERIFIED" if two_completed_runs(*status(poll=True, mail=True), mail=True) else "CHECK"


def mail_entry(args):
    try:
        if args == ["--check-mail"]:
            result = install_mail()
        elif args in (["--install-mail"], ["--install-direct"]):
            address = input("Получатель уведомлений: ").strip()
            if args == ["--install-direct"]:
                config = {"recipient": address, "sender": "notify@alerts.reliqua.ru", "mode": "direct"}
            else:
                sender = input("Служебный ящик на REG.RU: ").strip()
                with warnings.catch_warnings():
                    warnings.simplefilter("error", getpass.GetPassWarning)
                    password = getpass.getpass("Пароль служебного ящика: ")
                config = {"recipient": address, "sender": sender, "password": password}
            result = install_mail(config)
        else:
            return "CHECK"
    except (Exception, KeyboardInterrupt):
        result = "CHECK"
    print({
        "SSH": "Нет соединения по SSH.",
        "EXISTING": "Уже запущенная почтовая служба прошла две проверки. Введённые настройки не применялись.",
        "ACTIVE": "Почтовый таймер включён. Подтверждены два завершённых запуска.",
        "VERIFIED": "Почтовый таймер работает. Проверьте получение письма в ящике.",
        "READY": "VPS и контрольная запись доступны. Почтовая служба ещё не установлена.",
        "UNCONFIRMED": "Получатель не подтверждён. Установка не запускалась.",
        "FAILED_MAIL": "Проверка SMTP не прошла. Таймер не включён.",
        "FAILED_TEST": "SMTP не подтвердил контрольное письмо. Таймер не включён.",
    }.get(result, "Работа почты не подтверждена. Этап " + result))
    return result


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
    if args in (["--check-mail"], ["--install-mail"], ["--install-direct"]):
        return mail_entry(args)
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
