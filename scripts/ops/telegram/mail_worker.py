"""Почтовый канал с отдельным журналом доставки и без зависимости от Bot API."""
from decimal import Decimal
import json
from pathlib import Path
import runpy
import sys
import time


HERE = Path(__file__).resolve().parent
QUEUE = runpy.run_path(str(HERE / "worker.py"))
TRANSPORT = runpy.run_path(str(HERE / "mail_transport.py"))
CONFIG = Path("/etc/reliqua-mail/mail.json")
STATE = Path("/var/lib/reliqua-mail/state.sqlite3")


def parse_mail_rows(text):
    # psql выводит один JSON на физическую строку. В названии возможны | и переводы строк.
    lines = text.removesuffix("\n").split("\n")
    if lines.pop() != "RELIQUA_OK":
        raise ValueError("incomplete input")
    rows = []
    details = {}
    for line in lines:
        uid, kind, payload = line.split("|", 2)
        uid = uid.lower()
        if not QUEUE["UUID"].fullmatch(uid) or uid in details or kind not in QUEUE["LABELS"]:
            raise ValueError("invalid input")
        card = json.loads(payload, parse_float=Decimal)
        if type(card) is not dict or set(card) != {"number", "items", "offer"}:
            raise ValueError("invalid fields")
        rows.append((uid, kind))
        details[uid] = card
    return rows, details


def main(args, path=CONFIG, state=STATE):
    if args not in ([], ["--test"], ["--probe"]):
        raise ValueError()
    config = QUEUE["read_config_file"](path)
    TRANSPORT["validate_mail"](config)
    if args == ["--probe"]:
        TRANSPORT["probe_mail"](config)
        return 0
    rows, details = parse_mail_rows(sys.stdin.read())
    if args == ["--test"]:
        if len(rows) != 1 or rows[0][1] != "reserve":
            raise ValueError()
        TRANSPORT["deliver_mail"](config, *rows[0], test=True, details=details[rows[0][0]])
        return 0

    def send(uid, kind):
        try:
            TRANSPORT["deliver_mail"](config, uid, kind, details=details[uid])
        except RuntimeError:
            # Маршрут и получатель одни для всех заявок. При отказе подождём.
            raise QUEUE["DeliveryError"](60) from None

    return QUEUE["run"](rows, state, send, int(time.time()))


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception:
        print("mail failed", file=sys.stderr)
        sys.exit(1)
