"""Проверка исходящего HTTPS от пользователя приложения. Без бота и базы данных."""
from concurrent.futures import ThreadPoolExecutor
import errno
import ipaddress
import socket
import ssl

HOSTS = ("api.telegram.org", "www.reg.ru", "github.com")
FAMILIES = {"IPv4": socket.AF_INET, "IPv6": socket.AF_INET6}
ERRORS = {
    errno.ENETUNREACH: "NO_ROUTE", errno.EHOSTUNREACH: "UNREACHABLE",
    errno.EACCES: "DENIED", errno.EPERM: "DENIED", errno.ECONNREFUSED: "REFUSED",
    errno.ECONNRESET: "RESET", errno.ETIMEDOUT: "TIMEOUT",
}


def connect(host, family, address):
    ip = ipaddress.ip_address(address[0])
    if not ip.is_global or ip.is_multicast:
        return "NON_PUBLIC"
    stage = "TCP"
    try:
        with socket.socket(family, socket.SOCK_STREAM) as conn:
            conn.settimeout(11)
            conn.connect(address)
            stage = "TLS"
            with ssl.create_default_context().wrap_socket(conn, server_hostname=host):
                return "OK"
    except ssl.SSLCertVerificationError:
        return "CERT"
    except (TimeoutError, socket.timeout):
        return stage + "_TIMEOUT"
    except OSError as exc:
        return stage + "_" + ERRORS.get(exc.errno, "ERROR")


def inspect(host, version):
    family = FAMILIES[version]
    try:
        records = socket.getaddrinfo(host, 443, family, socket.SOCK_STREAM)
    except socket.gaierror as exc:
        return "NO_ADDRESS" if exc.errno in (socket.EAI_NONAME, getattr(socket, "EAI_NODATA", None)) else "DNS"
    # При нескольких ответах DNS отличаем частичный сбой от недоступности всех адресов.
    addresses = list(dict.fromkeys(row[4] for row in records))
    if not addresses:
        return "NO_ADDRESS"
    results = []
    for address in addresses[:2]:
        result = connect(host, family, address)
        results.append(result)
        if result == "OK":
            break
    return "/".join(dict.fromkeys(results))


def main():
    with ThreadPoolExecutor(max_workers=6) as pool:
        checks = {(host, version): pool.submit(inspect, host, version)
                  for host in HOSTS for version in FAMILIES}
        for (host, version), task in checks.items():
            print(host, version, task.result())


if __name__ == "__main__":
    main()
