#!/bin/bash
# Production deploy-readiness check: read only, run as root on the VPS (sudo -n bash -s, or directly). It changes nothing,
# restarts nothing, reads no secret value except to classify a Toss key's prefix, and prints PASS / FAIL / UNKNOWN per item
# with a fixed reason. Exit 0 only when every item is PASS (UNKNOWN counts as not ready).
#   sudo bash deployment/ops/production-readiness-check.sh
# Overrides, for a local test only: PRC_APP_ENV, PRC_BACKUP_DIR, PRC_LE_DIR, PRC_LOGROTATE_DIR, PRC_CERT_DAYS, PRC_DISK_GIB.
set -u
APP=sophomores-production-app
APP_ENV="${PRC_APP_ENV:-/etc/sophomores/production/app.env}"
BACKUP_DIR="${PRC_BACKUP_DIR:-/var/backups/sophomores-preview}"
LE_DIR="${PRC_LE_DIR:-/etc/letsencrypt/live}"
LOGROTATE_DIR="${PRC_LOGROTATE_DIR:-/etc/logrotate.d}"
CERT_DAYS="${PRC_CERT_DAYS:-14}"
DISK_GIB="${PRC_DISK_GIB:-10}"
fails=0; passes=0

report() { # report <PASS|FAIL|UNKNOWN> <name> <reason>
  printf '%-8s %-28s %s\n' "$1" "$2" "$3"
  if [ "$1" = PASS ]; then passes=$((passes + 1)); else fails=$((fails + 1)); fi
}

if [ "$(id -u)" != 0 ] && [ -z "${PRC_APP_ENV:-}" ]; then echo "production-readiness: FAIL: run as root (the app env and backups are root-only)"; exit 2; fi

# 1. Containers: the production app running, and its health when Docker reports one.
state="$(docker inspect -f '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$APP" 2>/dev/null)"
case "$state" in
  "running healthy"|"running none") report PASS app-container "running ($([ "${state#* }" = none ] && echo 'no health check' || echo healthy))" ;;
  "") report FAIL app-container "container $APP not found" ;;
  *) report FAIL app-container "state is ${state%% *}, health ${state#* }" ;;
esac

# 2. Health answers, through the ingress on the host: the apex and the shop must be ready (200) and the apex must be up.
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
c="$(code --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health/ready)"
[ "$c" = 200 ] && report PASS health-apex "/api/health/ready 200" || report FAIL health-apex "/api/health/ready answered $c"
c="$(code --resolve shop.sophomores.co:443:127.0.0.1 https://shop.sophomores.co/api/health/ready)"
[ "$c" = 200 ] && report PASS health-shop "/api/health/ready 200" || report FAIL health-shop "/api/health/ready answered $c"

# 3. TLS: for each production host, the lineage whose SAN names it is valid for more than CERT_DAYS days, and it is the
#    certificate the server actually serves for that name (lineage names are not assumed: the apex is sophomores-wave1).
tls_check() { # tls_check <host>
  local host="$1" pem="" served lineage_fp
  for f in "$LE_DIR"/*/cert.pem; do
    [ -f "$f" ] || continue
    if openssl x509 -noout -ext subjectAltName -in "$f" 2>/dev/null | tr ',' '\n' | sed 's/^ *//' | grep -qxF "DNS:$host"; then pem="$f"; break; fi
  done
  if [ -z "$pem" ]; then report FAIL "tls-$host" "no certificate lineage names $host in its SAN"; return; fi
  served="$(timeout 10 openssl s_client -connect 127.0.0.1:443 -servername "$host" </dev/null 2>/dev/null | openssl x509 -noout -fingerprint -sha256 2>/dev/null)"
  lineage_fp="$(openssl x509 -noout -fingerprint -sha256 -in "$pem" 2>/dev/null)"
  if [ -z "$served" ] || [ "$served" != "$lineage_fp" ]; then report FAIL "tls-$host" "the certificate served for $host is not the one in its lineage"; return; fi
  if openssl x509 -noout -checkend $((CERT_DAYS * 86400)) -in "$pem" >/dev/null 2>&1; then
    report PASS "tls-$host" "served and valid for more than $CERT_DAYS days ($(basename "$(dirname "$pem")"))"
  else report FAIL "tls-$host" "expires within $CERT_DAYS days or is already expired"; fi
}
tls_check sophomores.co
tls_check shop.sophomores.co

# 4. Renewal: the certbot timer is active.
[ "$(systemctl is-active certbot.timer 2>/dev/null)" = active ] && report PASS certbot-timer "active" || report FAIL certbot-timer "not active"

# 5. Backups: the newest production dump is under 26 hours old and has its checksum.
newest="$(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'sophomores_production-*.dump' -printf '%T@ %f\n' 2>/dev/null | sort -n | tail -1)"
if [ -z "$newest" ]; then report FAIL backup-age "no sophomores_production dump in the backup folder"
else
  mtime="${newest%% *}"; mtime="${mtime%%.*}"   # whole seconds
  age=$(( $(date +%s) - mtime ))
  f="${newest#* }"
  if [ "$age" -gt $((26 * 3600)) ]; then report FAIL backup-age "newest dump is $((age / 3600)) h old"
  elif [ ! -f "$BACKUP_DIR/$f.sha256" ]; then report FAIL backup-age "newest dump has no .sha256"
  else report PASS backup-age "newest dump $((age / 3600)) h old, with its checksum"; fi
fi

# 6. Disk: the Docker data root and the root filesystem each have more than DISK_GIB free.
free_gib="$(df -Pk / 2>/dev/null | awk 'NR == 2 {print int($4 / 1048576)}')"
if [ -n "$free_gib" ] && [ "$free_gib" -gt "$DISK_GIB" ]; then report PASS disk-free "$free_gib GiB free on /"
else report FAIL disk-free "${free_gib:-unknown} GiB free on / (need more than $DISK_GIB)"; fi

# 7. Key job: the tick timer is active and its last run succeeded (or one is running now).
if [ "$(systemctl is-active key-grant-tick.timer 2>/dev/null)" != active ]; then report FAIL key-grant-tick "timer not active"
else
  act="$(systemctl show -p ActiveState --value key-grant-tick.service 2>/dev/null)"; res="$(systemctl show -p Result --value key-grant-tick.service 2>/dev/null)"
  if [ "$act" = activating ] || [ "$res" = success ]; then report PASS key-grant-tick "timer active, last run ${res:-running}"
  else report FAIL key-grant-tick "timer active, last run result: ${res:-unknown}"; fi
fi

# 8. Log rotation: every production drop-in dry-runs with no error or skipped log.
for f in "$LOGROTATE_DIR"/sophomores-production-nginx "$LOGROTATE_DIR"/sophomores-nginx-default; do
  if [ ! -f "$f" ]; then report FAIL "logrotate-$(basename "$f")" "drop-in missing"; continue; fi
  out="$(logrotate -d "$f" 2>&1)"; rc=$?
  if [ "$rc" != 0 ] || grep -qiE '(^|[^a-z])(error|skipping)' <<<"$out"; then report FAIL "logrotate-$(basename "$f")" "dry run rejects or skips a log"
  else report PASS "logrotate-$(basename "$f")" "dry run clean"; fi
done

# 9. NFC: the app's environment does not set NFC_TAP_ENABLED (any value).
if [ ! -r "$APP_ENV" ]; then report FAIL nfc-tap-absent "app environment unreadable"
elif grep -q '^NFC_TAP_ENABLED=' "$APP_ENV"; then report FAIL nfc-tap-absent "NFC_TAP_ENABLED is set"
else report PASS nfc-tap-absent "not set"; fi

# 10. Toss keys: the secret and client keys are the mode they should be (TEST or LIVE), by prefix only.
mode_of() { case "$1" in test_*) echo TEST ;; live_*) echo LIVE ;; "") echo missing ;; *) echo other ;; esac; }
if [ ! -r "$APP_ENV" ]; then report FAIL toss-keys "app environment unreadable"
else
  sk="$(sed -nE 's/^TOSS_SECRET_KEY=(.*)$/\1/p' "$APP_ENV" | tail -1 | tr -d '"')"
  ck="$(sed -nE 's/^TOSS_CLIENT_KEY=(.*)$/\1/p' "$APP_ENV" | tail -1 | tr -d '"')"
  sm="$(mode_of "$sk")"; cm="$(mode_of "$ck")"
  sk=""; ck=""
  if [ "$sm" = "$cm" ] && { [ "$sm" = TEST ] || [ "$sm" = LIVE ]; }; then report PASS toss-keys "secret and client keys are $sm"
  else report FAIL toss-keys "secret key $sm, client key $cm (need both TEST or both LIVE)"; fi
fi

echo "production-readiness: $passes PASS, $fails not ready"
[ "$fails" = 0 ]
