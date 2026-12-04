#!/usr/bin/env python3
"""Mailer for the preview uptime alerts (owner readiness ask, 5 Dec; option 2: its own spool and state).

  uptime-alert-mail.py deliver     one pass, run every minute by uptime-alert-mail.timer as user uptime-alert

Ownership: the spool (/var/lib/sophomores-uptime/spool) is written by uptime-monitor (root); this user reads and removes
entries through the group. The mailer's state is in /var/lib/sophomores-uptime-mail, owned by this user only.

Pass rules:
- one pass at a time (flock); a 45 s alarm inside the process; RuntimeMaxSec in the unit is the hard limit.
- an entry is taken only if its name matches the published pattern, it opens with O_NOFOLLOW, its fstat says regular
  file, it is at most 1 KiB, its kind is a string from the fixed set, and its other keys are integers within bounds.
  Anything else is deleted (if the name matches) and counted as unrecognised.
- at most one email per kind per hour. The reservation (send time) is written durably BEFORE any SMTP step.
- SMTP outcomes, decided by the stage that failed:
  not accepted (provable): connect, STARTTLS, AUTH, or a MAIL/RCPT refusal, all before DATA. The reservation is restored
  and the entry stays for the next pass.
  accepted: DATA returned 250. The entry is removed.
  unknown: anything at or after DATA, or the budget ran out there. The reservation is kept and the entry is removed, so
  a possibly delivered alert is never sent again within the hour.
The hard limit on the whole run is RuntimeMaxSec in uptime-alert-mail.service, which the service manager enforces.
The 45 s alarm inside the process is best-effort: it stops Python-level work, not a blocked system call.
Prints one fixed JSON line; never a credential, an address or an error message.
"""
import fcntl, json, os, re, signal, smtplib, ssl, stat, sys, time
from email.message import EmailMessage

SPOOL = "/var/lib/sophomores-uptime/spool"
STATE_DIR = "/var/lib/sophomores-uptime-mail"
STATE = os.path.join(STATE_DIR, "mail.json")
LOCK = os.path.join(STATE_DIR, "deliver.lock")
HOUR = 3600
BUDGET = 45
SMTP_TIMEOUT = 30
MAX_BYTES = 1024
NAME_RE = re.compile(r"^\d{13}-[0-9a-f]{8}\.alert\.json$")
KINDS = {
    "ready_failed": ("Preview readiness check failing",
                     "The preview readiness check (/api/health/ready) failed: not 200 JSON {\"ok\": true}, a redirect, or no answer."),
    "restart_unreadable": ("Preview app status unreadable",
                           "The preview app container could not be found exactly once, or its restart count could not be read."),
    "app_restarted": ("Preview app restarted",
                      "The preview app container restarted since the last check."),
}
BOUNDS = {"count": (0, 10**6)}
ALLOWED_KEYS = {"kind", "count"}


class Budget(Exception):
    pass


def _alarm(signum, frame):
    raise Budget()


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
    try:
        fd = os.open(os.path.join(SPOOL, name), os.O_RDONLY | os.O_NOFOLLOW)
    except OSError:
        return None
    with os.fdopen(fd, "rb") as f:
        if not stat.S_ISREG(os.fstat(f.fileno()).st_mode):
            return None
        raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        return None
    try:
        a = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        return None
    if not isinstance(a, dict) or set(a) - ALLOWED_KEYS:
        return None
    if not isinstance(a.get("kind"), str) or a["kind"] not in KINDS:
        return None
    for key, (lo, hi) in BOUNDS.items():
        if key in a and not (isinstance(a[key], int) and not isinstance(a[key], bool) and lo <= a[key] <= hi):
            return None
    return a


def prepare(kind, earlier):
    """Reads the SMTP settings and builds the message. Runs BEFORE the reservation; any failure here is provably not
    accepted, because nothing has been sent. Returns the settings and the message."""
    cfg = {
        "host": os.environ["MEMBER_AUTH_SMTP_HOST"],
        "port": int(os.environ.get("MEMBER_AUTH_SMTP_PORT", "587")),
        "sender": os.environ["MEMBER_AUTH_SMTP_FROM"],
        "recipient": os.environ["UPTIME_ALERT_TO"],
        "user": os.environ["MEMBER_AUTH_SMTP_USERNAME"],
        "password": os.environ["MEMBER_AUTH_SMTP_PASSWORD"],
    }
    if not cfg["host"] or not cfg["sender"] or not cfg["recipient"] or not cfg["user"] or not cfg["password"]:
        raise ValueError("empty SMTP setting")
    subject, text = KINDS[kind]
    body = text + ("\n\nSuppressed since the last email: %d" % earlier if earlier else "")
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = cfg["sender"], cfg["recipient"], "[Sophomores] " + subject
    msg.set_content(body)
    return cfg, msg


def send_mail(cfg, msg):
    """'not_accepted' (provable, before DATA), 'accepted' (250 after DATA), or 'unknown' (at or after DATA)."""
    host, port, sender, recipient = cfg["host"], cfg["port"], cfg["sender"], cfg["recipient"]
    stage = "connect"
    smtp = None
    try:
        smtp = smtplib.SMTP(host, port, timeout=SMTP_TIMEOUT)
        smtp.ehlo()
        stage = "starttls"
        smtp.starttls(context=ssl.create_default_context())
        smtp.ehlo()
        stage = "auth"
        smtp.login(cfg["user"], cfg["password"])
        stage = "mail"
        code, _ = smtp.mail(sender)
        if code != 250:
            return "not_accepted"
        stage = "rcpt"
        code, _ = smtp.rcpt(recipient)
        if code not in (250, 251):
            return "not_accepted"
        stage = "data"
        code, _ = smtp.data(msg.as_bytes())
        return "accepted" if code == 250 else "unknown"
    except Budget:
        return "not_accepted" if stage in ("connect", "starttls", "auth", "mail", "rcpt") else "unknown"
    except Exception:
        return "not_accepted" if stage in ("connect", "starttls", "auth", "mail", "rcpt") else "unknown"
    finally:
        if smtp is not None:
            try:
                smtp.close()
            except Exception:
                pass


def earlier_count(st, kind):
    return st["suppressed"].get(kind, 0)


def deliver():
    os.makedirs(STATE_DIR, mode=0o700, exist_ok=True)
    lock = os.open(LOCK, os.O_RDWR | os.O_CREAT, 0o600)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print(json.dumps({"outcome": "busy"}))
        return 0
    counts = {"mailed": 0, "suppressed": 0, "unrecognised": 0, "not_accepted": 0, "unknown": 0, "budget": 0}
    signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(BUDGET)
    try:
        st = load_state()
        now = int(time.time())
        names = sorted(os.listdir(SPOOL)) if os.path.isdir(SPOOL) else []
        for name in names:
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
            try:
                cfg, msg = prepare(kind, earlier_count(st, kind))
            except Exception:
                counts["not_accepted"] += 1  # preparation failed before any reservation or send: nothing was sent
                break
            earlier = st["suppressed"].get(kind, 0)
            before_last, before_sup = st["last"].get(kind), earlier
            st["last"][kind] = now            # reservation, durable before any SMTP step
            st["suppressed"][kind] = 0
            save_state(st)
            outcome = send_mail(cfg, msg)
            if outcome == "not_accepted":
                if before_last is None:
                    st["last"].pop(kind, None)
                else:
                    st["last"][kind] = before_last
                st["suppressed"][kind] = before_sup
                save_state(st)
                counts["not_accepted"] += 1
                break
            if outcome == "unknown":
                counts["unknown"] += 1
            else:
                counts["mailed"] += 1
            os.unlink(path)
    except Budget:
        counts["budget"] = 1
    finally:
        signal.alarm(0)
    save_state(st) if "st" in locals() else None
    print(json.dumps({"outcome": "ok", **counts}, sort_keys=True))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "deliver":
        print(json.dumps({"outcome": "refused", "reason": "usage: deliver"}))
        sys.exit(2)
    sys.exit(deliver())
