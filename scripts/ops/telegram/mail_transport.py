"""RELIQUA. Письма о заявках через почту REG.RU или напрямую в Gmail."""

import re as _mail_re
import smtplib as _mail_smtp
import ssl as _mail_ssl
from contextlib import suppress as _mail_suppress
from email.message import EmailMessage as _MailMessage
from email.utils import formatdate as _mail_date, make_msgid as _mail_id


_MAIL_LABELS = {
    "reserve": "Запрос из корзины",
    "buy": "Покупка",
    "offer": "Предложение цены",
    "sell": "Оценка предмета",
    "sourcing": "Подбор предмета",
    "question": "Запрос фото или видео",
    "waitlist": "Лист ожидания",
}
_MAIL_UUID = _mail_re.compile(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}",
                              _mail_re.I | _mail_re.ASCII)
_MAIL_ATOM = _mail_re.compile(r"[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+")
_MAIL_DOMAIN_PART = _mail_re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?")
_MAIL_GMAIL_MX = ("gmail-smtp-in.l.google.com", "alt1.gmail-smtp-in.l.google.com")


def _mail_address(value):
    if len(value) > 254 or not value.isascii() or value.count("@") != 1:
        return False
    local, domain = value.split("@")
    labels = domain.split(".")
    return (len(local) <= 64 and all(_MAIL_ATOM.fullmatch(part) for part in local.split("."))
            and len(labels) >= 2 and all(_MAIL_DOMAIN_PART.fullmatch(part) for part in labels)
            and len(labels[-1]) >= 2 and not labels[-1].isdigit())


def validate_mail(config):
    if (type(config) is not dict or not {"sender", "recipient"} <= set(config)
            or any(type(value) is not str for value in config.values())
            or not _mail_address(config["recipient"])):
        raise RuntimeError("mail failed")
    if config.get("mode") == "direct":
        if (set(config) != {"sender", "recipient", "mode"}
                or config["sender"] != "notify@alerts.reliqua.ru"
                or not config["recipient"].endswith("@gmail.com")):
            raise RuntimeError("mail failed")
        return
    if (set(config) != {"sender", "recipient", "password"}
            or not _mail_address(config["sender"]) or not config["sender"].endswith("@reliqua.ru")):
        raise RuntimeError("mail failed")
    # smtplib в Python 3.9 кодирует ответ AUTH как ASCII.
    password = config["password"]
    if not password.strip() or not password.isascii() or not password.isprintable():
        raise RuntimeError("mail failed")


def _mail_connect(config):
    direct = config.get("mode") == "direct"
    hosts = _MAIL_GMAIL_MX if direct else ("mail.hosting.reg.ru",)
    for host in hosts:
        client = None
        try:
            context = _mail_ssl.create_default_context()
            if direct:
                client = _mail_smtp.SMTP(host, 25, local_hostname="alerts.reliqua.ru", timeout=5)
                if client.ehlo()[0] != 250 or client.starttls(context=context)[0] != 220:
                    raise RuntimeError("mail failed")
            else:
                client = _mail_smtp.SMTP_SSL(host, 465, local_hostname="reliqua.ru",
                                            timeout=10, context=context)
            if client.ehlo()[0] != 250:
                raise RuntimeError("mail failed")
            if not direct and client.login(config["sender"], config["password"])[0] != 235:
                raise RuntimeError("mail failed")
            return client
        except Exception:
            if client is not None:
                with _mail_suppress(Exception):
                    client.close()
    raise RuntimeError("mail failed")


def _mail_exchange(config, message=None):
    # Запасной MX допустим только до начала отправки письма.
    client = _mail_connect(config)
    try:
        if message is not None:
            refused = client.send_message(message, from_addr=config["sender"],
                                          to_addrs=[config["recipient"]])
            if refused != {}:
                raise RuntimeError("mail failed")
    except Exception:
        # Ответ сервера может содержать адрес или часть учётных данных.
        raise RuntimeError("mail failed") from None
    else:
        # После подтверждения DATA сбой QUIT не должен приводить к повтору.
        with _mail_suppress(Exception):
            client.quit()
    finally:
        with _mail_suppress(Exception):
            client.close()


def probe_mail(config):
    validate_mail(config)
    _mail_exchange(config)


def _mail_message(config, title, body):
    message = _MailMessage()
    message["From"] = "RELIQUA <" + config["sender"] + ">"
    message["To"] = config["recipient"]
    message["Subject"] = title
    message["Date"] = _mail_date(usegmt=True)
    message["Message-ID"] = _mail_id(domain=config["sender"].split("@")[1])
    message.set_content(title + "\n" + body, cte="base64")
    _mail_exchange(config, message)


def confirm_mail(config, code):
    validate_mail(config)
    if not isinstance(code, str) or not _mail_re.fullmatch("[0-9]{6}", code):
        raise RuntimeError("mail failed")
    _mail_message(config, "RELIQUA · Подтверждение почты",
                  "Код для подключения уведомлений о заявках на вашем Mac — " + code +
                  ". Срок действия 10 минут. Если вы не подключали уведомления, проигнорируйте письмо.")


def deliver_mail(config, uid, kind, test=False):
    validate_mail(config)
    if (type(uid) is not str or not _MAIL_UUID.fullmatch(uid)
            or type(kind) is not str or kind not in _MAIL_LABELS or type(test) is not bool):
        raise RuntimeError("mail failed")
    title = "RELIQUA · Проверка почты с сервера" if test else "RELIQUA · Новая заявка"
    _mail_message(config, title, _MAIL_LABELS[kind] + "\n\nhttps://reliqua.ru/admin/inquiries?id=" + uid.lower())
