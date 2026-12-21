"""Однократная установка по проверенному SSH. Пакет с настройками приходит по stdin."""
import contextlib
import fcntl
import grp
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import subprocess
import sys
import time

MAIL = sys.argv[1:] == ["--mail"]
NAME = "reliqua-mail" if MAIL else "reliqua-notifier"
ACCOUNT = "reliqua-mail" if MAIL else "reliqua-notify"
OPT = Path("/opt") / NAME
ETC = Path("/etc") / NAME
STATE = Path("/var/lib") / NAME
UNITS = Path("/etc/systemd/system")
SERVICE = NAME + ".service"
TIMER = NAME + ".timer"
FILES = {"dispatch.sh": OPT, "worker.py": OPT, SERVICE: UNITS, TIMER: UNITS}
if MAIL:
    FILES.update({"mail_worker.py": OPT, "mail_transport.py": OPT})
CONFIG = ETC / ("mail.json" if MAIL else "bot.json")


def cmd(*args, timeout=30):
    return subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True,
                          timeout=timeout, check=True).stdout.strip()


def check_target():
    if os.getuid() != 0 or sys.version_info < (3, 9):
        raise ValueError()
    for exe in ("docker", "timeout", "systemctl", "setpriv", "useradd", "systemd-analyze"):
        if not shutil.which(exe):
            raise ValueError()
    app = Path("/srv/reliqua/current/.env.local").read_text().splitlines()
    if "NEXT_PUBLIC_SITE_URL=https://reliqua.ru" not in app or not Path("/opt/reliqua/release").is_file():
        raise ValueError()
    if not MAIL and any(re.match(r"^\s*(?:export\s+)?TELEGRAM_(BOT_TOKEN|CHAT_ID)\s*=\s*\S", x) for x in app):
        raise ValueError()
    for unit in ("docker", "nginx", "reliqua", "reliqua-health.timer"):
        cmd("systemctl", "is-active", "--quiet", unit)
    # Не заменяем существующие службы и их дополнительные настройки.
    for path in [OPT, ETC, STATE, UNITS / SERVICE, UNITS / TIMER]:
        if os.path.lexists(path):
            raise FileExistsError()
    for unit in (SERVICE, TIMER):
        props = subprocess.run(["systemctl", "show", unit, "-p", "LoadState", "-p", "DropInPaths"],
                               stdin=subprocess.DEVNULL, capture_output=True, timeout=15)
        if (props.returncode not in (0, 4) or b"LoadState=not-found" not in props.stdout.splitlines()
                or any(x.startswith(b"DropInPaths=") and x != b"DropInPaths=" for x in props.stdout.splitlines())):
            raise FileExistsError()


def decode(payload):
    bundle = json.loads(payload)
    config, files = bundle["config"], bundle["files"]
    if set(files) != set(FILES) or not all(isinstance(s, str) and s.strip() for s in files.values()):
        raise ValueError()
    if MAIL:
        # Почтовый процесс дополнительно проверит формат перед сетевым запросом.
        if (type(config) is not dict or set(config) not in (
                {"sender", "recipient", "password"}, {"sender", "recipient", "mode"})
                or not all(type(v) is str and v.strip() for v in config.values())):
            raise ValueError()
    elif (set(config) != {"token", "chat", "bot"}
            or not re.fullmatch(r"[a-zA-Z0-9_]{2,29}bot", config["bot"], re.I) or not isinstance(config["token"], str)
            or not re.fullmatch(r"[0-9]{5,15}:[A-Za-z0-9_-]{25,100}", config["token"])
            or type(config["chat"]) is not int or config["chat"] <= 0):
        raise ValueError()
    return config, files


def account():
    try:
        user = pwd.getpwnam(ACCOUNT)
    except KeyError:
        cmd("useradd", "--system", "--user-group", "--no-create-home", "--home-dir", "/nonexistent",
            "--shell", "/usr/sbin/nologin", ACCOUNT)
        user = pwd.getpwnam(ACCOUNT)
    gid = grp.getgrnam(ACCOUNT).gr_gid
    if (not user.pw_uid or not gid or user.pw_gid != gid or user.pw_shell != "/usr/sbin/nologin"
            or user.pw_dir != "/nonexistent" or set(os.getgrouplist(ACCOUNT, gid)) != {gid}
            or set(grp.getgrgid(gid).gr_mem) - {ACCOUNT}):
        raise ValueError()
    return user.pw_uid, gid


def create(path, body, mode, gid=0):
    with path.open("x", encoding="utf-8") as f:
        f.write(body)
        f.flush()
        os.fchown(f.fileno(), 0, gid)
        os.fchmod(f.fileno(), mode)
        os.fsync(f.fileno())


def service_ok():
    cmd("systemctl", "is-enabled", "--quiet", TIMER)
    cmd("systemctl", "is-active", "--quiet", TIMER)
    if cmd("systemctl", "show", SERVICE, "-p", "Result", "--value") != b"success":
        raise RuntimeError()
    if cmd("systemctl", "show", SERVICE, "-p", "ExecMainExitTimestampMonotonic", "--value") in (b"", b"0"):
        raise RuntimeError()


def install(config, files):
    stage = "TARGET"
    touched = []
    activated = False
    try:
        check_target()
        stage = "ACCOUNT"
        uid, gid = account()
        stage = "FILES"
        for path, owner, group, mode in ((OPT, 0, 0, 0o755), (ETC, 0, gid, 0o750), (STATE, uid, gid, 0o700)):
            path.mkdir(mode=0o700)
            touched.append(path)
            os.chown(path, owner, group)
            path.chmod(mode)
        for name, parent in FILES.items():
            dest = parent / name
            create(dest, files[name], 0o644)
            touched.append(dest)
        create(CONFIG, json.dumps(config), 0o640, gid)
        touched.append(CONFIG)
        stage = "SYSTEMD"
        cmd("systemd-analyze", "verify", str(UNITS/SERVICE), str(UNITS/TIMER))
        cmd("systemctl", "daemon-reload")
        stage = "MAIL" if MAIL else "TELEGRAM"
        cmd("/bin/bash", str(OPT/"dispatch.sh"), "--probe", timeout=48)
        stage = "TEST"
        cmd("/bin/bash", str(OPT/"dispatch.sh"), "--test", timeout=45)
        print("TEST_ACCEPTED", flush=True)
        time.sleep(1.1)
        stage = "TIMER"
        cmd("systemctl", "enable", "--now", TIMER)
        activated = True
        stage = "START"
        # При временной ошибке или большой очереди таймер продолжит повторы.
        cmd("systemctl", "start", SERVICE, timeout=125)
        service_ok()
        print("TIMER_ACTIVE", flush=True)
        return 0
    except Exception:
        print("FAILED_"+stage, flush=True)
        if not activated:
            if stage in ("START", "TIMER"):
                try:
                    cmd("systemctl", "disable", "--now", TIMER)
                    cmd("systemctl", "stop", SERVICE)
                except Exception:
                    print("CHECK_UNITS", flush=True)
                    return 1
            for path in reversed(touched):
                with contextlib.suppress(OSError):
                    if path.is_dir():
                        path.rmdir()  # непустой журнал доставки сохраняем
                    else:
                        path.unlink()
            if UNITS / SERVICE in touched:
                with contextlib.suppress(Exception):
                    cmd("systemctl", "daemon-reload")
        else:
            print("CHECK_UNITS", flush=True)
        return 1


def main():
    os.umask(0o077)
    os.environ.clear()
    os.environ.update(PATH="/usr/sbin:/usr/bin:/sbin:/bin", LANG="C.UTF-8")
    try:
        with open("/run/" + NAME + "-install.lock", "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return install(*decode(sys.stdin.buffer.read(200000)))
    except Exception:
        print("FAILED_PACKAGE")
        return 1


if __name__ == "__main__":
    sys.exit(main())
