"""Проверки на искусственных данных, без ключей, системных служб и доступа к сети."""
from contextlib import ExitStack, redirect_stdout
import importlib.util
import io
import json
from pathlib import Path
import shlex
import subprocess
import tempfile
import unittest
from unittest.mock import call, patch

SRC = Path(__file__).resolve().parents[2] / "scripts/ops/telegram"
CFG = {"bot": "ExampleGalleryBot", "chat": 123, "token": "123456:" + "fake_TEST_" * 4}
CODE = "RELIQUA synthetic"
MSG = {"chat": {"type": "private", "id": 123}, "from": {"id": 123, "is_bot": False},
       "text": CODE, "date": 1000}


def load(name):
    spec = importlib.util.spec_from_file_location(name, SRC / (name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


client = load("client")
install = load("install")


class Client(unittest.TestCase):
    def setUp(self):
        mock = patch.object(client, "site_settings", return_value={
            "control_number": 7301, "control_msk": "2023-02-01", "bot": "ExampleGalleryBot"
        })
        mock.start()
        self.addCleanup(mock.stop)

    def test_chat_pair(self):
        def match(*messages):
            return client.paired([{"message": msg} for msg in messages], CODE, 991, 1002)
        self.assertEqual(match(MSG), 123)
        for cfg in ({"chat": {"type": "supergroup", "id": 123}}, {"edit_date": 1000},
                    {"from": {"id": 123, "is_bot": True}}, {"from": {"id": 4, "is_bot": False}},
                    {"date": 970}, {"date": 1800}, {"forward_from": {}}, {"via_bot": {}}, {"text": "bad"}):
            self.assertIsNone(match(dict(MSG, **cfg)))
        self.assertIsNone(match(MSG, dict(MSG, chat={"type": "private", "id": 4}, **{"from": {"is_bot": False, "id": 4}})))

    def test_no_tokens_in_command_or_stdout(self):
        with patch.object(client, "ssh_args", return_value=["fake"]), patch.object(subprocess, "run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = b"TEST_ACCEPTED\nTIMER_ACTIVE\n"
            self.assertEqual(client.upload(CFG), "STARTED")
            args, kw = run.call_args
            self.assertNotIn(CFG["token"], repr(args))
            self.assertEqual(shlex.split(args[0][-1])[-1], (SRC/"install.py").read_text())
            config, bundle = install.decode(kw["input"])
            self.assertEqual(config, CFG)
            self.assertEqual(set(bundle), set(install.FILES))
            self.assertNotIn("__CONTROL_", bundle["dispatch.sh"])
            self.assertIn("inquiry_no = 7301", bundle["dispatch.sh"])
            self.assertLess(len(kw["input"]), 200000)
            run.return_value.stdout = b"TIMER_ACTIVE\n"
            self.assertEqual(client.upload(CFG), "CHECK")

    def test_status_uses_known_responses_only(self):
        with patch.object(client, "ssh_args", return_value=["fake"]), patch.object(subprocess, "run") as run:
            for rc, stdout, result in [(255, b"", "SSH"), (32, b"DB_OK\n", "TELEGRAM"), (31, b"", "DUPLICATE"),
                                       (32, b"", "CHECK"), (0, b"TIMER_RUNNING\n", "RUNNING"),
                                       (0, b"TELEGRAM_OK\n", "CHECK"), (0, b"DB_OK\nTELEGRAM_OK\n", "READY"),
                                       (0, b"TIMER_ACTIVE\nsuccess\n0\n", "CHECK"),
                                       (0, b"TIMER_ACTIVE\nsuccess\n321\n", "ACTIVE")]:
                run.return_value.returncode, run.return_value.stdout = rc, stdout
                self.assertEqual(client.status()[0], result)

    def test_no_install_after_failure_or_read_only_check(self):
        with patch.object(client, "credentials") as secret, patch.object(client, "upload") as send, \
                patch.object(client, "status") as status, redirect_stdout(io.StringIO()):
            for step in ("SSH", "CHECK", "TELEGRAM", "DUPLICATE"):
                status.return_value = (step, None)
                self.assertEqual(client.main(["--install"]), step)
            status.return_value = ("READY", None)
            self.assertEqual(client.main(["--check"]), "READY")
            send.assert_not_called()
            secret.assert_not_called()

    def test_existing_timer_needs_two_completed_runs_without_reinstalling(self):
        running = ("RUNNING", None)
        first = ("ACTIVE", 7)
        second = ("ACTIVE", 31)
        for arg in ("--check", "--install"):
            for steps in ([first, first, second], [running, first, running, second]):
                with self.subTest(arg=arg, steps=steps), patch.object(client, "credentials") as secret, \
                        patch.object(client, "upload") as send, patch.object(client.time, "sleep"), \
                        patch.object(client, "status", side_effect=steps) as status, redirect_stdout(io.StringIO()):
                    self.assertEqual(client.main([arg]), "ACTIVE")
                    self.assertEqual(status.call_args_list, [call()] + [call(poll=True)] * (len(steps) - 1))
                    secret.assert_not_called()
                    send.assert_not_called()

    def test_existing_timer_cannot_confirm_stalled_or_regressing_runs(self):
        running = ("RUNNING", None)
        first = ("ACTIVE", 7)
        for steps in ([running] * 40, [first] * 40, [first] + [running] * 40,
                      [first, ("ACTIVE", 3)], [first, ("CHECK", None)]):
            with self.subTest(steps=steps), patch.object(client.time, "sleep"), \
                    patch.object(client, "status", side_effect=steps), redirect_stdout(io.StringIO()):
                self.assertEqual(client.main(["--check"]), "CHECK")

    def test_requires_another_successful_run(self):
        with patch.object(client, "credentials", return_value=CFG), patch.object(client, "upload", return_value="STARTED"), \
                patch.object(client.time, "sleep"), patch.object(client, "status") as status, redirect_stdout(io.StringIO()):
            status.side_effect = [("READY", None), ("RUNNING", None), ("ACTIVE", 7),
                                  ("ACTIVE", 7), ("RUNNING", None), ("ACTIVE", 31)]
            self.assertEqual(client.main(["--install"]), "VERIFIED")
            self.assertEqual(status.call_args_list, [call()] + [call(poll=True)] * 5)
            status.side_effect = [("READY", None)] + [("ACTIVE", 7)] * 40
            self.assertEqual(client.main(["--install"]), "CHECK")

    def test_shell_syntax(self):
        for part in (client.STATUS, (SRC/"dispatch.sh").read_text()):
            subprocess.run(["bash", "-n"], input=part, text=True, check=True)


class Installer(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        root = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        self.units = root / "units"
        self.units.mkdir()
        self.files = {name: (SRC/name).read_text() for name in install.FILES}
        dirs = {key: root / key for key in ("OPT", "ETC", "STATE")}
        mapping = {name: self.units if path == install.UNITS else dirs["OPT"] for name, path in install.FILES.items()}
        stack.enter_context(patch.multiple(install, **dirs, UNITS=self.units, FILES=mapping, CONFIG=dirs["ETC"]/"bot.json"))
        for attr in ("chown", "fchown"):
            stack.enter_context(patch.object(install.os, attr))
        self.output = stack.enter_context(redirect_stdout(io.StringIO()))
        self.commands = stack.enter_context(patch.object(install, "cmd", return_value=b"success"))
        self.guard = stack.enter_context(patch.object(install, "check_target"))
        stack.enter_context(patch.object(install, "account", return_value=(8, 8)))
        stack.enter_context(patch("time.sleep"))

    def failure_at(self, arg):
        def call(*args, **kwargs):
            if arg in args:
                raise RuntimeError(CFG["token"])
            return b"success"
        self.commands.side_effect = call

    def test_probe_before_sending_test_before_enable(self):
        self.assertEqual(install.install(CFG, self.files), 0)
        calls = [c.args for c in self.commands.call_args_list]
        index = lambda key: next(i for i, a in enumerate(calls) if key in a)
        self.assertLess(index("--probe"), index("--test"))
        self.assertLess(index("--test"), index("enable"))
        self.assertNotIn(CFG["token"], repr(calls) + self.output.getvalue())
        self.assertEqual(install.CONFIG.stat().st_mode & 0o777, 0o640)
        self.assertEqual(install.STATE.stat().st_mode & 0o777, 0o700)

    def test_existing_install_not_overwritten(self):
        self.guard.side_effect = FileExistsError()
        self.assertNotEqual(install.install(CFG, self.files), 0)
        self.assertEqual(list(self.units.iterdir()), [])
        self.commands.assert_not_called()

    def test_failed_control_cleans_config_and_does_not_activate(self):
        self.failure_at("--test")
        self.assertNotEqual(install.install(CFG, self.files), 0)
        self.assertFalse(install.CONFIG.exists())
        self.assertFalse(install.OPT.exists())
        self.assertEqual(list(self.units.iterdir()), [])
        self.assertFalse(any("enable" in c.args for c in self.commands.call_args_list))
        self.assertNotIn(CFG["token"], self.output.getvalue())

    def test_backlog_keeps_timer_for_retries(self):
        self.failure_at("start")
        self.assertNotEqual(install.install(CFG, self.files), 0)
        self.assertTrue(install.CONFIG.exists())
        self.assertTrue((self.units/install.TIMER).exists())
        self.assertIn("CHECK_UNITS", self.output.getvalue())

    def test_rejects_extra_files(self):
        self.files["../other"] = "denied"
        with self.assertRaises(ValueError):
            install.decode(json.dumps(dict(files=self.files, config=CFG)))
