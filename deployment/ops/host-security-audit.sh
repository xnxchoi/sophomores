#!/bin/bash
# Host security audit: read only, run by hand as root on the VPS (sudo bash deployment/ops/host-security-audit.sh). It changes
# nothing, restarts nothing, and is not scheduled. It prints one PASS / WARN / FAIL line per item with a fixed reason, and
# indented lines only for names and rules (listening ports, sudoers rules, backup file names and ages). It prints no secret
# value, no file contents and no key material. Exit 1 only when a FAIL is printed; a WARN is a decision for a person.
# Overrides, for the local test only: AUDIT_BACKUP_ROOT, AUDIT_SUDOERS, AUDIT_SUDOERS_DIR, AUDIT_CRON_DIRS, AUDIT_APT_CONF.
set -u
BACKUP_ROOT="${AUDIT_BACKUP_ROOT:-/var/backups}"
SUDOERS="${AUDIT_SUDOERS:-/etc/sudoers}"
SUDOERS_DIR="${AUDIT_SUDOERS_DIR:-/etc/sudoers.d}"
CRON_DIRS="${AUDIT_CRON_DIRS:-/etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/crontab /etc/systemd/system}"
APT_CONF="${AUDIT_APT_CONF:-/etc/apt/apt.conf.d/20auto-upgrades}"
passes=0; warns=0; fails=0

line() { # line <PASS|WARN|FAIL> <name> <reason>
  printf '%-5s %-22s %s\n' "$1" "$2" "$3"
  case "$1" in PASS) passes=$((passes + 1)) ;; WARN) warns=$((warns + 1)) ;; FAIL) fails=$((fails + 1)) ;; esac
}

# 1. Listening sockets bound beyond loopback. Expected public: 22 (ssh), 80 and 443 (ingress). A database or the Docker API
#    bound publicly is a FAIL; any other public port is a WARN until someone names it.
listeners="$(ss -H -tuln 2>/dev/null)"; rc=$?
if [ "$rc" != 0 ]; then line FAIL listening-ports "ss could not list sockets"
else
  pub="$(awk '{ addr=$5; port=addr; sub(/.*:/, "", port); host=addr; sub(/:[^:]*$/, "", host);
       if (host ~ /^127\./ || host == "[::1]" || host == "::1") next; print $1 "/" port }' <<<"$listeners" | sort -u | tr '\n' ' ')"
  bad=""; odd=""
  for p in $pub; do
    case "${p#*/}" in 22|80|443) ;; 5432|2375|2376) bad="$bad $p" ;; *) odd="$odd $p" ;; esac
  done
  if [ -n "$bad" ]; then line FAIL listening-ports "publicly bound, must not be:$bad"
  elif [ -n "$odd" ]; then line WARN listening-ports "publicly bound beyond 22, 80, 443:$odd"
  else line PASS listening-ports "publicly bound: 22, 80, 443 only"; fi
fi

# 2. Containers that publish a port on all interfaces (names and ports only).
dk="$(docker ps --format '{{.Names}}|{{.Ports}}' 2>/dev/null)"; rc=$?
if [ "$rc" != 0 ]; then line WARN docker-published "docker ps could not run, so published ports are not checked"
else
  pubdk="$(awk -F'|' '$2 ~ /0\.0\.0\.0:|\[::\]:/ { print $1 }' <<<"$dk")"
  if [ -z "$pubdk" ]; then line PASS docker-published "no container publishes on all interfaces"
  else
    dbad="$(grep -E '0\.0\.0\.0:(5432|2375|2376)->|\[::\]:(5432|2375|2376)->' <<<"$dk" | awk -F'|' '{print $1}')"
    if [ -n "$dbad" ]; then line FAIL docker-published "a database or Docker API is published on all interfaces:"; sed 's/^/      /' <<<"$dbad"
    else line WARN docker-published "containers publish on all interfaces (review each):"; sed 's/^/      /' <<<"$pubdk"; fi
  fi
fi

# 3. Firewall. A ufw or nftables ruleset is the expected evidence; iptables is not inspected.
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q 'Status: active'; then line PASS firewall "ufw is active"
elif command -v nft >/dev/null 2>&1 && nft list ruleset 2>/dev/null | grep -q 'hook input'; then line PASS firewall "nftables has an input hook (check its policy)"
else line WARN firewall "no active ufw or nftables input rules found (iptables not inspected)"; fi

# 4. sshd effective settings: only the three keys asked for are read, and only their values are printed.
sshd_cfg="$(sshd -T 2>/dev/null)"; rc=$?
if [ "$rc" != 0 ]; then line FAIL sshd-config "sshd -T could not read the effective configuration"
else
  pa="$(awk '$1 == "passwordauthentication" { print $2 }' <<<"$sshd_cfg")"
  pr="$(awk '$1 == "permitrootlogin" { print $2 }' <<<"$sshd_cfg")"
  au="$(awk '$1 == "allowusers" { $1 = ""; sub(/^ /, ""); print }' <<<"$sshd_cfg")"
  if [ "$pa" = no ]; then line PASS ssh-password "PasswordAuthentication no"
  else line FAIL ssh-password "PasswordAuthentication is ${pa:-unset}"; fi
  case "$pr" in
    no|prohibit-password|forced-commands-only) line PASS ssh-root "PermitRootLogin $pr" ;;
    *) line FAIL ssh-root "PermitRootLogin is ${pr:-unset}" ;;
  esac
  if [ -n "$au" ]; then line PASS ssh-users "AllowUsers: $au"; else line WARN ssh-users "no AllowUsers restriction (any account may log in)"; fi
fi

# 5. Sudo rights that need no password. Rules are printed as written (names and rules, no values); the file names show where.
nopw_files="$(grep -l 'NOPASSWD' "$SUDOERS" "$SUDOERS_DIR"/* 2>/dev/null | tr '\n' ' ')"
if [ -z "$nopw_files" ]; then line PASS sudoers-nopasswd "no NOPASSWD rules"
else
  line WARN sudoers-nopasswd "NOPASSWD rules in: $nopw_files"
  grep -h 'NOPASSWD' "$SUDOERS" "$SUDOERS_DIR"/* 2>/dev/null | sed 's/^/      /'
fi

# 6. Unattended security updates: the package is installed and the periodic upgrade is switched on.
if dpkg -s unattended-upgrades >/dev/null 2>&1 && grep -q 'Unattended-Upgrade "1"' "$APT_CONF" 2>/dev/null; then line PASS auto-updates "unattended-upgrades installed and enabled"
else line WARN auto-updates "unattended-upgrades is not installed or not enabled"; fi

# 7. fail2ban running.
if [ "$(systemctl is-active fail2ban 2>/dev/null)" = active ]; then line PASS fail2ban "active"
else line WARN fail2ban "not active"; fi

# 8. Backups: the newest files under the backup root (names and ages only). A FAIL when there are none; a WARN past 26 hours.
listing="$(find "$BACKUP_ROOT" -maxdepth 2 -type f -printf '%Ts %p\n' 2>/dev/null | sort -rn | head -5)"
if [ -z "$listing" ]; then line FAIL backups "no backup files under $BACKUP_ROOT"
else
  now="$(date +%s)"; newest="${listing%%$'\n'*}"; age_h=$(( (now - ${newest%% *}) / 3600 ))
  if [ "$age_h" -gt 26 ]; then line WARN backups "newest backup file is ${age_h} h old (five newest below)"
  else line PASS backups "newest backup file is ${age_h} h old (five newest below)"; fi
  awk -v now="$now" '{ printf "      %d h  %s\n", (now - int($1)) / 3600, $2 }' <<<"$listing"
fi

# 9. Off-host copy: a heuristic. It looks for a cron entry or systemd unit that names a copy tool. It cannot prove a copy works.
copyjob="$(grep -rlIE 'rclone|restic|s3cmd|aws s3|rsync ' $CRON_DIRS 2>/dev/null | head -10 | tr '\n' ' ')"
if [ -n "$copyjob" ]; then line PASS offhost-copy "a copy job is named in: $copyjob (its target is not checked)"
else line WARN offhost-copy "no cron or systemd unit names a copy tool (rclone, restic, s3, rsync)"; fi

echo "host-security-audit: $passes PASS, $warns WARN, $fails FAIL (a WARN is a decision for a person)"
[ "$fails" = 0 ]
