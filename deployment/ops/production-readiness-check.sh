#!/bin/bash
# Production deploy-readiness check: read only, run as root on the VPS (sudo -n bash -s, or directly). It changes nothing,
# restarts nothing, reads no secret value except to classify a Toss key's prefix, and prints PASS / FAIL / UNKNOWN per item
# with a fixed reason. Exit 0 only when every item is PASS (UNKNOWN counts as not ready). A command that cannot be read
# is never PASS: its exit status is checked as well as its output.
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

# 2. Health answers, through the ingress on the host: the apex and the shop must be ready (200). A failed curl is FAIL even
#    when it printed a code (its exit status is kept in the answer).
code() { local c rc; c="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@")"; rc=$?; if [ "$rc" = 0 ]; then echo "$c"; else echo "curl-exit-$rc"; fi; }
c="$(code --resolve sophomores.co:443:127.0.0.1 https://sophomores.co/api/health/ready)"
[ "$c" = 200 ] && report PASS health-apex "/api/health/ready 200" || report FAIL health-apex "/api/health/ready answered $c"
c="$(code --resolve shop.sophomores.co:443:127.0.0.1 https://shop.sophomores.co/api/health/ready)"
[ "$c" = 200 ] && report PASS health-shop "/api/health/ready 200" || report FAIL health-shop "/api/health/ready answered $c"

# 3. TLS: the certificate served for the host must be the one of a lineage whose SAN names that host (every such lineage is
#    tried, not only the first), and that lineage must be valid for more than CERT_DAYS days.
tls_check() { # tls_check <host>
  local host="$1" s_out served s_rc x_rc f fp matched=""
  s_out="$(timeout 10 openssl s_client -connect 127.0.0.1:443 -servername "$host" </dev/null 2>/dev/null)"; s_rc=$?
  served="$(printf '%s\n' "$s_out" | openssl x509 -noout -fingerprint -sha256 2>/dev/null)"; x_rc=$?
  if [ "$s_rc" != 0 ] || [ "$x_rc" != 0 ] || [ -z "$served" ]; then report FAIL "tls-$host" "could not read the certificate served for $host"; return; fi
  for f in "$LE_DIR"/*/cert.pem; do
    [ -f "$f" ] || continue
    openssl x509 -noout -ext subjectAltName -in "$f" 2>/dev/null | tr ',' '\n' | sed 's/^ *//' | grep -qxF "DNS:$host" || continue
    fp="$(openssl x509 -noout -fingerprint -sha256 -in "$f" 2>/dev/null)"
    if [ -n "$fp" ] && [ "$fp" = "$served" ]; then matched="$f"; break; fi
  done
  if [ -z "$matched" ]; then report FAIL "tls-$host" "the certificate served for $host is not one of the lineages whose SAN names it"; return; fi
  if openssl x509 -noout -checkend $((CERT_DAYS * 86400)) -in "$matched" >/dev/null 2>&1; then
    report PASS "tls-$host" "served and valid for more than $CERT_DAYS days ($(basename "$(dirname "$matched")"))"
  else report FAIL "tls-$host" "expires within $CERT_DAYS days or is already expired"; fi
}
tls_check sophomores.co
tls_check shop.sophomores.co

# 4. Renewal: the certbot timer is active.
[ "$(systemctl is-active certbot.timer 2>/dev/null)" = active ] && report PASS certbot-timer "active" || report FAIL certbot-timer "not active"

# 5. Backups: the newest production dump is under 26 hours old, and its .sha256 sidecar verifies that dump's digest (an empty,
#    stale or wrong sidecar fails).
listing="$(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'sophomores_production-*.dump' -printf '%T@ %f\n' 2>/dev/null)"; list_rc=$?
if [ "$list_rc" != 0 ]; then report FAIL backup-age "could not list the backup folder"
elif [ -z "$(printf '%s' "$listing" | tr -d '[:space:]')" ]; then report FAIL backup-age "no sophomores_production dump in the backup folder"
else
  newest="$(printf '%s\n' "$listing" | sort -n | tail -1)"
  mtime="${newest%% *}"; mtime="${mtime%%.*}"   # whole seconds
  age=$(( $(date +%s) - mtime ))
  f="${newest#* }"
  if [ "$age" -gt $((26 * 3600)) ]; then report FAIL backup-age "newest dump is $((age / 3600)) h old"
  elif [ ! -f "$BACKUP_DIR/$f.sha256" ]; then report FAIL backup-age "newest dump has no .sha256"
  elif ! (cd "$BACKUP_DIR" && sha256sum -c --quiet -- "$f.sha256" >/dev/null 2>&1); then report FAIL backup-age "the .sha256 does not verify the newest dump (empty, stale or wrong)"
  else report PASS backup-age "newest dump $((age / 3600)) h old, digest verified"; fi
fi

# 6. Disk: the root filesystem and the Docker data root (read from Docker, not assumed) each have more than DISK_GIB free.
free_gib() { df -Pk "$1" 2>/dev/null | awk 'NR == 2 {print int($4 / 1048576)}'; }
root_free="$(free_gib /)"
if [ -n "$root_free" ] && [ "$root_free" -gt "$DISK_GIB" ]; then report PASS disk-free "$root_free GiB free on /"
else report FAIL disk-free "${root_free:-unknown} GiB free on / (need more than $DISK_GIB)"; fi
docker_root="$(docker info --format '{{.DockerRootDir}}' 2>/dev/null)"; info_rc=$?
if [ "$info_rc" != 0 ] || [ -z "$docker_root" ]; then report FAIL docker-root-free "could not read DockerRootDir from docker info"
else
  dr_free="$(free_gib "$docker_root")"
  if [ -n "$dr_free" ] && [ "$dr_free" -gt "$DISK_GIB" ]; then report PASS docker-root-free "$dr_free GiB free on $docker_root"
  else report FAIL docker-root-free "${dr_free:-unknown} GiB free on $docker_root (need more than $DISK_GIB)"; fi
fi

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

# 9. NFC: the app's environment does not set NFC_TAP_ENABLED (any value). A scan that cannot run is UNKNOWN, never "absent".
if [ ! -r "$APP_ENV" ]; then report UNKNOWN nfc-tap-absent "app environment unreadable"
else
  grep -q '^NFC_TAP_ENABLED=' "$APP_ENV"; g=$?
  case "$g" in
    0) report FAIL nfc-tap-absent "NFC_TAP_ENABLED is set" ;;
    1) report PASS nfc-tap-absent "not set" ;;
    *) report UNKNOWN nfc-tap-absent "the app environment could not be scanned" ;;
  esac
fi

# 10. Toss: the secret and client keys are the mode TOSS_PAYMENT_MODE names (test or live), judged by prefix only; each of the
#     three settings appears once and the keys agree with the mode. No value is printed.
mode_of() { case "$1" in test_*) echo test ;; live_*) echo live ;; "") echo missing ;; *) echo other ;; esac; }
if [ ! -r "$APP_ENV" ]; then report UNKNOWN toss-keys "app environment unreadable"
else
  dup=""
  for k in TOSS_SECRET_KEY TOSS_CLIENT_KEY TOSS_PAYMENT_MODE; do
    n="$(grep -c "^$k=" "$APP_ENV" 2>/dev/null)"; [ "${n:-0}" -le 1 ] || dup="$dup $k"
  done
  sk="$(sed -nE 's/^TOSS_SECRET_KEY=(.*)$/\1/p' "$APP_ENV" | tail -1 | tr -d '"')"
  ck="$(sed -nE 's/^TOSS_CLIENT_KEY=(.*)$/\1/p' "$APP_ENV" | tail -1 | tr -d '"')"
  pm="$(sed -nE 's/^TOSS_PAYMENT_MODE=(.*)$/\1/p' "$APP_ENV" | tail -1 | tr -d '"')"
  sm="$(mode_of "$sk")"; cm="$(mode_of "$ck")"
  sk=""; ck=""
  if [ -n "$dup" ]; then report FAIL toss-keys "more than one entry for:$dup"
  elif [ "$pm" != test ] && [ "$pm" != live ]; then report FAIL toss-keys "TOSS_PAYMENT_MODE is ${pm:-missing} (need test or live)"
  elif [ "$sm" != "$pm" ] || [ "$cm" != "$pm" ]; then report FAIL toss-keys "secret key $sm, client key $cm, mode $pm (all three must agree)"
  else report PASS toss-keys "secret and client keys are $pm, as TOSS_PAYMENT_MODE says"; fi
fi

echo "production-readiness: $passes PASS, $fails not ready"
[ "$fails" = 0 ]
