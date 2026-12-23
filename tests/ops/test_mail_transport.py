"""Автономные проверки SMTP без DNS, сети и настоящих реквизитов."""

import contextlib
from email import policy
from email.message import EmailMessage
from email.parser import BytesParser
from decimal import Decimal
import io
from pathlib import Path
import runpy
import smtplib
import ssl
import traceback
import unittest
from unittest.mock import call, create_autospec, patch


SOURCE = Path(__file__).resolve().parents[2] / "scripts/ops/telegram"
CONFIG = {"sender": "test-notify@reliqua.ru", "recipient": "test.user+mail@example.invalid",
          "password": "mock-only-do-not-send!"}
DIRECT = {"sender": "notify@alerts.reliqua.ru", "recipient": "unit.test+mock@gmail.com", "mode": "direct"}
MX = ("gmail-smtp-in.l.google.com", "alt1.gmail-smtp-in.l.google.com")
SMTP = smtplib.SMTP
UID = "f0123456-789a-4bcd-8012-3456789abcde"
URL = "https://reliqua.ru/admin/inquiries?id=" + UID


class MailTransport(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch("socket.getaddrinfo", side_effect=AssertionError("DNS запрещён")), \
                patch("socket.socket.connect", side_effect=AssertionError("Сеть запрещена")):
            cls.bundle = runpy.run_path(str(SOURCE / "mail_transport.py"))

    def setUp(self):
        for name in ("socket.getaddrinfo", "socket.socket.connect"):
            block = patch(name, side_effect=AssertionError("Внешние вызовы запрещены"))
            block.start()
            self.addCleanup(block.stop)
        smtp = patch("smtplib.SMTP_SSL", autospec=True)
        self.connect = smtp.start()
        self.addCleanup(smtp.stop)
        self.client = self.connect.return_value
        self.client.ehlo.return_value = (250, b"ready")
        self.client.login.return_value = (235, b"authenticated")
        self.client.send_message.return_value = {}
        smtp = patch("smtplib.SMTP", autospec=True)
        self.direct = smtp.start()
        self.addCleanup(smtp.stop)
        self.mx = self.mx_session()
        self.direct.return_value = self.mx
        self.validate = self.bundle["validate_mail"]
        self.probe = self.bundle["probe_mail"]
        self.deliver = self.bundle["deliver_mail"]

    @staticmethod
    def mx_session():
        client = create_autospec(SMTP, instance=True)
        client.ehlo.return_value = (250, b"ready")
        client.starttls.return_value = (220, b"ready")
        client.send_message.return_value = {}
        return client

    def test_strict_config_before_any_connection(self):
        self.assertIsNone(self.validate(CONFIG))
        invalid = [None, [], {}, dict(CONFIG, host="example.invalid")]
        for key in CONFIG:
            invalid.append({k: v for k, v in CONFIG.items() if k != key})
            invalid.extend(dict(CONFIG, **{key: value}) for value in (None, 42, False, "", " ", "x\r\n"))
        for sender in ("user@example.invalid", "user@sub.reliqua.ru", "@reliqua.ru",
                       "user@reliqua.ru.example.invalid", "имя@reliqua.ru"):
            invalid.append(dict(CONFIG, sender=sender))
        for value in ("test", "Name <a@example.invalid>", "a@b.invalid,b@c.invalid",
                      "a@b.invalid\nBcc: b@example.invalid", "test\x00@a.invalid", "x@@a.invalid",
                      "a@localhost", "a@-example.invalid", "a@b-.invalid", "a@example..invalid",
                      "a@пример.рф", ".a@example.invalid", "a..b@example.invalid",
                      "x" * 65 + "@example.invalid", "x@" + "a" * 64 + ".com"):
            invalid.append(dict(CONFIG, recipient=value))
        invalid.extend(dict(CONFIG, password=value) for value in (" \t ", "a\x00b", "пароль"))
        for index, config in enumerate(invalid):
            for operation, args in ((self.validate, ()), (self.probe, ()), (self.deliver, (UID, "buy"))):
                with self.subTest(case=index, operation=operation.__name__), \
                        self.assertRaisesRegex(RuntimeError, "^mail failed$"):
                    operation(config, *args)
        self.connect.assert_not_called()
        self.direct.assert_not_called()

    def test_direct_config_allows_only_fixed_sender_and_one_gmail_address(self):
        self.assertIsNone(self.validate(DIRECT))
        invalid = [
            dict(DIRECT, mode="other"), dict(DIRECT, password="unused"), dict(DIRECT, host=MX[0]),
            dict(DIRECT, sender=CONFIG["sender"]), dict(DIRECT, sender="other@alerts.reliqua.ru"),
            {key: value for key, value in DIRECT.items() if key != "mode"},
        ]
        for value in ("@gmail.com", "user@sub.gmail.com", "user@gmail.com.invalid", "a..b@gmail.com",
                      "user@gmail.com\r\nBcc: other@gmail.com", "user@example.invalid", "юзер@gmail.com",
                      "a@gmail.com,b@gmail.com", "Name <a@gmail.com>", "a@gmail.com\x00"):
            invalid.append(dict(DIRECT, recipient=value))
        for index, config in enumerate(invalid):
            with self.subTest(case=index), self.assertRaisesRegex(RuntimeError, "^mail failed$"):
                self.deliver(config, UID, "buy")
        self.direct.assert_not_called()
        self.connect.assert_not_called()

    def test_direct_probe_mandatory_verified_starttls_and_second_ehlo_without_auth(self):
        self.assertIsNone(self.probe(DIRECT))
        self.connect.assert_not_called()
        self.direct.assert_called_once()
        args, kwargs = self.direct.call_args
        self.assertEqual(args, (MX[0], 25))
        self.assertEqual(kwargs["local_hostname"], "alerts.reliqua.ru")
        self.assertTrue(0 < kwargs["timeout"] <= 5)
        context = self.mx.starttls.call_args.kwargs["context"]
        self.assertTrue(context.check_hostname)
        self.assertEqual(context.verify_mode, ssl.CERT_REQUIRED)
        self.assertEqual(self.mx.method_calls, [
            call.ehlo(), call.starttls(context=context), call.ehlo(), call.quit(), call.close()
        ])

    def test_direct_fallback_only_for_session_setup(self):
        for stage in ("connect", "ehlo", "no_starttls", "certificate", "tls_reply", "second_ehlo"):
            with self.subTest(stage=stage):
                first, second = self.mx_session(), self.mx_session()
                if stage == "connect":
                    first = TimeoutError()
                elif stage == "ehlo":
                    first.ehlo.return_value = (421, b"unavailable")
                elif stage == "no_starttls":
                    first.starttls.side_effect = smtplib.SMTPNotSupportedError("no STARTTLS")
                elif stage == "certificate":
                    first.starttls.side_effect = ssl.SSLCertVerificationError("untrusted")
                elif stage == "tls_reply":
                    first.starttls.return_value = (454, b"unavailable")
                else:
                    first.ehlo.side_effect = [(250, b"ready"), (550, b"unavailable")]
                self.direct.reset_mock()
                self.direct.side_effect = [first, second]
                self.assertIsNone(self.deliver(DIRECT, UID, "question", test=True))
                self.assertEqual([entry.args for entry in self.direct.call_args_list], [(mx, 25) for mx in MX])
                if stage != "connect":
                    first.close.assert_called_once()
                    first.send_message.assert_not_called()
                    first.login.assert_not_called()
                second.login.assert_not_called()
                second.send_message.assert_called_once()
                args, kwargs = second.send_message.call_args
                self.assertEqual(kwargs, {"from_addr": DIRECT["sender"], "to_addrs": [DIRECT["recipient"]]})
                self.assertEqual(args[0]["Subject"], "RELIQUA · Проверка почты с сервера")
                self.assertEqual(args[0]["From"], "RELIQUA <notify@alerts.reliqua.ru>")
                self.assertEqual(args[0]["To"], DIRECT["recipient"])
                self.assertIn(URL, args[0].get_content())
                self.connect.assert_not_called()

    def test_direct_no_plaintext_fallback_if_tls_fails_on_both_hosts(self):
        self.mx.starttls.side_effect = ssl.SSLCertVerificationError(DIRECT["recipient"])
        with self.assertRaisesRegex(RuntimeError, "^mail failed$"):
            self.deliver(DIRECT, UID, "buy")
        self.assertEqual(self.direct.call_count, 2)
        self.assertEqual(self.mx.close.call_count, 2)
        self.mx.send_message.assert_not_called()
        self.mx.login.assert_not_called()
        self.connect.assert_not_called()

    def test_direct_never_switches_mx_after_send_starts(self):
        for error in (smtplib.SMTPServerDisconnected("DATA"), smtplib.SMTPDataError(550, b"failed"),
                      {DIRECT["recipient"]: (550, b"failed")}):
            with self.subTest(error=type(error).__name__):
                self.direct.reset_mock()
                self.mx.send_message.side_effect = [error]
                with self.assertRaisesRegex(RuntimeError, "^mail failed$"):
                    self.deliver(DIRECT, UID, "buy")
                self.direct.assert_called_once()
                self.mx.send_message.assert_called_once()
                self.mx.close.assert_called_once()
        self.direct.reset_mock()
        self.mx.send_message.side_effect = None
        self.mx.quit.side_effect = TimeoutError()
        self.assertIsNone(self.deliver(DIRECT, UID, "buy"))
        self.direct.assert_called_once()
        self.mx.send_message.assert_called_once()
        self.connect.assert_not_called()

    def test_invalid_message_fields_fail_before_connection(self):
        for uid, kind, test in (
            (UID + "\n", "buy", False), (UID + "&phone=123", "buy", False),
            (UID.replace("-", ""), "buy", False), ("", "buy", False), (None, "buy", False),
            (UID, "unknown", False), (UID, "buy\nBcc: a@b.invalid", False), (UID, [], False),
            (UID, "buy", "true"),
        ):
            with self.assertRaisesRegex(RuntimeError, "^mail failed$"):
                self.deliver(CONFIG, uid, kind, test)
        self.connect.assert_not_called()

    def test_probe_uses_verified_tls_and_sends_nothing(self):
        self.assertIsNone(self.probe(CONFIG))
        self.connect.assert_called_once()
        args, kwargs = self.connect.call_args
        self.assertEqual(args, ("mail.hosting.reg.ru", 465))
        self.assertTrue(0 < kwargs["timeout"] <= 10)
        self.assertEqual(kwargs["context"].verify_mode, ssl.CERT_REQUIRED)
        self.assertTrue(kwargs["context"].check_hostname)
        self.assertEqual(self.client.method_calls, [
            call.ehlo(), call.login(CONFIG["sender"], CONFIG["password"]), call.quit(), call.close()
        ])

    def test_message_has_one_recipient_and_only_fixed_text_and_uid(self):
        labels = {
            "reserve": "Запрос из корзины", "buy": "Покупка", "offer": "Предложение цены",
            "sell": "Оценка предмета", "sourcing": "Подбор предмета",
            "question": "Запрос фото или видео", "waitlist": "Лист ожидания",
        }
        self.assertEqual(self.bundle["_MAIL_LABELS"], labels)
        for kind, label in labels.items():
            with self.subTest(kind=kind):
                self.client.reset_mock()
                self.assertIsNone(self.deliver(CONFIG, UID.upper(), kind))
                self.client.send_message.assert_called_once()
                args, kwargs = self.client.send_message.call_args
                self.assertEqual(kwargs, {"from_addr": CONFIG["sender"], "to_addrs": [CONFIG["recipient"]]})
                self.assertIsInstance(args[0], EmailMessage)
                raw = args[0].as_bytes(policy=policy.SMTP)
                self.assertNotIn(CONFIG["password"].encode(), raw)
                message = BytesParser(policy=policy.default).parsebytes(raw)
                self.assertEqual(message["Subject"], "RELIQUA · Новая заявка")
                self.assertEqual(message["From"], "RELIQUA <" + CONFIG["sender"] + ">")
                self.assertEqual(message["To"], CONFIG["recipient"])
                self.assertIsNone(message["Bcc"])
                self.assertIsNone(message["Cc"])
                self.assertEqual(message.get_content_type(), "text/plain")
                self.assertEqual(message.get_content(), "RELIQUA · Новая заявка\n" + label + "\n\n" + URL + "\n")

    def test_proof_contains_no_card_or_data(self):
        confirm = self.bundle["confirm_mail"]
        for code in (None, "1234", "123456\n", "abcdef"):
            with self.assertRaises(RuntimeError):
                confirm(CONFIG, code)
        self.client.send_message.assert_not_called()
        confirm(CONFIG, "012345")
        message = self.client.send_message.call_args.args[0]
        self.assertIn("012345", message.get_content())
        self.assertNotIn("/admin/", message.get_content())
        self.assertNotIn(CONFIG["password"], message.get_content())

    def test_test_mail_has_distinct_searchable_subject(self):
        self.deliver(CONFIG, UID, "reserve", test=True)
        message = self.client.send_message.call_args.args[0]
        self.assertEqual(message["Subject"], "RELIQUA · Проверка почты с сервера")
        self.assertIn("Проверка почты с сервера", message.get_content())
        self.assertIn(URL, message.get_content())

    def order(self, items, kind="reserve", offer=None, test=False):
        details = {"number": 123, "items": items, "offer": offer}
        self.deliver(DIRECT, UID, kind, test=test, details=details)
        raw = self.mx.send_message.call_args.args[0].as_bytes(policy=policy.SMTP)
        message = BytesParser(policy=policy.default).parsebytes(raw)
        self.assertEqual(message["To"], DIRECT["recipient"])
        self.assertEqual(message["Subject"], "RELIQUA · Проверка почты с сервера" if test
                         else "RELIQUA · Новая заявка № 123")
        self.assertIsNone(message["Bcc"])
        plain, html = [part.get_content() for part in message.iter_parts()]
        self.assertIn(URL, plain)
        self.assertIn('href="' + URL + '"', html)
        for body in (plain, html):
            self.assertIn("Открыть заявку", body)
        return plain, html

    def test_cart_totals_escaping_and_contact_boundary(self):
        plain, html = self.order([
            {"title": 'А & Б | <img src="x">\r\nВаза', "price": Decimal("245000.10"), "currency": "RUB",
             "phone": "private_number", "email": "private_address", "url": "https://example.invalid"},
            {"title": "Скульптура", "price": Decimal("55000.20"), "currency": "RUB"}
        ])
        self.assertIn('А & Б | <img src="x"> Ваза — 245 000,10 ₽', plain)
        self.assertIn('А &amp; Б | &lt;img', html)
        self.assertNotIn("<img", html)
        for body in (plain, html):
            self.assertIn("300 000,30 ₽", body)
            self.assertIn("Итого по корзине", body)
            self.assertNotIn("private_", body)
            self.assertNotIn("example.invalid", body)
            self.assertNotIn("Тестовый", body)

    def test_only_complete_carts_in_one_currency_have_a_total(self):
        base = {"title": "Ваза", "price": 350000, "currency": "RUB"}
        for other, label in ((dict(base, price=None), "Цена по запросу"),
                             (dict(base, currency="USD"), "350 000 $"),
                             (dict(base, currency=None), "валюта не указана"),
                             (None, "Уточнить в карточке")):
            for body in self.order([base, other]):
                self.assertIn(label, body)
                self.assertNotIn("Итого", body)

    def test_offer_is_separate_from_catalogue_price(self):
        for body in self.order([{"title": "Ваза", "price": 700, "currency": "EUR"}], "offer", 54000):
            self.assertIn("700 €", body)
            self.assertIn("Предложение клиента", body)
            self.assertIn("54 000 ₽", body)
        for body in self.order(None, "sell"):
            self.assertIn("Оценка предмета", body)
            self.assertNotIn("Цена по запросу", body)

    def test_control_and_regular_mail_exclude_contact_blocks(self):
        items = [{"title": "Ваза", "price": 300000, "currency": "RUB"}]
        for test in (False, True):
            with self.subTest(test=test):
                plain, html = self.order(items, test=test)
                for body in (plain, html):
                    self.assertIn("Ваза", body)
                    self.assertIn("300 000 ₽", body)
                    self.assertEqual("Тест · " in body, test)
                    self.assertNotRegex(body, r"(?i)контакт|телефон|telegram|почта|тестовый|@|\+7\s*\(")
                self.assertEqual(html.count("<tr>"), 1)

    def test_rejection_aborts_without_leaking_server_response(self):
        detail = " ".join(CONFIG.values())
        for stage in ("connect", "ehlo", "login", "send_message"):
            with self.subTest(stage=stage):
                self.connect.reset_mock(side_effect=True)
                target = self.connect if stage == "connect" else getattr(self.client, stage)
                target.side_effect = smtplib.SMTPResponseException(550, detail.encode())
                output = io.StringIO()
                with contextlib.redirect_stderr(output), contextlib.redirect_stdout(output):
                    try:
                        self.deliver(CONFIG, UID, "buy")
                    except RuntimeError as error:
                        self.assertEqual(str(error), "mail failed")
                        trace = traceback.format_exc()
                    else:
                        self.fail("Ожидалась ошибка SMTP")
                self.assertEqual(output.getvalue(), "")
                for value in CONFIG.values():
                    self.assertNotIn(value, trace)
                if stage != "connect":
                    self.client.close.assert_called_once()
                if stage != "send_message":
                    self.client.send_message.assert_not_called()

    def test_negative_replies_prevent_success(self):
        self.client.ehlo.return_value = (550, b"no")
        with self.assertRaises(RuntimeError):
            self.probe(CONFIG)
        self.client.login.assert_not_called()
        self.client.ehlo.return_value = (250, b"ready")
        self.client.login.return_value = (503, b"already logged in")
        with self.assertRaises(RuntimeError):
            self.deliver(CONFIG, UID, "reserve")
        self.client.send_message.assert_not_called()
        self.client.login.return_value = (235, b"authenticated")
        self.client.send_message.return_value = {CONFIG["recipient"]: (550, b"rejected")}
        with self.assertRaisesRegex(RuntimeError, "^mail failed$"):
            self.deliver(CONFIG, UID, "reserve")

    def test_quit_or_close_failure_after_data_does_not_repeat_delivery(self):
        self.client.quit.side_effect = smtplib.SMTPServerDisconnected("quit failed")
        self.client.close.side_effect = OSError("close failed")
        self.assertIsNone(self.deliver(CONFIG, UID, "buy"))
        self.client.send_message.assert_called_once()
        self.client.quit.assert_called_once()
        self.client.close.assert_called_once()


if __name__ == "__main__":
    unittest.main()
