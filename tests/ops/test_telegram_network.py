"""Автономные проверки диагностики исходящего HTTPS. DNS и сокеты подменены."""
from contextlib import ExitStack, redirect_stdout
import errno
import importlib.util
import io
from pathlib import Path
import socket
import ssl
import unittest
from unittest.mock import call, patch

SOURCE = Path(__file__).resolve().parents[2] / "scripts/ops/telegram/network.py"
spec = importlib.util.spec_from_file_location("reliqua_telegram_network", SOURCE)
network = importlib.util.module_from_spec(spec)
with patch("socket.getaddrinfo", side_effect=AssertionError("DNS запрещён")), \
        patch("socket.socket", side_effect=AssertionError("Сеть запрещена")):
    spec.loader.exec_module(network)

HOST = "api.telegram.org"
V4 = ("1.1.1.1", 443)
V6 = ("2606:4700:4700::1111", 443, 0, 0)


class Network(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.dns = stack.enter_context(patch("socket.getaddrinfo"))
        self.sockets = stack.enter_context(patch("socket.socket"))
        self.conn = self.sockets.return_value.__enter__.return_value
        self.context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        self.wrap = stack.enter_context(patch.object(self.context, "wrap_socket"))
        stack.enter_context(patch("ssl.create_default_context", return_value=self.context))

    def test_only_fixed_hosts_on_https_for_each_family(self):
        self.dns.return_value = []
        with redirect_stdout(io.StringIO()):
            network.main()
        self.assertCountEqual(self.dns.call_args_list, [
            call(host, 443, family, socket.SOCK_STREAM)
            for host in ("api.telegram.org", "www.reg.ru", "github.com")
            for family in (socket.AF_INET, socket.AF_INET6)
        ])
        self.sockets.assert_not_called()

    def test_dns_failure_is_distinct_from_missing_record(self):
        for code, result in [(socket.EAI_NONAME, "NO_ADDRESS"), (socket.EAI_AGAIN, "DNS")]:
            self.dns.side_effect = socket.gaierror(code, "details")
            self.assertEqual(network.inspect(HOST, "IPv6"), result)
        self.sockets.assert_not_called()

    def test_refuses_non_public_and_multicast_before_connect(self):
        for ip in ("127.0.0.1", "10.0.0.1", "169.254.169.254", "224.0.0.1", "::1", "fd00::1", "ff02::1"):
            family = socket.AF_INET6 if ":" in ip else socket.AF_INET
            self.assertEqual(network.connect(HOST, family, (ip, 443)), "NON_PUBLIC")
        self.sockets.assert_not_called()

    def test_transport_failures_do_not_reach_tls(self):
        self.conn.connect.side_effect = [socket.timeout(), OSError(errno.ENETUNREACH, "details")]
        self.assertEqual(network.connect(HOST, socket.AF_INET, V4), "TCP_TIMEOUT")
        self.assertEqual(network.connect(HOST, socket.AF_INET6, V6), "TCP_NO_ROUTE")
        self.wrap.assert_not_called()

    def test_tls_validates_hostname_and_rejects_bad_certificate(self):
        self.wrap.side_effect = ssl.SSLCertVerificationError()
        self.assertEqual(network.connect(HOST, socket.AF_INET, V4), "CERT")
        self.wrap.assert_called_once_with(self.conn, server_hostname=HOST)
        self.assertTrue(self.context.check_hostname)
        self.assertEqual(self.context.verify_mode, ssl.CERT_REQUIRED)

    def test_partial_failure_retries_a_distinct_address(self):
        second = ("1.0.0.1", 443)
        self.dns.return_value = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", addr) for addr in (V4, V4, second)]
        self.conn.connect.side_effect = [socket.timeout(), None]
        self.assertEqual(network.inspect(HOST, "IPv4"), "TCP_TIMEOUT/OK")
        self.assertEqual(self.conn.connect.call_args_list, [call(V4), call(second)])
