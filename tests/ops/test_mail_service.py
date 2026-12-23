"""Проверка почтовой службы без доступа к сети, VPS или данным галереи."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import shlex
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

SRC = Path(__file__).resolve().parents[2] / "scripts/ops/telegram"
FAKE = {"sender": "demo@reliqua.ru", "recipient": "demo@example.invalid", "password": "Fake_TEST_only"}
CARD = {"number": 17, "items": [{"title": "Ваза | Эмаль\nс росписью", "currency": "RUB", "price": 45000}], "offer": None}
ROW = "12345678-abcd-4123-a000-123456789abc|reserve|" + json.dumps(CARD, ensure_ascii=False) + "\nRELIQUA_OK\n"


def load(name):
    spec = importlib.util.spec_from_file_location(name, SRC / (name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


client = load("client")
FIXTURE = {"control_number": 7301, "control_msk": "2023-02-01", "bot": "ExampleGalleryBot"}


class ControlSettings(unittest.TestCase):
    def test_control_without_bot(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(client, "PROJECT", Path(temp)):
            private = Path(temp)/"artifacts/private"
            private.mkdir(parents=True)
            data = dict(FIXTURE)
            del data["bot"]
            (private/"inquiry-control.json").write_text(json.dumps(data))
            self.assertEqual(client.site_settings(mail=True), data)
            self.assertIn("7301", client.with_control(client.MAIL_STATUS, mail=True))
            data["control_number"] = False
            (private/"inquiry-control.json").write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                client.site_settings(mail=True)


class TestMailService(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.object(client, "ssh_args", return_value=["fake"]))
        stack.enter_context(patch.object(client, "site_settings", return_value=FIXTURE))
        self.output = stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
        stack.enter_context(patch("socket.getaddrinfo", side_effect=AssertionError("network")))

    def test_isolated_bundle_and_no_password_in_command(self):
        with patch.object(subprocess, "run") as call:
            call.return_value = subprocess.CompletedProcess([], 0, stdout=b"TEST_ACCEPTED\nTIMER_ACTIVE\n")
            self.assertEqual(client.upload(FAKE, mail=True), "STARTED")
            args, kw = call.call_args
        self.assertNotIn(FAKE["password"], repr(args) + self.output.getvalue())
        self.assertNotIn(FAKE["recipient"], repr(args) + self.output.getvalue())
        self.assertEqual(shlex.split(args[0][-1])[-1], "--mail")
        with patch.object(sys, "argv", ["install.py", "--mail"]):
            installer = load("install")
        config, files = installer.decode(kw["input"])
        self.assertEqual(config, FAKE)
        self.assertEqual(installer.CONFIG, Path("/etc/reliqua-mail/mail.json"))
        self.assertEqual(installer.ACCOUNT, "reliqua-mail")
        for name in ("dispatch.sh", "reliqua-mail.service", "reliqua-mail.timer"):
            self.assertNotIn("reliqua-notif", files[name])
        script = files["dispatch.sh"]
        self.assertIn("inquiry_no = 7301", script)
        self.assertIn("/opt/reliqua-mail/mail_worker.py", script)
        self.assertIn("BEGIN READ ONLY", script)
        self.assertIn("price_on_request", script)
        self.assertIn("jsonb_typeof", script)
        for field in ("customer_name", "phone", "telegram", "email", "message_ru", "admin_note", "utm_", "SELECT *"):
            self.assertNotIn(field, script)
        self.assertNotIn("items_snapshot", client.service_files()["dispatch.sh"])
        self.assertIn("reliqua-mail.service", files["reliqua-mail.timer"])
        self.assertIn("ReadWritePaths=/var/lib/reliqua-mail", files["reliqua-mail.service"])
        self.assertIn("mail_transport.py", files)
        self.assertIn("worker.py", files)
        subprocess.run(["bash", "-n"], input=script, text=True, check=True)
        for cfg in ({}, dict(FAKE, bot="x"), {"bot": "test", "token": "fake", "chat": 1}):
            with self.assertRaises(ValueError):
                installer.decode(json.dumps(dict(files=files, config=cfg)))

    def test_mail_status_does_not_depend_on_bot(self):
        with patch.object(subprocess, "run") as call:
            call.return_value = subprocess.CompletedProcess([], 0, stdout=b"DB_OK\nMAIL_READY\n")
            self.assertEqual(client.status(mail=True), ("READY", None))
            script = call.call_args.kwargs["input"].decode()
            self.assertNotIn("telegram", script.lower())
            self.assertIn("reliqua-mail.timer", script)
            self.assertNotIn(FAKE["recipient"], script)
            call.return_value.stdout = b"DB_OK\nTELEGRAM_OK\n"
            self.assertEqual(client.status(mail=True), ("CHECK", None))
        subprocess.run(["bash", "-n"], input=script, text=True, check=True)

    def test_config_and_code_only_pass_via_stdin(self):
        with patch.object(client.sys.stdin, "isatty", return_value=True), \
                patch.object(client.sys.stderr, "isatty", return_value=True), \
                patch.object(client.secrets, "randbelow", return_value=12345), \
                patch.object(client.time, "monotonic", side_effect=[0, 4, 0, 10, 0, 601]), \
                patch.object(client.getpass, "getpass", side_effect=["012345", "123456", "012345"]), \
                patch.object(subprocess, "run") as call:
            call.return_value = subprocess.CompletedProcess([], 0, stdout=b"SENT\n")
            self.assertEqual(client.confirm_recipient(FAKE), "CONFIRMED")
            self.assertEqual(client.confirm_recipient(FAKE), "UNCONFIRMED")
            self.assertEqual(client.confirm_recipient(FAKE), "UNCONFIRMED")
            call.return_value = subprocess.CompletedProcess([], 1, stdout=b"SENT\n")
            with patch.object(client.time, "monotonic", return_value=0):
                self.assertEqual(client.confirm_recipient(FAKE), "FAILED_MAIL")
            args, kw = call.call_args
        for part in [*FAKE.values(), "012345"]:
            self.assertNotIn(part, repr(args) + self.output.getvalue())
        self.assertEqual(json.loads(kw["input"]), [FAKE, "012345"])
        script = args[0][-1]
        subprocess.run(["bash", "-n"], input=script, text=True, check=True)
        compile(shlex.split(script)[-1], "proof", "exec")

    def test_refused_proof_blocks_installation(self):
        with patch.object(client, "upload") as upload, \
                patch.object(client, "confirm_recipient", return_value="UNCONFIRMED"), \
                patch.object(client, "status", return_value=("READY", None)):
            self.assertEqual(client.install_mail(FAKE), "UNCONFIRMED")
            upload.assert_not_called()

    @patch.object(client, "confirm_recipient", return_value="CONFIRMED")
    def test_mail_script_requires_a_second_run(self, confirm):
        with patch.object(client, "upload", return_value="STARTED") as upload, \
                patch.object(client.time, "sleep"), patch.object(client, "status") as status:
            status.side_effect = [("READY", None), ("ACTIVE", 11), ("ACTIVE", 11), ("ACTIVE", 22)]
            self.assertEqual(client.install_mail(FAKE), "VERIFIED")
            self.assertTrue(all(c.kwargs.get("mail") for c in status.call_args_list))
            upload.assert_called_once_with(FAKE, mail=True)
            status.side_effect = [("SSH", None)]
            self.assertEqual(client.install_mail(FAKE), "SSH")
            self.assertEqual(upload.call_count, 1)
            status.side_effect = [("ACTIVE", 22), ("ACTIVE", 32)]
            self.assertEqual(client.install_mail(FAKE), "EXISTING")
            self.assertEqual(upload.call_count, 1)
            confirm.assert_called_once_with(FAKE)

    def test_worker_retries_and_records_only_accepted_mail(self):
        mail = load("mail_worker")
        with tempfile.TemporaryDirectory() as temp:
            config = Path(temp)/"mail.json"
            config.write_text(json.dumps(FAKE))
            config.chmod(0o640)
            state = Path(temp)/"state.sqlite3"
            def run(args):
                with patch.object(sys, "stdin", io.StringIO(ROW)):
                    return mail.main(args, config, state)
            with patch.dict(mail.TRANSPORT, {"deliver_mail": lambda *a, **k: (_ for _ in ()).throw(RuntimeError(FAKE["password"]))}), \
                    patch("time.time", return_value=0):
                self.assertEqual(run([]), 1)
            messages = []
            with patch.dict(mail.TRANSPORT, {"deliver_mail": lambda *a, **k: messages.append((a, k))}), \
                    patch("time.time", return_value=1000):
                self.assertEqual(run([]), 0)
                self.assertEqual(run([]), 0)
                self.assertEqual(len(messages), 1)
                self.assertEqual(run(["--test"]), 0)
                self.assertEqual(messages[0][1], {"details": CARD})
                self.assertEqual(messages[1][1], {"test": True, "details": CARD})
                config.chmod(0o644)
                with self.assertRaises(ValueError):
                    run([])
            for part in FAKE.values():
                self.assertNotIn(part, self.output.getvalue())
                self.assertNotIn(part.encode(), state.read_bytes())
            self.assertNotIn("Ваза".encode(), state.read_bytes())
            self.assertNotIn("Ваза", self.output.getvalue())

    def test_details_must_match_one_valid_inquiry(self):
        parse = load("mail_worker").parse_mail_rows
        self.assertEqual(parse("RELIQUA_OK\n"), ([], {}))
        for invalid in (ROW.split("\n")[0], ROW.split("\n")[0] + "\n" + ROW,
                        ROW.replace("reserve", "unknown"), ROW.replace("12345678", "1234"),
                        ROW.replace('{"number"', '{"phone": "fake", "number"')):
            with self.assertRaises(ValueError):
                parse(invalid)


if __name__ == "__main__":
    unittest.main()
