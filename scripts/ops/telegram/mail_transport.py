"""RELIQUA. Письма о заявках через почту REG.RU или напрямую в Gmail."""

import re as _mail_re
import smtplib as _mail_smtp
import ssl as _mail_ssl
from contextlib import suppress as _mail_suppress
from decimal import Decimal
from email.message import EmailMessage as _MailMessage
from email.utils import formatdate as _mail_date, make_msgid as _mail_id
from html import escape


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


def _mail_message(config, title, body, html=None):
    message = _MailMessage()
    message["From"] = "RELIQUA <" + config["sender"] + ">"
    message["To"] = config["recipient"]
    message["Subject"] = title
    message["Date"] = _mail_date(usegmt=True)
    message["Message-ID"] = _mail_id(domain=config["sender"].split("@")[1])
    message.set_content(title + "\n" + body, cte="base64")
    if html:
        message.add_alternative(html, subtype="html", cte="base64")
    _mail_exchange(config, message)


def confirm_mail(config, code):
    validate_mail(config)
    if not isinstance(code, str) or not _mail_re.fullmatch("[0-9]{6}", code):
        raise RuntimeError("mail failed")
    _mail_message(config, "RELIQUA · Подтверждение почты",
                  "Код для подключения уведомлений о заявках на вашем Mac — " + code +
                  ". Срок действия 10 минут. Если вы не подключали уведомления, проигнорируйте письмо.")


_CURRENCIES = {"RUB": "₽", "USD": "$", "EUR": "€"}


def _amount(raw):
    if type(raw) not in (int, Decimal):
        return None
    value = Decimal(raw)
    if not value.is_finite() or not 0 < value < 10**10 or value.as_tuple().exponent < -2:
        return None
    return value


def _price(value, currency):
    if value is None:
        return "Цена по запросу"
    digits = f"{value:,.2f}".replace(",", " ").replace(".", ",").removesuffix(",00")
    return digits + " " + _CURRENCIES.get(currency, "(валюта не указана)")


def _item_lines(items):
    if not isinstance(items, list):
        return []
    lines, amounts, currencies = [], [], set()
    for entry in items[:50]:
        if not isinstance(entry, dict) or not isinstance(entry.get("title"), str) or not entry["title"].strip():
            lines.append(("Предмет", "Уточнить в карточке"))
            continue
        title = " ".join(entry["title"].split())
        if len(title) > 240:
            title = title[:239] + "…"
        value = _amount(entry.get("price"))
        currency = entry.get("currency")
        if not isinstance(currency, str) or currency not in _CURRENCIES:
            currency = None
        lines.append((title, _price(value, currency)))
        if value is not None and currency:
            amounts.append(value)
            currencies.add(currency)
    if len(items) > 50:
        lines.append(("Остальные предметы", "См. карточку заявки"))
    elif len(items) > 1 and len(amounts) == len(items) and len(currencies) == 1:
        lines.append(("Итого по корзине", _price(sum(amounts), currencies.pop())))
    return lines


def _order_content(kind, details, url, test):
    number = details["number"]
    if type(number) is not int or not 0 < number < 2**63:
        raise RuntimeError("mail failed")
    heading = f'{_MAIL_LABELS[kind]} · № {number}'
    subject = "RELIQUA · Проверка почты с сервера" if test else f"RELIQUA · Новая заявка № {number}"
    lines = _item_lines(details.get("items"))
    offer = _amount(details.get("offer"))
    if kind == "offer" and offer is not None:
        lines.append(("Предложение клиента", _price(offer, "RUB")))
    # Только демонстрация в контрольном письме. Значения из анкеты сюда не попадают.
    if test:
        heading = "Тест · " + heading
        lines.extend([("Пример контактов · вымышленные данные", "Алексей Тестовый"),
                      ("Телефон", "+7 (000) 000-00-00"), ("Почта", "client@example.invalid"),
                      ("Telegram", "@demo_client_test")])
    action = "Открыть контакты клиента"
    body = "\n".join([heading, *[name + " — " + value for name, value in lines],
                      "", action, url])
    # Одноколоночное письмо без внешних изображений. Клиенты без HTML получают тот же текст.
    rows = "".join(
        '<tr><td style="border-top:1px solid #e8e1db;padding:16px 0;overflow-wrap:anywhere">'
        f'<div style="font-size:17px;line-height:24px;color:#292322">{escape(name)}</div>'
        f'<strong style="font-size:18px;line-height:28px;color:#602438">{escape(value)}</strong>'
        '</td></tr>' for name, value in lines
    )
    html = f"""<!doctype html><html lang="ru"><body style="margin:0;background:#f8f6f3">
<div style="max-width:520px;margin:0 auto;background:#fff;padding:24px;font-family:Arial,sans-serif">
<div style="font:21px Georgia,serif;letter-spacing:4px;color:#602438">RELIQUA</div>
<h1 style="font:normal 25px/32px Georgia,serif;color:#292322;margin:22px 0 16px">{escape(heading)}</h1>
{('<table role="presentation" width="100%" cellspacing="0" cellpadding="0">' + rows + '</table>') if rows else ''}
<a href="{escape(url)}" style="display:inline-block;background:#602438;color:#fff;text-decoration:none;
padding:14px 18px;font-size:16px;line-height:22px;border-radius:6px;margin-top:8px">{action}</a>
<p style="font-size:13px;color:#665f5a;line-height:19px;margin:14px 0 0">Для просмотра заявки нужен вход в админку RELIQUA.</p>
</div></body></html>"""
    return subject, body, html


def deliver_mail(config, uid, kind, test=False, details=None):
    validate_mail(config)
    if (type(uid) is not str or not _MAIL_UUID.fullmatch(uid)
            or type(kind) is not str or kind not in _MAIL_LABELS or type(test) is not bool):
        raise RuntimeError("mail failed")
    url = "https://reliqua.ru/admin/inquiries?id=" + uid.lower()
    if details is not None:
        _mail_message(config, *_order_content(kind, details, url, test))
    else:
        title = "RELIQUA · Проверка почты с сервера" if test else "RELIQUA · Новая заявка"
        _mail_message(config, title, _MAIL_LABELS[kind] + "\n\n" + url)
