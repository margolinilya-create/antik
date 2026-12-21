#!/usr/bin/python3
"""RELIQUA. Одна проверка очереди, полученной из запроса только для чтения."""

import fcntl
import http.client
import json
import os
import re
import sqlite3
import ssl
import stat
import sys
import time
from contextlib import closing
from pathlib import Path


CONFIG = Path("/etc/reliqua-notifier/bot.json")
STATE = Path("/var/lib/reliqua-notifier/state.sqlite3")
ADMIN = "https://reliqua.ru/admin/inquiries?id="
LABELS = {
    "reserve": "Запрос из корзины",
    "buy": "Покупка",
    "offer": "Предложение цены",
    "sell": "Оценка предмета",
    "sourcing": "Подбор предмета",
    "question": "Запрос фото или видео",
    "waitlist": "Лист ожидания",
}
UUID = re.compile(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", re.I | re.ASCII)
TOKEN = re.compile(r"[0-9]{5,15}:[A-Za-z0-9_-]{25,100}")
LIMIT = 6


class DeliveryError(Exception):
    def __init__(self, wait=0):
        super().__init__("delivery failed")
        self.wait = wait if type(wait) is int and 0 < wait <= 2**31 - 1 else 0


def parse_rows(text):
    # Без маркера конца даже корректная первая строка может быть частью оборванной выборки.
    lines = text.removesuffix("\n").split("\n")
    if lines.pop() != "RELIQUA_OK":
        raise ValueError("incomplete input")
    rows = {}
    for line in lines:
        uid, kind = line.split("|")
        uid = uid.lower()
        if not UUID.fullmatch(uid) or uid in rows or kind not in LABELS:
            raise ValueError("invalid input")
        rows[uid] = kind
    return list(rows.items())


def read_config_file(path):
    if not path.is_absolute():
        raise ValueError("invalid path")
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), "rb") as source:
        mode = os.fstat(source.fileno()).st_mode
        if not stat.S_ISREG(mode) or mode & 0o037:
            raise ValueError("invalid permissions")
        return json.load(source)


def read_config():
    config = read_config_file(Path(os.environ.get("RELIQUA_BOT_CONFIG", str(CONFIG))))
    if not TOKEN.fullmatch(config["token"]) or type(config["chat"]) is not int or config["chat"] <= 0:
        raise ValueError("invalid configuration")
    return config


def api(token, method, data=None):
    """Прямое соединение без HTTP-прокси и переходов на другие адреса."""
    if method not in ("getMe", "getWebhookInfo", "getUpdates", "sendMessage"):
        raise DeliveryError()
    if not isinstance(token, str) or not TOKEN.fullmatch(token):
        raise DeliveryError()
    try:
        with closing(http.client.HTTPSConnection(
            "api.telegram.org", timeout=11, context=ssl.create_default_context()
        )) as conn:
            conn.request("POST", f"/bot{token}/{method}",
                         body=json.dumps(data or {}, ensure_ascii=False).encode("utf-8"),
                         headers={"Content-Type": "application/json"})
            reply = conn.getresponse()
            limit = 2_000_000 if method == "getUpdates" else 65536
            raw = reply.read(limit + 1)
            if len(raw) > limit:
                raise DeliveryError()
            body = json.loads(raw)
            if reply.status != 200 or body.get("ok") is not True:
                wait = body.get("parameters", {}).get("retry_after", 0)
                raise DeliveryError(wait or (60 if reply.status == 429 else 0))
            result = body["result"]
            if not isinstance(result, list if method == "getUpdates" else dict):
                raise DeliveryError()
            return result
    except DeliveryError:
        raise
    except Exception:
        # Исключение HTTP может содержать URL с токеном.
        raise DeliveryError() from None


def probe(token, username):
    bot = api(token, "getMe")
    if bot.get("is_bot") is not True or str(bot.get("username")).lower() != username.lower():
        raise DeliveryError()
    if api(token, "getWebhookInfo").get("url") != "":
        raise DeliveryError()


def deliver(config, uid, kind, test=False):
    chat_id = config["chat"]
    if type(chat_id) is not int or chat_id <= 0 or not UUID.fullmatch(uid) or kind not in LABELS:
        raise DeliveryError()
    title = "RELIQUA · Проверка с сервера" if test else "RELIQUA · Новая заявка"
    result = api(config["token"], "sendMessage", {
        "chat_id": chat_id,
        "text": title + "\n" + LABELS[kind],
        "link_preview_options": {"is_disabled": True},
        "reply_markup": {"inline_keyboard": [[
            {"text": "Открыть заявку и контакты", "url": ADMIN + uid}
        ]]},
    })
    chat = result.get("chat")
    if (type(result.get("message_id")) is not int or result["message_id"] <= 0
            or not isinstance(chat, dict) or chat.get("type") != "private"
            or type(chat.get("id")) is not int or chat["id"] != chat_id):
        raise DeliveryError()


def _process(rows, db, send, now):
    # NULL в ready означает подтверждённую отправку. В SQLite нет полей покупателя.
    db.execute("""CREATE TABLE IF NOT EXISTS queue (
        uid TEXT PRIMARY KEY, attempts INTEGER NOT NULL DEFAULT 0, ready INTEGER
    )""")
    db.execute("CREATE TABLE IF NOT EXISTS cooldown (id INTEGER PRIMARY KEY, until_at INTEGER)")
    # Приоритет по сроку попытки. При равном сроке сохраняем порядок SQL.
    with db:
        db.executemany("INSERT OR IGNORE INTO queue(uid, ready) VALUES (?, ?)",
                       ((uid, now) for uid, _ in rows))
    pending = []
    for uid, kind in rows:
        attempts, ready = db.execute(
            "SELECT attempts, ready FROM queue WHERE uid = ?", (uid,)
        ).fetchone()
        if ready is not None:
            pending.append((ready, uid, kind, attempts))
    cooldown = db.execute("SELECT until_at FROM cooldown WHERE id = 1").fetchone()
    blocked = cooldown and cooldown[0] > now
    started = time.monotonic()
    sent = 0
    for index, (ready, uid, kind, attempts) in enumerate(sorted(pending, key=lambda x: x[0])):
        if blocked or ready > now or index >= LIMIT:
            break
        if index:
            time.sleep(1.1)
        try:
            send(uid, kind)
        except DeliveryError as exc:
            failed_at = now + int(time.monotonic() - started)
            delay = max(exc.wait, min(900, 60 * 2**min(attempts, 4)))
            with db:
                db.execute("UPDATE queue SET attempts = attempts + 1, ready = ? WHERE uid = ?",
                           (failed_at + delay, uid))
                if exc.wait:
                    db.execute("INSERT OR REPLACE INTO cooldown VALUES (1, ?)",
                               (failed_at + exc.wait,))
            if exc.wait:
                break
        else:
            # Фиксируем каждое подтверждение до следующего сетевого вызова.
            with db:
                db.execute("UPDATE queue SET ready = NULL WHERE uid = ?", (uid,))
            sent += 1
    print(f"checked={len(rows)} sent={sent} pending={len(pending) - sent}")
    return int(sent != len(pending))


def run(rows, db_path, send, now):
    # Отдельный файл, чтобы flock не конфликтовал с внутренними блокировками SQLite.
    flags = os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW
    with os.fdopen(os.open(str(db_path) + ".lock", flags, 0o600), "rb+") as lock:
        info = os.fstat(lock.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_mode & 0o077:
            raise ValueError("invalid state permissions")
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return 1
        with os.fdopen(os.open(db_path, flags, 0o600), "rb+") as state:
            info = os.fstat(state.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_mode & 0o077:
                raise ValueError("invalid state permissions")
        with closing(sqlite3.connect(db_path)) as db:
            return _process(rows, db, send, now)


def main():
    try:
        args = sys.argv[1:]
        if args not in ([], ["--probe"], ["--test"]):
            raise ValueError("invalid arguments")
        config = read_config()
        if args == ["--probe"]:
            probe(config["token"], config["bot"])
            print("probe ok")
            return 0
        rows = parse_rows(sys.stdin.read())
        if args == ["--test"]:
            if len(rows) != 1:
                raise ValueError("one row required")
            deliver(config, *rows[0], test=True)
            print("test ok")
            return 0
        return run(rows, STATE, lambda uid, kind: deliver(config, uid, kind), int(time.time()))
    except Exception:
        print("notifier failed", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
