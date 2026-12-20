"""Сводка OUTPUT и конфигурации IPv6. Правила и адреса остаются на VPS."""
import ipaddress
import json
import re
import shlex
import socket
import subprocess


def inspect(tool):
    remaining = ["OUTPUT"]
    seen = set()
    policy = "UNKNOWN"
    while remaining:
        chain = remaining.pop()
        if chain in seen:
            continue
        if len(seen) >= 32 or not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,30}", chain):
            return "REVIEW"
        seen.add(chain)
        try:
            rules = subprocess.run([tool, "-t", "filter", "-S", chain], stdin=subprocess.DEVNULL,
                                   capture_output=True, check=True, timeout=2, text=True).stdout
        except (OSError, UnicodeError, subprocess.SubprocessError):
            return "UNKNOWN"
        for line in rules.splitlines():
            try:
                fields = shlex.split(line)
            except ValueError:
                return "REVIEW"
            if fields == ["-P", "OUTPUT", "DROP"]:
                return "DEFAULT_DROP"
            if fields == ["-P", "OUTPUT", "ACCEPT"]:
                policy = "ACCEPT_NO_DROP_FOUND"
                continue
            if fields == ["-N", chain]:
                continue
            if fields[:2] != ["-A", chain]:
                return "REVIEW"
            targets = [fields[i + 1] for i, word in enumerate(fields[:-1]) if word in ("-j", "-g")]
            if len(targets) != 1:
                return "REVIEW"
            target = targets[0]
            if target in ("REJECT", "DROP", "QUEUE", "NFQUEUE"):
                return "POSSIBLE_DROP"
            if target not in ("ACCEPT", "RETURN", "LOG", "NFLOG"):
                remaining.append(target)
    return policy


def ipv6():
    if not socket.has_ipv6:
        return "UNAVAILABLE"

    def read(*args):
        output = subprocess.run(["ip", "-j", "-6", *args], stdin=subprocess.DEVNULL,
                                capture_output=True, check=True, timeout=2).stdout
        return json.loads(output)

    try:
        interfaces = read("addr", "show", "scope", "global")
        if not any(ipaddress.ip_address(addr["local"]).is_global
                   for interface in interfaces for addr in interface.get("addr_info", [])):
            return "NO_GLOBAL_ADDRESS"
        return "DEFAULT_ROUTE" if read("route", "show", "default") else "NO_DEFAULT_ROUTE"
    except (OSError, KeyError, ValueError, subprocess.SubprocessError):
        return "UNKNOWN"


if __name__ == "__main__":
    for tool in ("iptables", "ip6tables"):
        print(tool, "OUTPUT", inspect(tool), flush=True)
    print("IPv6 CONFIG", ipv6(), flush=True)
