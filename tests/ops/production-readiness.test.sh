#!/bin/bash
# deployment/ops/production-readiness-check.sh against stubs (docker, curl, systemctl, openssl, logrotate, df) and temporary
# folders, rebuilt for every case. Proves each item's PASS and FAIL, the exit status, and that no Toss key value is printed.
# Uses GNU find and sha256sum (the VPS is Linux): run it in a Linux container:
#   docker run --rm -v "$PWD:/r:ro" --entrypoint bash postgres:16 /r/tests/ops/production-readiness.test.sh /r/deployment/ops/production-readiness-check.sh
set -u
CHECK="$1"
SK="test_sk_SECRETVALUE123"; CK="test_ck_CLIENTVALUE456"
DUMP=sophomores_production-20261206T000000Z.dump
pass=0; fail=0
build() { # build <root> : the stubs and a fresh ready state
  local R="$1"; rm -rf "$R"; mkdir -p "$R/bin" "$R/le/sophomores-wave1" "$R/le/shop.sophomores.co" "$R/backups" "$R/logrotate"
  # Lineage names are not assumed: the apex's certificate is in sophomores-wave1 (as on the VPS), the shop's in its own.
  printf 'DNS:sophomores.co\nDNS:www.sophomores.co\nserved:sophomores.co\n' >"$R/le/sophomores-wave1/cert.pem"
  printf 'DNS:shop.sophomores.co\nserved:shop.sophomores.co\n' >"$R/le/shop.sophomores.co/cert.pem"
  echo x >"$R/logrotate/sophomores-production-nginx"; echo x >"$R/logrotate/sophomores-nginx-default"
  echo dump >"$R/backups/$DUMP"; (cd "$R/backups" && sha256sum -- "$DUMP" >"$DUMP.sha256")
  printf 'TOSS_SECRET_KEY=%s\nTOSS_CLIENT_KEY=%s\nTOSS_PAYMENT_MODE=test\n' "$SK" "$CK" >"$R/app.env"
  cat >"$R/bin/docker" <<'SH'
#!/bin/bash
if [ "$1" = info ]; then [ "${STUB_INFO_RC:-0}" = 0 ] && echo /var/lib/docker; exit "${STUB_INFO_RC:-0}"; fi
[ "${STUB_APP:-running healthy}" = absent ] && exit 1
echo "${STUB_APP:-running healthy}"
SH
  cat >"$R/bin/curl" <<'SH'
#!/bin/bash
case "$*" in *shop.sophomores.co*) echo "${STUB_SHOP:-200}";; *"https://sophomores.co/api/health/ready"*) echo "${STUB_APEX:-200}";; *) echo 000;; esac
exit "${STUB_CURL_RC:-0}"
SH
  cat >"$R/bin/systemctl" <<'SH'
#!/bin/bash
case "$*" in
  *"is-active certbot.timer"*) echo "${STUB_CERTBOT:-active}" ;;
  *"is-active key-grant-tick.timer"*) echo "${STUB_TICK_TIMER:-active}" ;;
  *"ActiveState"*) echo "${STUB_TICK_ACT:-inactive}" ;;
  *"Result"*) echo "${STUB_TICK_RES:-success}" ;;
esac
SH
  cat >"$R/bin/openssl" <<'SH'
#!/bin/bash
# s_client serves the host's own name (STUB_SERVED overrides it); x509 reads a file (-in) or stdin
case "$*" in
  *s_client*) h="$(sed -E 's/.*-servername ([^ ]+).*/\1/' <<<"$*")"; echo "served:${STUB_SERVED:-$h}"; exit "${STUB_S_CLIENT_RC:-0}" ;;
  *subjectAltName*) cat "${!#}" ;;
  *-checkend*) [ "${STUB_CERT:-ok}" = ok ] ;;
  *-fingerprint*)
    if [[ "$*" == *" -in "* ]]; then grep -m1 '^served:' "${!#}" | sed 's/^/SHA256 Fingerprint=/'
    else grep -m1 '^served:' | sed 's/^/SHA256 Fingerprint=/'; fi ;;
esac
SH
  cat >"$R/bin/logrotate" <<'SH'
#!/bin/bash
if [ "${STUB_LOGROTATE:-clean}" = skip ]; then echo 'error: skipping "/x/access.log" because parent directory has insecure permissions'; fi
exit 0
SH
  cat >"$R/bin/df" <<'SH'
#!/bin/bash
printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/x 1000 1 %s 1%% /\n' "${STUB_FREE_KIB:-20971520}"
SH
  chmod +x "$R/bin/"*
}
# case_run <want ok|bad> <name> <root> [VAR=value ...]: runs the check with the stubs and the given variables; later VAR=value wins
case_run() {
  local want="$1" name="$2" R="$3"; shift 3; local out rc
  out="$(env PATH="$R/bin:$PATH" PRC_APP_ENV="$R/app.env" PRC_BACKUP_DIR="$R/backups" PRC_LE_DIR="$R/le" PRC_LOGROTATE_DIR="$R/logrotate" "$@" bash "$CHECK" 2>&1)"; rc=$?
  if [ "$want" = ok ] && [ "$rc" = 0 ]; then pass=$((pass + 1)); echo "ok   $name (exit 0)"
  elif [ "$want" = bad ] && [ "$rc" != 0 ] && grep -q '^FAIL' <<<"$out"; then pass=$((pass + 1)); echo "ok   $name (exit $rc): $(grep '^FAIL' <<<"$out" | head -1 | tr -s ' ')"
  else fail=$((fail + 1)); echo "BAD  $name: exit $rc"; sed 's/^/     /' <<<"$out"; fi
  if grep -qE "$SK|$CK" <<<"$out"; then fail=$((fail + 1)); echo "BAD  $name printed a Toss key value"; fi
}
# case_line <pattern> <name> <root> [VAR=value ...]: the run must exit non-zero and print a line matching <pattern>
case_line() {
  local pat="$1" name="$2" R="$3"; shift 3; local out rc
  out="$(env PATH="$R/bin:$PATH" PRC_APP_ENV="$R/app.env" PRC_BACKUP_DIR="$R/backups" PRC_LE_DIR="$R/le" PRC_LOGROTATE_DIR="$R/logrotate" "$@" bash "$CHECK" 2>&1)"; rc=$?
  if [ "$rc" != 0 ] && grep -qE "$pat" <<<"$out"; then pass=$((pass + 1)); echo "ok   $name (exit $rc): $(grep -E "$pat" <<<"$out" | head -1 | tr -s ' ')"
  else fail=$((fail + 1)); echo "BAD  $name: exit $rc, wanted a line matching $pat"; sed 's/^/     /' <<<"$out"; fi
  if grep -qE "$SK|$CK" <<<"$out"; then fail=$((fail + 1)); echo "BAD  $name printed a Toss key value"; fi
}
R=/tmp/prc; build $R
case_run ok "everything ready" $R
build $R; case_run bad "app container missing" $R STUB_APP=absent
build $R; case_run bad "app unhealthy" $R "STUB_APP=running unhealthy"
build $R; case_run bad "apex not ready" $R STUB_APEX=503
build $R; case_run bad "shop not ready" $R STUB_SHOP=500
build $R; case_run bad "health curl exits non-zero after printing 200" $R STUB_APEX=200 STUB_SHOP=200 STUB_CURL_RC=28
build $R; case_run bad "certificate expiring" $R STUB_CERT=expiring
build $R; case_run bad "certbot timer down" $R STUB_CERTBOT=inactive
build $R; case_run bad "disk low" $R STUB_FREE_KIB=1048576
build $R; case_run bad "docker root cannot be read" $R STUB_INFO_RC=1
build $R; case_run bad "key-grant tick failed" $R STUB_TICK_RES=failed
build $R; case_run bad "served certificate is not its lineage's" $R STUB_SERVED=wrong.example
build $R; case_run bad "served-certificate read fails" $R STUB_S_CLIENT_RC=1
build $R; printf "DNS:other.example\n" > "$R/le/shop.sophomores.co/cert.pem"; case_run bad "no lineage names the shop host" $R
build $R; mkdir -p "$R/le/shop-old"; printf 'DNS:shop.sophomores.co\nserved:old.example\n' >"$R/le/shop-old/cert.pem"; case_run ok "two lineages name the shop; the served one is the second" $R
build $R; case_run bad "logrotate skips a log" $R STUB_LOGROTATE=skip
build $R; echo "NFC_TAP_ENABLED=0" >>"$R/app.env"; case_run bad "NFC_TAP_ENABLED set (any value)" $R
build $R; rm -f $R/app.env; mkdir "$R/app.env"; case_line '^UNKNOWN +nfc-tap-absent' "NFC flag scan cannot run (not absent)" $R
build $R; rm -f "$R/backups"/*; case_run bad "no production dump" $R
build $R; case_line '^FAIL +backup-age +could not list' "backup folder cannot be listed" $R PRC_BACKUP_DIR="$R/missing"
build $R; touch -d '2026-01-01' "$R/backups/$DUMP"; case_run bad "dump older than 26 h" $R
build $R; rm -f "$R/backups"/*.sha256; case_run bad "dump without its checksum" $R
build $R; : > "$R/backups/$DUMP.sha256"; case_run bad "empty checksum sidecar" $R
build $R; echo changed > "$R/backups/$DUMP"; case_run bad "stale checksum (dump changed after its sidecar)" $R
build $R; sed -i 's/^TOSS_CLIENT_KEY=.*/TOSS_CLIENT_KEY=live_ck_MIX/' "$R/app.env"; case_run bad "Toss keys mixed (secret TEST, client LIVE)" $R
build $R; sed -i '/^TOSS_PAYMENT_MODE=/d' "$R/app.env"; case_run bad "TOSS_PAYMENT_MODE missing" $R
build $R; echo "TOSS_CLIENT_KEY=test_ck_OTHER" >>"$R/app.env"; case_run bad "Toss setting duplicated" $R
build $R; sed -i 's/^TOSS_PAYMENT_MODE=.*/TOSS_PAYMENT_MODE=live/' "$R/app.env"; case_run bad "TEST keys with mode live" $R
build $R; sed -i 's/^TOSS_SECRET_KEY=.*/TOSS_SECRET_KEY=live_sk_MIX/; s/^TOSS_CLIENT_KEY=.*/TOSS_CLIENT_KEY=live_ck_MIX/; s/^TOSS_PAYMENT_MODE=.*/TOSS_PAYMENT_MODE=live/' "$R/app.env"; case_run ok "Toss keys and mode all LIVE" $R
rm -rf "$R"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
