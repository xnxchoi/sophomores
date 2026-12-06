#!/bin/bash
# deployment/ops/production-readiness-check.sh against stubs (docker, curl, systemctl, openssl, logrotate, df) and temporary
# folders, rebuilt for every case. Proves each item's PASS and FAIL, the exit status, and that no Toss key value is printed.
# Uses GNU find (the VPS is Linux): run it in a Linux container:
#   docker run --rm -v "$PWD:/r:ro" --entrypoint bash postgres:16 /r/tests/ops/production-readiness.test.sh /r/deployment/ops/production-readiness-check.sh
set -u
CHECK="$1"
SK="test_sk_SECRETVALUE123"; CK="test_ck_CLIENTVALUE456"
pass=0; fail=0
build() { # build <root> : the stubs and a fresh ready state
  local R="$1"; rm -rf "$R"; mkdir -p "$R/bin" "$R/le/sophomores.co" "$R/le/shop.sophomores.co" "$R/backups" "$R/logrotate"
  # Lineage names are not assumed: the apex's certificate is in sophomores-wave1 (as on the VPS), the shop's in its own.
  mkdir -p "$R/le/sophomores-wave1"; rmdir "$R/le/sophomores.co" 2>/dev/null || true
  printf 'DNS:sophomores.co\nDNS:www.sophomores.co\nserved:sophomores.co\n' >"$R/le/sophomores-wave1/cert.pem"
  printf 'DNS:shop.sophomores.co\nserved:shop.sophomores.co\n' >"$R/le/shop.sophomores.co/cert.pem"
  echo x >"$R/logrotate/sophomores-production-nginx"; echo x >"$R/logrotate/sophomores-nginx-default"
  echo dump >"$R/backups/sophomores_production-20261206T000000Z.dump"; echo sum >"$R/backups/sophomores_production-20261206T000000Z.dump.sha256"
  printf 'TOSS_SECRET_KEY=%s\nTOSS_CLIENT_KEY=%s\n' "$SK" "$CK" >"$R/app.env"
  cat >"$R/bin/docker" <<'SH'
#!/bin/bash
[ "${STUB_APP:-running healthy}" = absent ] && exit 1
echo "${STUB_APP:-running healthy}"
SH
  cat >"$R/bin/curl" <<'SH'
#!/bin/bash
case "$*" in *shop.sophomores.co*) echo "${STUB_SHOP:-200}";; *"https://sophomores.co/api/health/ready"*) echo "${STUB_APEX:-200}";; *) echo 000;; esac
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
  *s_client*) h="$(sed -E 's/.*-servername ([^ ]+).*/\1/' <<<"$*")"; echo "served:${STUB_SERVED:-$h}" ;;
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
# case <want ok|bad> <name> <root> [VAR=value ...]: runs the check against <root> with the stubs and the given variables
case_run() {
  local want="$1" name="$2" R="$3"; shift 3; local out rc
  out="$(env PATH="$R/bin:$PATH" PRC_APP_ENV="$R/app.env" PRC_BACKUP_DIR="$R/backups" PRC_LE_DIR="$R/le" PRC_LOGROTATE_DIR="$R/logrotate" "$@" bash "$CHECK" 2>&1)"; rc=$?
  if [ "$want" = ok ] && [ "$rc" = 0 ]; then pass=$((pass + 1)); echo "ok   $name (exit 0)"
  elif [ "$want" = bad ] && [ "$rc" != 0 ] && grep -q '^FAIL' <<<"$out"; then pass=$((pass + 1)); echo "ok   $name (exit $rc): $(grep '^FAIL' <<<"$out" | head -1 | tr -s ' ')"
  else fail=$((fail + 1)); echo "BAD  $name: exit $rc"; sed 's/^/     /' <<<"$out"; fi
  if grep -qE "$SK|$CK" <<<"$out"; then fail=$((fail + 1)); echo "BAD  $name printed a Toss key value"; fi
}
R=/tmp/prc; build $R
case_run ok "everything ready" $R
build $R; case_run bad "app container missing" $R STUB_APP=absent
build $R; case_run bad "app unhealthy" $R "STUB_APP=running unhealthy"
build $R; case_run bad "apex not ready" $R STUB_APEX=503
build $R; case_run bad "shop not ready" $R STUB_SHOP=500
build $R; case_run bad "certificate expiring" $R STUB_CERT=expiring
build $R; case_run bad "certbot timer down" $R STUB_CERTBOT=inactive
build $R; case_run bad "disk low" $R STUB_FREE_KIB=1048576
build $R; case_run bad "key-grant tick failed" $R STUB_TICK_RES=failed
build $R; case_run bad "served certificate is not its lineage's" $R STUB_SERVED=wrong.example
build $R; printf "DNS:other.example\n" > "$R/le/shop.sophomores.co/cert.pem"; case_run bad "no lineage names the shop host" $R
build $R; case_run bad "logrotate skips a log" $R STUB_LOGROTATE=skip
build $R; echo "NFC_TAP_ENABLED=0" >>"$R/app.env"; case_run bad "NFC_TAP_ENABLED set (any value)" $R
build $R; rm -f "$R/backups"/*; case_run bad "no production dump" $R
build $R; touch -d '2026-01-01' "$R/backups/sophomores_production-20261206T000000Z.dump"; case_run bad "dump older than 26 h" $R
build $R; rm -f "$R/backups/"*.sha256; case_run bad "dump without its checksum" $R
build $R; sed -i 's/^TOSS_CLIENT_KEY=.*/TOSS_CLIENT_KEY=live_ck_MIX/' "$R/app.env"; case_run bad "Toss keys mixed (secret TEST, client LIVE)" $R
build $R; sed -i 's/^TOSS_SECRET_KEY=.*/TOSS_SECRET_KEY=live_sk_MIX/; s/^TOSS_CLIENT_KEY=.*/TOSS_CLIENT_KEY=live_ck_MIX/' "$R/app.env"; case_run ok "Toss keys both LIVE" $R
rm -rf "$R"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
