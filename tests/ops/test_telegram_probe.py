"""Проверка этапов соединения без сети, реальных настроек или токенов."""
from contextlib import redirect_stdout
import importlib.util
import io
from pathlib import Path
import socket
import ssl
import subprocess
import unittest
from unittest.mock import patch


SRC = Path(__file__).resolve().parents[2] / "scripts/ops/telegram"


def load(name):
    spec = importlib.util.spec_from_file_location(name, SRC / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


client = load("client")
probe = load("probe")
firewall = load("firewall")


class Diagnostics(unittest.TestCase):
    def test_output_follows_referenced_chains_only(self):
        with patch.object(subprocess, "run") as run:
            for target, expected in (("ACCEPT", "ACCEPT_NO_DROP_FOUND"), ("DROP", "POSSIBLE_DROP"),
                                     ("REJECT", "POSSIBLE_DROP"), ("--invalid", "REVIEW")):
                run.reset_mock()
                run.side_effect = [
                    subprocess.CompletedProcess([], 0, "-P OUTPUT ACCEPT\n-A OUTPUT -j outgoing"),
                    subprocess.CompletedProcess([], 0, f"-N outgoing\n-A outgoing -j {target}"),
                ]
                self.assertEqual(firewall.inspect("iptables"), expected)
                self.assertEqual([x.args[0] for x in run.call_args_list],
                                 [["iptables", "-t", "filter", "-S", name] for name in ("OUTPUT", "outgoing")])

    def test_missing_rules_and_default_deny_are_distinct(self):
        with patch.object(subprocess, "run", side_effect=[FileNotFoundError(),
                          subprocess.CompletedProcess([], 0, "-P OUTPUT DROP")]):
            self.assertEqual(firewall.inspect("ip6tables"), "UNKNOWN")
            self.assertEqual(firewall.inspect("ip6tables"), "DEFAULT_DROP")

    def test_ipv6_global_address_and_default_route_are_separate(self):
        def result(data):
            return subprocess.CompletedProcess([], 0, data)
        global_ip = result('[{"addr_info":[{"local":"2606:4700:4700::1111"}]}]')
        with patch.object(socket, "has_ipv6", True), patch.object(subprocess, "run", side_effect=[
                result('[{"addr_info":[{"local":"fd00::1"}]}]'), global_ip, result("[]"), global_ip, result("[{}]")]):
            self.assertEqual(firewall.ipv6(), "NO_GLOBAL_ADDRESS")
            self.assertEqual(firewall.ipv6(), "NO_DEFAULT_ROUTE")
            self.assertEqual(firewall.ipv6(), "DEFAULT_ROUTE")

    def test_diagnostics_do_not_use_control_record_or_emit_unexpected_details(self):
        subprocess.run(["bash", "-n"], input=client.DIAGNOSTICS.encode(), check=True)
        self.assertNotIn("docker", client.DIAGNOSTICS)
        self.assertNotIn("bot.json", client.DIAGNOSTICS)
        report = (b"iptables OUTPUT ACCEPT_NO_DROP_FOUND\nip6tables OUTPUT POSSIBLE_DROP\n"
                  b"IPv6 CONFIG NO_GLOBAL_ADDRESS\napi.telegram.org IPv4 TCP_TIMEOUT\n"
                  b"api.telegram.org IPv6 TCP_NO_ROUTE\nwww.reg.ru IPv4 OK\nwww.reg.ru IPv6 NO_ADDRESS\n"
                  b"github.com IPv4 OK\ngithub.com IPv6 NO_ADDRESS\n")
        with patch.object(client, "ssh_args", return_value=["fake"]), patch.object(subprocess, "run") as run, \
                patch.object(client, "site_settings") as config, patch.object(client, "credentials") as secret, \
                patch.object(client, "upload") as upload, redirect_stdout(io.StringIO()) as out:
            for data, expected in ((report, "DIAGNOSED"), (report + b"private\n", "CHECK"),
                                   (report.replace(b"OK", b"private"), "CHECK"), (report[:25], "CHECK")):
                run.return_value = subprocess.CompletedProcess([], 0, data, b"private")
                self.assertEqual(client.entry(["--diagnose"]), expected)
            self.assertNotIn("private", out.getvalue())
            config.assert_not_called()
            secret.assert_not_called()
            upload.assert_not_called()


class Probe(unittest.TestCase):
    def setUp(self):
        create = patch.object(socket, "create_connection")
        context = patch.object(ssl, "create_default_context")
        self.addCleanup(create.stop)
        self.addCleanup(context.stop)
        self.create = create.start()
        self.wrap = context.start().return_value.wrap_socket
        self.conn = self.wrap.return_value.__enter__.return_value

    def test_https_request_has_no_secret_and_does_not_follow_redirect(self):
        self.conn.makefile.return_value = io.BytesIO(
            b"HTTP/1.1 302 Found\r\nLocation: https://example.invalid\r\n\r\n")
        self.assertEqual(probe.check(), "OK")
        self.create.assert_called_once_with(("api.telegram.org", 443), timeout=11)
        self.assertEqual(self.wrap.call_args.kwargs["server_hostname"], "api.telegram.org")
        self.conn.sendall.assert_called_once_with(
            b"GET / HTTP/1.1\r\nHost: api.telegram.org\r\nConnection: close\r\n\r\n")

    def test_failed_phase_only(self):
        for action, error, expected in (
            (self.create, socket.gaierror, "DNS"), (self.create, ConnectionRefusedError, "TCP"),
            (self.create, socket.timeout, "TCP_TIMEOUT"), (self.wrap, ssl.SSLError, "TLS"),
            (self.wrap, ssl.SSLCertVerificationError, "CERT"), (self.wrap, socket.timeout, "TLS_TIMEOUT"),
            (self.conn.sendall, ConnectionResetError, "HTTP"), (self.conn.makefile, socket.timeout, "HTTP_TIMEOUT")
        ):
            with self.subTest(stage=expected):
                action.side_effect = error("private details")
                self.assertEqual(probe.check(), expected)
                action.side_effect = None

    def test_retry_limit_and_explicit_failures(self):
        for codes, rc, calls in ((["TCP_TIMEOUT", "OK"], 0, 2), (["DNS", "DNS"], 32, 2),
                                 (["CERT"], 32, 1), (["HTTP_403"], 32, 1)):
            with self.subTest(codes=codes), patch.object(probe, "check", side_effect=codes) as check, \
                    patch.object(probe.time, "sleep"), redirect_stdout(io.StringIO()) as out:
                self.assertEqual(probe.main(), rc)
                self.assertEqual(check.call_count, calls)
                self.assertEqual(out.getvalue(), "TELEGRAM_" + codes[-1] + "\n")

    def test_http_status_only(self):
        self.conn.makefile.return_value = io.BytesIO(b"HTTP/1.1 403 Forbidden\r\n\r\nprivate details")
        self.assertEqual(probe.check(), "HTTP_403")

    def test_remote_probe_is_the_tested_code(self):
        script = client.STATUS.split("<<'PROBE'\n", 1)[1].split("\nPROBE", 1)[0]
        self.assertIn((SRC / "probe.py").read_text(), script)
        compile(script, "<probe>", "exec")
        self.assertNotIn("getUpdates", script)
        self.assertNotIn("sendMessage", script)

    def test_reject_unknown_output_and_stop_before_pairing(self):
        with patch.object(client, "ssh_args", return_value=["fake"]), patch.object(client, "with_control", return_value=""), \
                patch.object(subprocess, "run") as run, patch.object(client, "credentials") as secret, \
                patch.object(client, "upload") as upload, redirect_stdout(io.StringIO()) as out:
            for rc, lines, result in (
                    (32, b"DB_OK\nTELEGRAM_DNS\n", "TELEGRAM_DNS"),
                    (32, b"DB_OK\nTELEGRAM_TLS_TIMEOUT\n", "TELEGRAM_TLS_TIMEOUT"),
                    (32, b"DB_OK\nTELEGRAM_HTTP_503\n", "TELEGRAM_HTTP_503"),
                    (32, b"DB_OK\nTELEGRAM_HTTP_503 private\n", "TELEGRAM"),
                    (32, b"DB_OK\nTELEGRAM_OK\n", "TELEGRAM"),
                    (32, b"TELEGRAM_CERT\n", "CHECK"), (124, b"", "CHECK"),
                    (124, b"DB_OK\n", "TELEGRAM_TIMEOUT")):
                run.return_value = subprocess.CompletedProcess([], rc, lines, b"private details")
                self.assertEqual(client.entry(["--install"]), result)
            self.assertNotIn("private", out.getvalue())
            self.assertIn("HTTP 503", out.getvalue())
            secret.assert_not_called()
            upload.assert_not_called()

    def test_poll_reads_one_systemd_snapshot_only(self):
        fixture = """systemctl() {
            case "$*" in
                *is-active*|*is-enabled*) return 0 ;;
                show*) printf '%s\\n' "$snapshot" ;;
                *) return 2 ;;
            esac
        }
        """
        ok = "ActiveState=inactive\nExecMainStatus=0\nResult=success\nExecMainExitTimestampMonotonic=521"
        for snapshot, expected in ((ok, ("ACTIVE", 521)), (ok.replace("inactive", "activating"), ("RUNNING", None)),
                                   (ok.replace("success", "failed"), ("CHECK", None)),
                                   (ok.replace("Status=0", "Status=1"), ("CHECK", None))):
            result = subprocess.run(["bash", "-se"], input=(fixture + client.TIMER).encode(),
                                    capture_output=True, env={"snapshot": snapshot, "PATH": "/bin:/usr/bin"})
            with patch.object(client, "ssh_args", return_value=["fake"]), \
                    patch.object(subprocess, "run", return_value=result) as run:
                self.assertEqual(client.status(poll=True), expected)
                self.assertEqual(run.call_args.kwargs["input"], client.TIMER.encode())
        self.assertNotIn("docker", client.TIMER)
        self.assertNotIn("dispatch.sh", client.TIMER)
