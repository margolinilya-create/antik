"""Проверка HTTPS с VPS перед установкой. Не читает настройки бота."""
import http.client
import socket
import ssl
import sys
import time


HOST = "api.telegram.org"


def check():
    stage = "ENV"
    try:
        context = ssl.create_default_context()
        stage = "TCP"
        with socket.create_connection((HOST, 443), timeout=11) as conn:
            stage = "TLS"
            with context.wrap_socket(conn, server_hostname=HOST) as secured:
                stage = "HTTP"
                secured.sendall(f"GET / HTTP/1.1\r\nHost: {HOST}\r\nConnection: close\r\n\r\n".encode("ascii"))
                with http.client.HTTPResponse(secured) as response:
                    response.begin()
                    if response.status in (200, 301, 302, 307, 308):
                        return "OK"
                    return f"HTTP_{response.status}"
    except socket.gaierror:
        return "DNS"
    except ssl.SSLCertVerificationError:
        return "CERT"
    except (TimeoutError, socket.timeout):
        return stage + "_TIMEOUT"
    except (OSError, http.client.HTTPException):
        return stage


def main():
    result = check()
    if result in ("DNS", "TCP", "TCP_TIMEOUT", "TLS", "TLS_TIMEOUT", "HTTP", "HTTP_TIMEOUT"):
        time.sleep(1)
        result = check()
    print("TELEGRAM_" + result)
    return 0 if result == "OK" else 32


if __name__ == "__main__":
    sys.exit(main())
