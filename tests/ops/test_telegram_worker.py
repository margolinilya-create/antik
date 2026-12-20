"""Автономные проверки доставки. Только временная SQLite и имитация Telegram."""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, call, patch

SOURCE = Path(__file__).resolve().parents[2] / "scripts/ops/telegram/worker.py"
spec = importlib.util.spec_from_file_location("reliqua_telegram_worker", SOURCE)
worker = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = worker
with patch("socket.getaddrinfo", side_effect=AssertionError("DNS запрещён")), \
     patch("socket.socket.connect", side_effect=AssertionError("Сеть запрещена")):
    spec.loader.exec_module(worker)

NOW = 1_800_000_000
TOKEN = "123456:" + "TEST_only_" * 4
CHAT = 123456789
CONFIG = {"token": TOKEN, "chat": CHAT, "bot": "ExampleGalleryBot"}
LABELS = {
    "reserve": "Запрос из корзины",
    "buy": "Покупка",
    "offer": "Предложение цены",
    "sell": "Оценка предмета",
    "sourcing": "Подбор предмета",
    "question": "Запрос фото или видео",
    "waitlist": "Лист ожидания",
}
BOT = {"is_bot": True, "username": "ExampleGalleryBot"}
FAKE_DETAIL = "private-address@example.invalid"


def uid(number):
    return f"00000000-cccc-4000-8000-{number:012d}"


def batch(*rows):
    return "".join(f"{key}|{kind}\n" for key, kind in rows) + "RELIQUA_OK\n"


FIRST = (uid(1), "reserve")
SECOND = (uid(2), "offer")


def response(result=None, status=200, raw=None):
    res = Mock(status=status)
    if raw is None:
        raw = json.dumps({"ok": True, "result": result}).encode()
    res.read.return_value = raw
    return res


def accepted():
    return response({"message_id": 41, "chat": {"type": "private", "id": CHAT}})


class Isolated(unittest.TestCase):
    def setUp(self):
        for name in ("socket.getaddrinfo", "socket.socket.connect", "subprocess.Popen"):
            block = patch(name, side_effect=AssertionError("Внешние вызовы запрещены"))
            block.start()
            self.addCleanup(block.stop)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.db = Path(self.temp.name) / "notified.sqlite"
        for name in ("time.sleep", "http.client.HTTPSConnection"):
            mock = patch(name)
            obj = mock.start()
            self.addCleanup(mock.stop)
            if name.endswith("HTTPSConnection"):
                self.https = obj
                self.conn = obj.return_value
        clock = patch("time.monotonic", return_value=100.0)
        clock.start()
        self.addCleanup(clock.stop)


class Parsing(Isolated):
    def test_explicit_completion_and_valid_rows(self):
        rows = [(uid(i), kind) for i, kind in enumerate(LABELS, 1)]
        self.assertEqual(worker.parse_rows(batch()), [])
        self.assertEqual(worker.parse_rows(batch(*rows)), rows)
        self.assertEqual(worker.parse_rows(batch((uid(1).upper(), "reserve"))), [FIRST])

    def test_reject_partial_ambiguous_or_untrusted_input(self):
        for data in (
            "", "  ", uid(1) + "|reserve\n", "RELIQUA_OK\nRELIQUA_OK\n",
            batch() + uid(1) + "|reserve\n", batch(FIRST, FIRST),
            batch(FIRST, (uid(1).upper(), "offer")), batch(("", "reserve")),
            batch((uid(1), "")), batch(("not-an-id", "offer")),
            batch((uid(1) + "&phone=123", "offer")), batch((uid(1), "undefined")),
            batch((uid(1), "offer|" + FAKE_DETAIL)), batch((uid(1), "offer\n" + FAKE_DETAIL)),
        ):
            with self.subTest(data=data), self.assertRaises(ValueError):
                worker.parse_rows(data)


class Queue(Isolated):
    def test_overlapping_run_does_not_send_twice(self):
        overlapping = Mock()

        def while_sending(uid, kind):
            self.assertEqual(worker.run([(uid, kind)], self.db, overlapping, NOW), 1)

        self.assertEqual(worker.run([FIRST], self.db, while_sending, NOW), 0)
        self.assertEqual(worker.run([FIRST], self.db, overlapping, NOW + 60), 0)
        overlapping.assert_not_called()

    def test_success_survives_reopen_and_disappearance(self):
        send = Mock()
        self.assertEqual(worker.run([FIRST], self.db, send, NOW), 0)
        send.assert_called_once_with(*FIRST)
        self.assertTrue(self.db.is_file())
        again = Mock()
        self.assertEqual(worker.run([FIRST], self.db, again, NOW + 60), 0)
        self.assertEqual(worker.run([], self.db, again, NOW + 120), 0)
        self.assertEqual(worker.run([FIRST, SECOND], self.db, again, NOW + 180), 0)
        again.assert_called_once_with(*SECOND)

    def test_mutated_type_does_not_duplicate_same_uuid(self):
        send = Mock()
        self.assertEqual(worker.run([FIRST], self.db, send, NOW), 0)
        self.assertEqual(worker.run([(FIRST[0], "offer")], self.db, send, NOW + 61), 0)
        send.assert_called_once_with(*FIRST)

    def test_six_at_most_then_remaining_rows(self):
        rows = [(uid(i), "reserve") for i in range(1, 10)]
        send = Mock()
        self.assertEqual(worker.run(rows, self.db, send, NOW), 1)
        self.assertEqual(send.call_count, 6)
        self.assertEqual(worker.run(rows, self.db, send, NOW + 60), 0)
        self.assertCountEqual(send.call_args_list, [call(*row) for row in rows])
        self.assertEqual(worker.run(rows, self.db, send, NOW + 120), 0)
        self.assertEqual(send.call_count, 9)

    def test_exponential_backoff_recovers_without_duplicate(self):
        send = Mock(side_effect=[worker.DeliveryError(wait=0), worker.DeliveryError(wait=0), None])
        for offset, result, count in (
            (0, 1, 1), (59, 1, 1), (60, 1, 2), (179, 1, 2), (180, 0, 3), (240, 0, 3)
        ):
            with self.subTest(offset=offset):
                self.assertEqual(worker.run([FIRST], self.db, send, NOW + offset), result)
                self.assertEqual(send.call_count, count)

    def test_failure_does_not_replay_already_confirmed_rows(self):
        send = Mock(side_effect=[None, worker.DeliveryError(wait=0), None])
        self.assertEqual(worker.run([FIRST, SECOND], self.db, send, NOW), 1)
        self.assertEqual(send.call_count, 2)
        failed = send.call_args_list[1]
        self.assertEqual(worker.run([FIRST, SECOND], self.db, send, NOW + 61), 0)
        self.assertEqual(send.call_count, 3)
        self.assertEqual(send.call_args_list[-1], failed)

    def test_disappeared_row_not_sent_even_after_backoff(self):
        send = Mock(side_effect=worker.DeliveryError(wait=0))
        self.assertEqual(worker.run([FIRST], self.db, send, NOW), 1)
        send = Mock()
        self.assertEqual(worker.run([], self.db, send, NOW + 61), 0)
        self.assertEqual(worker.run([SECOND], self.db, send, NOW + 120), 0)
        send.assert_called_once_with(*SECOND)

    def test_retry_after_applies_to_new_rows_across_restarts(self):
        refused = Mock(side_effect=worker.DeliveryError(wait=271))
        self.assertEqual(worker.run([FIRST], self.db, refused, NOW), 1)
        send = Mock()
        self.assertEqual(worker.run([SECOND], self.db, send, NOW + 270), 1)
        send.assert_not_called()
        self.assertEqual(worker.run([SECOND], self.db, send, NOW + 271), 0)
        send.assert_called_once_with(*SECOND)


class Telegram(Isolated):
    def request(self, method="sendMessage"):
        self.https.assert_called()
        self.assertEqual(self.https.call_args.args[0], "api.telegram.org")
        self.assertGreater(self.https.call_args.kwargs["timeout"], 0)
        self.assertTrue(self.https.call_args.kwargs["context"].check_hostname)
        req = self.conn.request.call_args
        self.assertEqual(req.args[:2], ("POST", "/bot" + TOKEN + "/" + method))
        return json.loads(req.kwargs["body"] if "body" in req.kwargs else req.args[2])

    def test_private_message_exact_fields_and_action(self):
        self.conn.getresponse.return_value = accepted()
        for kind, label in LABELS.items():
            with self.subTest(kind=kind):
                worker.deliver(CONFIG, uid(8), kind)
                self.assertEqual(self.request(), {
                    "chat_id": CHAT,
                    "text": "RELIQUA · Новая заявка\n" + label,
                    "link_preview_options": {"is_disabled": True},
                    "reply_markup": {"inline_keyboard": [[{
                        "text": "Открыть заявку и контакты",
                        "url": "https://reliqua.ru/admin/inquiries?id=" + uid(8),
                    }]]},
                })

    def test_reject_no_receipt_wrong_recipient_and_bad_http(self):
        for result in (
            response(None),
            response({}),
            response({"message_id": 1, "chat": {"type": "private", "id": CHAT + 1}}),
            response({"message_id": 1, "chat": {"type": "group", "id": CHAT}}),
            response({"chat": {"type": "private", "id": CHAT}}),
            response(raw=b'{"ok":false}'),
            response(raw=b"unparseable"),
            response(status=302), response(status=401), response(status=503),
        ):
            with self.subTest(result=result):
                self.conn.reset_mock()
                self.conn.getresponse.return_value = result
                with self.assertRaises(worker.DeliveryError):
                    worker.deliver(CONFIG, *FIRST)
                self.conn.request.assert_called_once()
                self.conn.close.assert_called_once()

    def test_retry_after_propagates(self):
        self.conn.getresponse.return_value = response(
            status=429, raw=b'{"ok":false,"parameters":{"retry_after":197}}'
        )
        with self.assertRaises(worker.DeliveryError) as caught:
            worker.deliver(CONFIG, *SECOND)
        self.assertEqual(caught.exception.wait, 197)

    def test_transport_error_never_echoes_credentials(self):
        self.conn.request.side_effect = TimeoutError(TOKEN + FAKE_DETAIL)
        with self.assertRaises(worker.DeliveryError) as caught:
            worker.deliver(CONFIG, *FIRST)
        self.assertNotIn(TOKEN, str(caught.exception))
        self.assertNotIn(FAKE_DETAIL, str(caught.exception))


class Command(Isolated):
    def setUp(self):
        super().setUp()
        self.config = Path(self.temp.name) / "settings.json"
        self.config.write_text(json.dumps(CONFIG), encoding="utf-8")
        self.config.chmod(0o600)

    def invoke(self, args, stdin="", result=0):
        output = io.StringIO()
        with patch.dict(os.environ, {"RELIQUA_BOT_CONFIG": str(self.config)}), \
             patch.object(worker, "CONFIG", self.config), patch.object(worker, "STATE", self.db), \
             patch.object(sys, "argv", [str(SOURCE), *args]), patch.object(sys, "stdin", io.StringIO(stdin)), \
             contextlib.redirect_stderr(output), contextlib.redirect_stdout(output):
            self.assertEqual(worker.main(), result)
        for forbidden in (TOKEN, str(CHAT), FAKE_DETAIL, uid(1)):
            self.assertNotIn(forbidden, output.getvalue())

    def test_cli_retry_after_blocks_batch_and_then_delivers_once(self):
        self.conn.getresponse.side_effect = [
            response(status=429, raw=b'{"ok":false,"parameters":{"retry_after":197}}'),
            accepted(), accepted(),
        ]
        data = batch(FIRST, SECOND)
        with patch("time.time", side_effect=[NOW, NOW + 196, NOW + 197, NOW + 260]):
            self.invoke([], data, result=1)
            self.assertEqual(self.conn.request.call_count, 1)
            self.invoke([], data, result=1)
            self.assertEqual(self.conn.request.call_count, 1)
            self.invoke([], data)
            self.invoke([], data)
        self.assertEqual(self.conn.request.call_count, 3)

    def test_cli_rejects_untrusted_config_before_contacting_telegram(self):
        for config, mode in ((CONFIG, 0o644), (dict(CONFIG, chat=-1001), 0o600),
                             (dict(CONFIG, chat=True), 0o600), (dict(CONFIG, token="invalid"), 0o600)):
            with self.subTest(mode=mode):
                self.config.write_text(json.dumps(config), encoding="utf-8")
                self.config.chmod(mode)
                self.invoke([], batch(FIRST), result=1)
        self.https.assert_not_called()

    def test_cli_test_single_record_without_consuming_queue(self):
        self.conn.getresponse.return_value = accepted()
        self.invoke(["--test"], batch(FIRST))
        self.conn.request.assert_called_once()
        req = self.conn.request.call_args
        body = json.loads(req.kwargs["body"] if "body" in req.kwargs else req.args[2])
        self.assertEqual(body["text"], "RELIQUA · Проверка с сервера\nЗапрос из корзины")
        self.assertEqual(body["reply_markup"]["inline_keyboard"][0][0]["url"],
                         "https://reliqua.ru/admin/inquiries?id=" + uid(1))
        send = Mock()
        self.assertEqual(worker.run([FIRST], self.db, send, NOW), 0)
        send.assert_called_once_with(*FIRST)

    def test_cli_test_requires_exactly_one_valid_record(self):
        for raw in (batch(), batch(FIRST, SECOND), FAKE_DETAIL, uid(1)+"|offer\n"):
            with self.subTest(raw=raw):
                self.invoke(["--test"], raw, result=1)
        self.https.assert_not_called()

    def test_probe_verifies_identity_and_webhook_without_posting_a_message(self):
        self.conn.getresponse.side_effect = [response(BOT), response({"url": ""})]
        self.invoke(["--probe"])
        self.assertEqual([c.args[1] for c in self.conn.request.call_args_list],
                         ["/bot" + TOKEN + "/" + op for op in ("getMe", "getWebhookInfo")])

    def test_probe_fails_closed(self):
        for bot, url in ((dict(BOT, username="WrongBot"), ""),
                         (dict(BOT, is_bot=False), ""), (BOT, "https://example.invalid")):
            with self.subTest(bot=bot, url=url):
                self.conn.reset_mock()
                self.conn.getresponse.side_effect = [response(bot), response({"url": url})]
                self.invoke(["--probe"], result=1)
                self.assertFalse(any(c.args[1].endswith("/sendMessage")
                                     for c in self.conn.request.call_args_list))

    def test_cli_failure_does_not_disclose_identifiers_or_details(self):
        self.conn.request.side_effect = OSError(TOKEN + FAKE_DETAIL)
        self.invoke(["--test"], batch(FIRST), result=1)


if __name__ == "__main__":
    unittest.main()
