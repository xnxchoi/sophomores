#!/bin/bash
# Host security audit: read only, run by hand as root on the VPS (sudo bash deployment/ops/host-security-audit.sh). It changes
# nothing, restarts nothing, and is not scheduled. It prints one line per item: PASS, WARN, FAIL, UNKNOWN (the evidence could
# not be read, nothing is claimed) or UNVERIFIED (a claim that only an off-host receipt could prove). Lines carry fixed labels
# and counts only: no raw configuration line, no account or principal name, no AllowUsers entry, no sudoers command argument,
# no file content and no key material. Exit 1 only when a FAIL is printed. WARN, UNKNOWN and UNVERIFIED are for a person.
# Contract: deployment/VPS-OPS.md (sshd keys only, no root login). Overrides, for the local test only: AUDIT_BACKUP_ROOT,
# AUDIT_OUTBOX, AUDIT_SUDOERS, AUDIT_SUDOERS_DIR, AUDIT_CRON_DIRS.
set -u
BACKUP_ROOT="${AUDIT_BACKUP_ROOT:-/var/backups/sophomores-preview}"
OUTBOX="${AUDIT_OUTBOX:-/var/backups/sophomores-preview-outbox}"
SUDOERS="${AUDIT_SUDOERS:-/etc/sudoers}"
SUDOERS_DIR="${AUDIT_SUDOERS_DIR:-/etc/sudoers.d}"
CRON_DIRS="${AUDIT_CRON_DIRS:-/etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/crontab /etc/systemd/system}"
pass=0; warn=0; unk=0; fail=0

emit() { # emit <PASS|WARN|UNKNOWN|UNVERIFIED|FAIL> <name> <reason>
  printf '%-12s %-26s %s\n' "$1" "$2" "$3"
  case "$1" in PASS) pass=$((pass + 1)) ;; WARN) warn=$((warn + 1)) ;; UNKNOWN|UNVERIFIED) unk=$((unk + 1)) ;; FAIL) fail=$((fail + 1)) ;; esac
}
# getkey <key> <sshd -T output>: the value of one key, printed; empty when absent
getkey() { awk -v k="$1" '$1 == k { print $2; exit }' <<<"$2"; }

# 1. Listening sockets beyond loopback. Expected: 22 (ssh), 80 and 443 (ingress). A database or the Docker API is a FAIL.
if ! command -v ss >/dev/null 2>&1; then emit UNKNOWN listening-ports "ss is not installed"
else
  listeners="$(ss -H -tuln 2>/dev/null)"; rc=$?
  if [ "$rc" != 0 ]; then emit UNKNOWN listening-ports "ss could not list sockets"
  else
    pubs="$(awk '{ addr = $5; port = addr; sub(/.*:/, "", port); host = addr; sub(/:[^:]*$/, "", host);
         if (host ~ /^127\./ || host == "[::1]" || host == "::1") next; print $1 "/" port }' <<<"$listeners" | sort -u | tr '\n' ' ')"
    bad=""; odd=""
    for p in $pubs; do
      case "${p#*/}" in 22|80|443) ;; 5432|2375|2376) bad="$bad $p" ;; *) odd="$odd $p" ;; esac
    done
    if [ -n "$bad" ]; then emit FAIL listening-ports "publicly bound, must not be:$bad"
    elif [ -n "$odd" ]; then emit WARN listening-ports "publicly bound beyond 22, 80, 443:$odd"
    else emit PASS listening-ports "publicly bound: 22, 80, 443 only"; fi
  fi
fi

# 2. Container port bindings. Every published host binding is classified: loopback is fine; a port range that covers the
#    database or Docker API ports on any non-loopback address (IPv4, IPv6 or a specific address) is a FAIL; 80 and 443 are
#    fine; anything else on a non-loopback address is a WARN. Container names are printed, nothing else.
dk="$(docker ps --format '{{.Names}}|{{.Ports}}' 2>/dev/null)"; rc=$?
if [ "$rc" != 0 ]; then emit UNKNOWN docker-published "docker ps could not run"
else
  dfail=""; dwarn=""
  while IFS='|' read -r name ports; do
    [ -n "$name" ] || continue
    IFS=',' read -ra toks <<<"$ports"
    for t in "${toks[@]}"; do
      t="${t# }"
      [[ "$t" =~ ^(.+):([0-9]+(-[0-9]+)?)-\>.*$ ]] || continue
      ip="${BASH_REMATCH[1]}"; range="${BASH_REMATCH[2]}"
      case "$ip" in 127.*|"[::1]"|::1) continue ;; esac
      lo="${range%-*}"; hi="${range#*-}"
      hit=0; for p in 5432 2375 2376; do if [ "$lo" -le "$p" ] && [ "$p" -le "$hi" ]; then hit=1; fi; done
      if [ "$hit" = 1 ]; then dfail="$dfail $name"
      elif [ "$lo" = "$hi" ] && { [ "$lo" = 80 ] || [ "$lo" = 443 ]; }; then :
      else dwarn="$dwarn $name:$range"; fi
    done
  done <<<"$dk"
  if [ -n "$dfail" ]; then emit FAIL docker-published "database or Docker API bound beyond loopback in:$dfail"
  elif [ -n "$dwarn" ]; then emit WARN docker-published "bound beyond loopback, review each:$dwarn"
  else emit PASS docker-published "no container bound beyond loopback except 80 and 443"; fi
fi

# 3. Firewall: ufw with a deny default on incoming, or an nftables input chain whose policy is drop. Anything else is a WARN.
if command -v ufw >/dev/null 2>&1 && ufw status verbose 2>/dev/null | grep -q '^Status: active'; then
  if ufw status verbose 2>/dev/null | grep -q 'Default: deny (incoming)'; then emit PASS firewall "ufw active, incoming default deny"
  else emit WARN firewall "ufw active, incoming default is not deny"; fi
elif command -v nft >/dev/null 2>&1 && ruleset="$(nft list ruleset 2>/dev/null)" && grep -q 'hook input' <<<"$ruleset"; then
  if grep -q 'policy drop' <<<"$ruleset"; then emit PASS firewall "nftables input chain, policy drop"
  else emit WARN firewall "nftables input chain present, policy drop not verified"; fi
else emit WARN firewall "no active ufw or nftables input rules found (iptables not inspected)"; fi

# 4. sshd, evaluated per context as sshd does (sshd -T -C user, host, addr). The contract (VPS-OPS.md) is keys only and no root
#    login. Contexts checked: root and deploy at localhost (127.0.0.1). Every other Match context is labelled, not checked.
if ! command -v sshd >/dev/null 2>&1; then emit UNKNOWN sshd-config "sshd is not installed"
else
  rootcfg="$(sshd -T -C user=root,host=localhost,addr=127.0.0.1 2>/dev/null)"; r1=$?
  depcfg="$(sshd -T -C user=deploy,host=localhost,addr=127.0.0.1 2>/dev/null)"; r2=$?
  if [ "$r1" != 0 ] || [ "$r2" != 0 ]; then emit UNKNOWN sshd-config "sshd -T could not read the effective configuration"
  else
    pr="$(getkey permitrootlogin "$rootcfg")"; rkb="$(getkey kbdinteractiveauthentication "$rootcfg")"
    if [ "$pr" = no ]; then emit PASS ssh-root "root@localhost: PermitRootLogin no"
    else emit FAIL ssh-root "root@localhost: PermitRootLogin is ${pr:-unset} (contract: no)"; fi
    pa="$(getkey passwordauthentication "$depcfg")"; kb="$(getkey kbdinteractiveauthentication "$depcfg")"; am="$(getkey authenticationmethods "$depcfg")"
    if [ "$pa" = yes ] || [ "$kb" = yes ]; then emit FAIL ssh-keys "deploy@localhost: password or keyboard-interactive login is on"
    elif [ "$pa" = no ] && [ "$kb" = no ] && [ "$am" = publickey ]; then emit PASS ssh-keys "deploy@localhost: keys only"
    else emit WARN ssh-keys "deploy@localhost: keys-only not confirmed (authenticationmethods ${am:-unset})"; fi
    nusers="$(awk '$1 == "allowusers" { print NF - 1; exit }' <<<"$depcfg")"
    if [ -n "$nusers" ] && [ "$nusers" -gt 0 ]; then emit PASS ssh-users "AllowUsers set ($nusers names, not printed)"
    else emit WARN ssh-users "no AllowUsers restriction for deploy@localhost"; fi
    emit UNKNOWN sshd-contexts "only root and deploy at localhost (127.0.0.1) were evaluated; other Match contexts are not checked"
  fi
fi

# 5. Sudo rules that need no password. The inspected policy is /etc/sudoers, every readable file in sudoers.d, and every readable
#    file in an #includedir. Files named by @include are NOT inspected and are reported as such. Only counts are printed.
if [ ! -r "$SUDOERS" ]; then emit UNKNOWN sudoers-nopasswd "cannot read the main sudoers file; nothing inspected"
else
  files=("$SUDOERS"); unread=0
  incs="$(grep -E '^[#@]includedir ' "$SUDOERS" 2>/dev/null | awk '{ print $2 }')"
  for d in $SUDOERS_DIR $incs; do
    if [ ! -r "$d" ]; then unread=1; continue; fi
    for f in "$d"/*; do
      [ -f "$f" ] || continue
      if [ -r "$f" ]; then files+=("$f"); else unread=1; fi
    done
  done
  n="$(cat "${files[@]}" 2>/dev/null | grep -v '^[[:space:]]*#' | grep -c 'NOPASSWD')"
  if [ "$n" -gt 0 ]; then emit WARN sudoers-nopasswd "$n NOPASSWD rule line(s) across ${#files[@]} inspected file(s); review with the owner"
  elif [ "$unread" = 1 ]; then emit UNKNOWN sudoers-nopasswd "no NOPASSWD in the readable files, but some policy files were unreadable"
  else emit PASS sudoers-nopasswd "no NOPASSWD rules in ${#files[@]} inspected file(s)"; fi
  inc_files="$(grep -cE '^[#@]include ' "$SUDOERS" 2>/dev/null)"
  if [ "${inc_files:-0}" -gt 0 ]; then emit UNKNOWN sudoers-coverage "$inc_files @include line(s) in the main file; the files they name were not inspected"
  else emit PASS sudoers-coverage "no @include lines; every include directory was inspected"; fi
fi

# 6. Unattended security updates, from the effective apt configuration: the periodic upgrade is on, the package is fully
#    installed (not config-files only), and the daily timer is enabled.
if ! command -v apt-config >/dev/null 2>&1; then emit UNKNOWN auto-updates "apt-config is not installed"
else
  periodic="$(apt-config dump 2>/dev/null | sed -nE 's/^APT::Periodic::Unattended-Upgrade "([^"]*)";.*/\1/p' | tail -1)"
  pkg="$(dpkg-query -W -f='${Status}' unattended-upgrades 2>/dev/null)"
  timer="$(systemctl is-enabled apt-daily-upgrade.timer 2>/dev/null)"
  if [ "$periodic" = 1 ] && [ "$pkg" = "install ok installed" ] && [ "$timer" = enabled ]; then emit PASS auto-updates "effective config on, package installed, timer enabled"
  else emit WARN auto-updates "periodic=${periodic:-unset}, package=${pkg:-unknown}, timer=${timer:-unknown}"; fi
fi

# 7. fail2ban: the service alone is not enough; the sshd jail has to be active.
if ! command -v fail2ban-client >/dev/null 2>&1; then emit WARN fail2ban "fail2ban is not installed"
elif fail2ban-client status sshd >/dev/null 2>&1; then emit PASS fail2ban "sshd jail active"
else emit WARN fail2ban "sshd jail is not active"; fi

# 8. Backups, host side, per expected target. Production: the dump in the backup folder and the encrypted copy in the outbox
#    must each be under 26 hours old (exact seconds). A dump needs a checksum that verifies. Other files cannot stand in for them.
now="$(date +%s)"; limit=$((26 * 3600))
newest_of() { # newest_of <dir> <glob> : "<epoch> <file>" of the newest match, or nothing
  find "$1" -maxdepth 1 -type f -name "$2" -printf '%Ts %f\n' 2>/dev/null | sort -rn | head -1
}
age_txt() { echo "$(($1 / 3600)) h $((($1 % 3600) / 60)) min"; }
for prefix in sophomores_production sophomores_preview; do
  tier=WARN; [ "$prefix" = sophomores_production ] && tier=FAIL
  newest="$(newest_of "$BACKUP_ROOT" "${prefix}-*.dump")"
  if [ -z "$newest" ]; then emit "$tier" "backup-$prefix" "no $prefix dump in the backup folder"
  else
    age=$((now - ${newest%% *})); f="${newest#* }"
    if [ "$age" -gt "$limit" ]; then emit "$tier" "backup-$prefix" "newest $(age_txt "$age") old (limit 26 h)"
    elif [ ! -f "$BACKUP_ROOT/$f.sha256" ]; then emit "$tier" "backup-$prefix" "newest ($(age_txt "$age") old) has no checksum file"
    elif ! (cd "$BACKUP_ROOT" && sha256sum -c --quiet -- "$f.sha256" >/dev/null 2>&1); then emit "$tier" "backup-$prefix" "newest ($(age_txt "$age") old) does not match its checksum"
    else emit PASS "backup-$prefix" "newest $(age_txt "$age") old, checksum verifies"; fi
  fi
  newest="$(newest_of "$OUTBOX" "${prefix}-*.dump.age")"
  if [ -z "$newest" ]; then emit "$tier" "outbox-$prefix" "no encrypted $prefix copy in the outbox"
  else
    age=$((now - ${newest%% *}))
    if [ "$age" -gt "$limit" ]; then emit "$tier" "outbox-$prefix" "newest encrypted copy $(age_txt "$age") old (limit 26 h)"
    else emit PASS "outbox-$prefix" "newest encrypted copy $(age_txt "$age") old (host side only)"; fi
  fi
done

# 9. Off-host delivery: never PASS from this host. The Mac pull is the documented path (VPS-OPS.md); only a receipt from the
#    off-host side proves delivery. A copy tool named in cron or a unit is candidate evidence only.
cand="$(grep -rlIE 'rclone|restic|s3cmd|aws s3|rsync ' $CRON_DIRS 2>/dev/null | wc -l | tr -d ' ')"
emit UNVERIFIED offhost-delivery "UNVERIFIED-FROM-HOST: needs an off-host receipt; $cand cron or unit file(s) name a copy tool (candidate only)"

echo "host-security-audit: $pass PASS, $warn WARN, $unk UNKNOWN/UNVERIFIED, $fail FAIL (WARN, UNKNOWN and UNVERIFIED are for a person)"
[ "$fail" = 0 ]
