#!/usr/bin/env python3
"""Mailer for the preview uptime alerts (owner readiness ask, 5 Dec; option 2: its own spool and state).

  uptime-alert-mail.py deliver     one pass, run every minute by uptime-alert-mail.timer as user uptime-alert

Reads only the spool written by uptime-monitor.py. Each slot file is validated against the fixed schema (kind from the
set; integer counts within bounds; no other keys). Anything else is deleted and counted as unrecognised. At most one
email per kind per hour: a further alert of a kind mailed within the hour is deleted and counted as suppressed, and the
next email for that kind says how many were suppressed. A slot is deleted only after its email is accepted. Delivery is
bounded (30 s); a failure stops the pass and the next pass retries. SMTP settings come from the environment
(EnvironmentFile, not in the repo). Prints one fixed JSON line; never a credential, an address or an error message.
"""
import json, os, smtplib, ssl, sys, time
from email.message import EmailMessage

BASE = "/var/lib/sophomores-uptime"
SPOOL = os.path.join(BASE, "spool")
STATE = os.path.join(BASE, "state", "mail.json")
HOUR = 3600
KINDS = {
    "ready_failed": ("Preview readiness check failing",
                     "The preview readiness check (/api/health/ready) has failed on 3 consecutive minutes."),
    "five_xx": ("Preview 5xx rate high",
                "Preview nginx answered at least 5% 5xx over 5 minutes, with 20 or more requests."),
    "app_restarted": ("Preview app restarted",
                      "The preview app container restarted at least twice within 15 minutes."),
}
BOUNDS = {"count": (0, 10**6), "requests": (0, 10**7)}
ALLOWED_KEYS = {"kind", "count", "requests"}


def load_state():
    try:
        with open(STATE) as f:
            return json.load(f)
    except FileNotFoundError:
        return {"last": {}, "suppressed": {}}


def save_state(st):
    os.makedirs(os.path.dirname(STATE), mode=0o700, exist_ok=True)
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f)
    os.replace(tmp, STATE)


def validate(path):
    try:
        with open(path) as f:
            a = json.load(f)
    except (OSError, ValueError):
        return None
    if not isinstance(a, dict) or set(a) - ALLOWED_KEYS or a.get("kind") not in KINDS:
        return None
    for key, (lo, hi) in BOUNDS.items():
        if key in a and not (isinstance(a[key], int) and not isinstance(a[key], bool) and lo <= a[key] <= hi):
            return None
    return a


def send(subject, body):
    msg = EmailMessage()
    msg["From"] = os.environ["MEMBER_AUTH_SMTP_FROM"]
    msg["To"] = os.environ["UPTIME_ALERT_TO"]
    msg["Subject"] = subject
    msg.set_content(body)
    with smtplib.SMTP(os.environ["MEMBER_AUTH_SMTP_HOST"], int(os.environ.get("MEMBER_AUTH_SMTP_PORT", "587")), timeout=30) as s:
        s.starttls(context=ssl.create_default_context())
        s.login(os.environ["MEMBER_AUTH_SMTP_USERNAME"], os.environ["MEMBER_AUTH_SMTP_PASSWORD"])
        s.send_message(msg)


def deliver():
    st = load_state()
    now = int(time.time())
    counts = {"mailed": 0, "suppressed": 0, "unrecognised": 0, "retry": 0}
    names = sorted(os.listdir(SPOOL)) if os.path.isdir(SPOOL) else []
    for name in names:
        path = os.path.join(SPOOL, name)
        alert = validate(path)
        if alert is None:
            os.unlink(path)
            counts["unrecognised"] += 1
            continue
        kind = alert["kind"]
        if now - st["last"].get(kind, 0) < HOUR:
            st["suppressed"][kind] = st["suppressed"].get(kind, 0) + 1
            os.unlink(path)
            counts["suppressed"] += 1
            continue
        subject, text = KINDS[kind]
        earlier = st["suppressed"].pop(kind, 0)
        body = text + ("\n\nSuppressed since the last email: %d" % earlier if earlier else "")
        try:
            send("[Sophomores] " + subject, body)
        except Exception:
            st["suppressed"][kind] = st["suppressed"].get(kind, 0) + earlier
            counts["retry"] += 1
            break
        st["last"][kind] = now
        os.unlink(path)
        counts["mailed"] += 1
    save_state(st)
    print(json.dumps({"outcome": "ok", **counts}, sort_keys=True))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "deliver":
        print(json.dumps({"outcome": "refused", "reason": "usage: deliver"}))
        sys.exit(2)
    sys.exit(deliver())
