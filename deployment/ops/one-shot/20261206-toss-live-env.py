#!/usr/bin/env python3
"""Validate or stage a Toss env change. Never print values or exceptions."""
import re
import sys
from pathlib import Path

KEYS = ("TOSS_PAYMENT_MODE", "TOSS_CLIENT_KEY", "TOSS_SECRET_KEY")
MODE, CLIENT, SECRET = KEYS
OPERATOR = "TOSS_LIVE_CUTOVER_OPERATOR_ID"


def valid_operator(value):
    return re.fullmatch(rb"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", value) is not None


def parse(data):
    lines = data.split(b"\n")
    values = {}
    for line in lines:
        if not line or line.startswith(b"#"):
            continue
        name, equals, value = line.partition(b"=")
        if not equals or not re.fullmatch(rb"[A-Za-z_][A-Za-z0-9_]*", name):
            raise ValueError
        name = name.decode("ascii")
        if name in values or b"\r" in value or b"\0" in value:
            raise ValueError
        values[name] = value
    return lines, values


def shape(value, mode, kind):
    return re.fullmatch(mode + b"_" + kind + rb"_[A-Za-z0-9_]{8,120}", value) is not None


def baseline(data):
    lines, env = parse(data)
    if (OPERATOR in env or env.get(MODE) != b"test" or not shape(env[CLIENT], b"test", b"gck")
            or not shape(env[SECRET], b"test", b"gsk")
            or env.get("TOSS_ORIGIN") != b"https://sophomores.co"
            or env.get("MEMBER_AUTH_ORIGIN") != b"https://sophomores.co"
            or env.get("SHOP_HOST") != b"shop.sophomores.co"
            or env.get("PREVIEW_AUTH_MODE") != b"public" or "PREVIEW_RUNTIME" in env
            or env.get("TOSS_LOCAL_TEST", b"disabled") != b"disabled"):
        raise ValueError
    return lines


def staged(data, keys, operator):
    lines = baseline(data)
    if not valid_operator(operator):
        raise ValueError
    pair = keys.removesuffix(b"\n").split(b"\n")
    if len(pair) != 2 or not shape(pair[0], b"live", b"gck") or not shape(pair[1], b"live", b"gsk"):
        raise ValueError
    updates = {key.encode(): value for key, value in zip(KEYS, (b"live", *pair))}
    lines.insert(0, OPERATOR.encode() + b"=" + operator)
    return b"\n".join(name + b"=" + updates[name] if name in updates else line
                      for line in lines for name in [line.partition(b"=")[0]])


def accepted(data):
    lines, env = parse(data)
    if (env.get(MODE) != b"live" or not shape(env[CLIENT], b"live", b"gck")
            or not shape(env[SECRET], b"live", b"gsk")):
        raise ValueError
    operator = env.get(OPERATOR)
    if operator is not None and not valid_operator(operator):
        raise ValueError
    return b"\n".join(line for line in lines if not line.startswith(OPERATOR.encode() + b"="))


if __name__ == "__main__":
    try:
        action, filename, *args = sys.argv[1:]
        data = Path(filename).read_bytes()
        if action == "check" and not args:
            baseline(data)
        elif action == "stage" and len(args) == 1:
            sys.stdout.buffer.write(staged(data, sys.stdin.buffer.read(513), args[0].encode()))
        elif action == "accept" and not args:
            sys.stdout.buffer.write(accepted(data))
        else:
            raise ValueError
    except (ValueError, KeyError, OSError):
        sys.exit("Toss mode, env, or widget-key input is invalid.")
