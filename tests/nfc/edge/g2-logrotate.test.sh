#!/bin/bash
# G2's lr_check against real logrotate (Debian), in the VPS layout: folder deploy:deploy 0775, logs root:root 0644. A drop-in
# without "su" is skipped while logrotate -d still exits 0; lr_check must refuse it. Not part of the unit runner. Run:
#   docker run --rm -v "$PWD:/r:ro" --entrypoint bash postgres:16 /r/tests/nfc/edge/g2-logrotate.test.sh \
#     /r/deployment/ops/one-shot/20261206-nfc-edge-g2.sh
set -u
apt-get update -qq >/dev/null 2>&1 && apt-get install -y -qq logrotate >/dev/null 2>&1 || { echo "cannot install logrotate"; exit 2; }
id deploy >/dev/null 2>&1 || useradd -u 1001 -U deploy
eval "$(sed -n '/^lr_check() {$/,/^}$/p' "$1")"
type lr_check >/dev/null 2>&1 || { echo "TEST ERROR: lr_check() not found"; exit 2; }
RUN=/tmp/run; mkdir -p "$RUN"
die() { echo "DIE: $*"; exit 1; }
L=/srv/logs; mkdir -p "$L"; chown deploy:deploy "$L"; chmod 775 "$L"
for f in access.log sophomores-production-apex.access.log; do echo x >"$L/$f"; chmod 644 "$L/$f"; done
mk() { { echo "$1 {"; [ -z "$2" ] || echo "    su $2"; printf '    daily\n    rotate 30\n    compress\n    delaycompress\n    missingok\n    notifempty\n    copytruncate\n}\n'; } >"$RUN/$3"; }
pass=0; fail=0
t() { local want="$1" name="$2" got; shift 2; if ( lr_check "$@" ) >/dev/null 2>&1; then got=pass; else got=refuse; fi
  if [ "$got" = "$want" ]; then pass=$((pass + 1)); echo "ok   $name ($got)"; else fail=$((fail + 1)); echo "BAD  $name: $got, want $want"; fi; }
mk "$L/access.log" "root root" a; t pass "new drop-in with su root root" "$RUN/a" new
mk "$L/access.log" "" b; t refuse "new drop-in without su (skipped, exit 0)" "$RUN/b" new
mk "$L/sophomores-production-*.access.log" "" c; t refuse "installer C's production drop-in as installed (skipped)" "$RUN/c" production
mk "$L/sophomores-production-*.access.log" "root root" d; t pass "production drop-in repaired" "$RUN/d" production
mk "$L/nothing-*.log" "root root" e; t refuse "a drop-in that matches no log" "$RUN/e" none
echo "lrcheck-test: $pass passed, $fail failed"
[ "$fail" = 0 ]
