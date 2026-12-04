#!/usr/bin/env python3
"""Mailer for the preview uptime alerts (owner readiness ask, 5 Dec; option 2: its own spool and state).

  uptime-alert-mail.py deliver     one pass, run every minute by uptime-alert-mail.timer as user uptime-alert

Ownership: the spool (/var/lib/sophomores-uptime/spool) is written by uptime-monitor (root) and read and removed by this
user through the group uptime-alert; the mailer's own state lives in /var/lib/sophomores-uptime-mail (this user only).
One pass at a time (flock). Each spool entry is taken only if its name matches the published pattern, it is a regular
file (lstat, no symlink, opened with O_NOFOLLOW), and it is at most 1 KiB; anything else is deleted and counted as
unrecognised. The entry's fields must match the fixed schema (kind from the set; integer counts within bounds; no other
keys). At most one email per kind per hour: the send time is recorded durably BEFORE the SMTP call, and a failed send
restores the previous value. A slot is deleted only after its email is accepted. The whole pass has a 45 s wall-clock
budget; SMTP has its own 30 s bound. A failure stops the pass and the next pass retries. SMTP settings come from the
environment (EnvironmentFile, not in the repo). Prints one fixed JSON line; never a credential, an address or an error.
"""
import fcntl, json, os, re, smtplib, ssl, stat, sys, time
from email.message import EmailMessage

SPOOL = "/var/lib/sophomores-uptime/spool"
STATE_DIR = "/var/lib/sophomores-uptime-mail"
STATE = os.path.join(STATE_DIR, "mail.json")
LOCK = os.path.join(STATE_DIR, "deliver.lock")
HOUR = 3600
BUDGET = 45
MAX_BYTES = 1024
NAME_RE = re.compile(r"^\d{13}-[0-9a-f]{8}\.alert\.json$")
KINDS = {
    "ready_failed": ("Preview readiness check failing",
                     "The preview readiness check (/api/health/ready) is failing: not 200 JSON, a redirect, or no answer."),
    "five_xx": ("Preview 5xx rate high",
                "Preview nginx answered at least 5% 5xx over 5 minutes, with 20 or more requests."),
    "logs_unreadable": ("Preview log check unreadable",
                        "The nginx log check for preview failed or could not scope its lines. Nothing is assumed healthy."),
    "restart_unreadable": ("Preview app status unreadable",
                           "The preview app container could not be found once, or its restart count could not be read."),
    "app_restarted": ("Preview app restarted",
                      "The preview app container restarted at least twice within 15 minutes."),
}
BOUNDS = {"count": (0, 10**6), "requests": (0, 10**7)}
ALLOWED_KEYS = {"kind", "count", "requests"}


def load_state():
    try:
        with open(STATE) as f:
            st = json.load(f)
        if isinstance(st.get("last"), dict) and isinstance(st.get("suppressed"), dict):
            return st
    except FileNotFoundError:
        pass
    return {"last": {}, "suppressed": {}}


def save_state(st):
    os.makedirs(STATE_DIR, mode=0o700, exist_ok=True)
    tmp = os.path.join(STATE_DIR, ".mail.tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(st, f)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, STATE)


def read_entry(name):
    """The validated alert dict, or None (unrecognised)."""
    if not NAME_RE.match(name):
        return None
    path = os.path.join(SPOOL, name)
    try:
        if not stat.S_ISREG(os.lstat(path).st_mode):
            return None
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    except OSError:
        return None
    with os.fdopen(fd, "rb") as f:
        raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        return None
    try:
        a = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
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
    os.makedirs(STATE_DIR, mode=0o700, exist_ok=True)
    lock = os.open(LOCK, os.O_RDWR | os.O_CREAT, 0o600)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print(json.dumps({"outcome": "busy"}))
        return 0
    started = time.monotonic()
    st = load_state()
    now = int(time.time())
    counts = {"mailed": 0, "suppressed": 0, "unrecognised": 0, "retry": 0, "budget_stop": 0}
    names = sorted(n for n in os.listdir(SPOOL)) if os.path.isdir(SPOOL) else []
    for name in names:
        if time.monotonic() - started > BUDGET:
            counts["budget_stop"] = 1
            break
        path = os.path.join(SPOOL, name)
        alert = read_entry(name)
        if alert is None:
            if NAME_RE.match(name):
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
        earlier = st["suppressed"].get(kind, 0)
        body = text + ("\n\nSuppressed since the last email: %d" % earlier if earlier else "")
        before = (st["last"].get(kind), earlier)
        st["last"][kind] = now          # durable before the SMTP call
        st["suppressed"][kind] = 0
        save_state(st)
        try:
            send("[Sophomores] " + subject, body)
        except Exception:
            if before[0] is None:
                st["last"].pop(kind, None)
            else:
                st["last"][kind] = before[0]
            st["suppressed"][kind] = before[1]
            save_state(st)
            counts["retry"] += 1
            break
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
