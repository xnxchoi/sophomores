#!/usr/bin/env python3
# The NFC edge's effective access logging, read from `nginx -T` (installer G2, 20261206-nfc-edge-g2.sh). Read only.
#   nfc-log-check.py <nginx -T output file> [<path as nginx -T names it>=<candidate file> ...]
# A candidate replaces that file's text, so --check can validate the configuration as it will be after the change.
# Passes (exit 0) only when no server can write an NFC target to an access log:
#   - sophomores-public.conf: at http level exactly the reviewed pair (the default for every server without its own
#     access_log: non-NFC to access.log combined, NFC classes to the class-only NFC log); inside its servers and
#     locations only class-filtered per-host logs (if=$sophomores_prod_nfc_is_other) or the NFC log format;
#   - every other file (nginx.conf, the retired Hideaway sites, the preview sites, snippets): no access_log at all
#     except "access_log off", so their servers inherit the pair.
# error_log is not judged here (installer G checks no error_log is at info or debug).
import sys

PUB = "/etc/nginx/sites-enabled/sophomores-public.conf"
PAIR = [
    ["access_log", "/var/log/nginx/access.log", "combined", "if=$sophomores_prod_nfc_is_other"],
    ["access_log", "/var/log/nginx/sophomores-production-nfc.access.log", "sophomores_prod_nfc", "if=$sophomores_prod_nfc_is_nfc"],
]


def split_files(text):
    files, name, buf = {}, None, []
    for line in text.splitlines(keepends=True):
        if line.startswith("# configuration file ") and line.rstrip().endswith(":"):
            if name is not None:
                files[name] = "".join(buf)
            name, buf = line[len("# configuration file "):].rstrip()[:-1], []
        else:
            buf.append(line)
    if name is not None:
        files[name] = "".join(buf)
    return files


def statements(text):
    """(depth, [words]) for every simple directive; block openers are not returned. Quotes and comments honoured."""
    out, words, cur, depth, i, n = [], [], None, 0, 0, len(text)
    while i < n:
        c = text[i]
        if c in "\"'":
            q, i, tok = c, i + 1, []
            while i < n and text[i] != q:
                if text[i] == "\\" and i + 1 < n:
                    tok.append(text[i:i + 2]); i += 2; continue
                tok.append(text[i]); i += 1
            i += 1
            cur = (cur or "") + "".join(tok)
            continue
        if c == "#" and cur is None:
            while i < n and text[i] != "\n":
                i += 1
            continue
        if c.isspace() or c in "{};":
            if cur is not None:
                words.append(cur); cur = None
            if c == ";":
                out.append((depth, words)); words = []
            elif c == "{":
                words = []; depth += 1
            elif c == "}":
                words = []; depth -= 1
            i += 1
            continue
        cur = (cur or "") + c
        i += 1
    if depth != 0:
        raise ValueError("unbalanced braces")
    return out


def check(files):
    errs = []
    if "/etc/nginx/nginx.conf" not in files or PUB not in files:
        return ["nginx -T does not show nginx.conf and " + PUB]
    for name, text in files.items():
        try:
            allst = statements(text)
        except ValueError as e:
            errs.append(f"{name}: {e}"); continue
        if name != PUB:
            for d, w in allst:
                if w and w[0] == "access_log" and w != ["access_log", "off"]:
                    errs.append(f"{name}: an access_log of its own ({' '.join(w[1:3])})")
            continue
        top = [w for d, w in allst if d == 0 and w and w[0] == "access_log"]
        if top != PAIR:
            errs.append(f"{name}: the http-level access_log lines are not exactly the reviewed pair")
        for d, w in allst:
            if d == 0 or not w or w[0] != "access_log" or w == ["access_log", "off"]:
                continue
            fmt = w[2] if len(w) > 2 else "combined"
            if fmt == "sophomores_prod_nfc" and w[1] == "/var/log/nginx/sophomores-production-nfc.access.log":
                continue
            if fmt == "sophomores_prod" and "if=$sophomores_prod_nfc_is_other" in w[3:]:
                continue
            errs.append(f"{name}: an access_log that could record an NFC target ({' '.join(w[1:3])})")
    return errs


if __name__ == "__main__":
    # logcheck.py <nginx -T output> [<installed path>=<candidate file> ...]
    files = split_files(open(sys.argv[1], encoding="utf-8").read())
    for arg in sys.argv[2:]:
        path, cand = arg.split("=", 1)
        if path not in files:
            print(f"logcheck: {path} is not in nginx -T"); sys.exit(1)
        files[path] = open(cand, encoding="utf-8").read()
    e = check(files)
    for x in e:
        print("logcheck: " + x)
    sys.exit(1 if e else 0)
