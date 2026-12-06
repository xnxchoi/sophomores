#!/bin/bash
# deployment/ops/host-security-audit.sh against stubs (ss, sshd, docker, ufw, systemctl, dpkg-query, apt-config, fail2ban-client)
# and fixtures in a per-run temp folder (removed on exit). Each case asserts the outcome of named items, including failed and
# missing probes, and asserts that a marker placed in an inspected field (an AllowUsers name, a sudoers command argument) is
# never printed. Bash only, no Docker.   bash tests/ops/host-security-audit.test.sh deployment/ops/host-security-audit.sh
set -u
CHECK="$1"
MARK="AUDITMARKER-7f3a9c"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0; CASE=""; OUT=""; RC=0

BIN=""
stub() { printf '#!/bin/bash\n%s\n' "$2" > "$BIN/$1"; chmod +x "$BIN/$1"; }
fixture() { # fixture <case-dir> : a clean host with stubs and fixtures; every item passes
  local R="$1"; rm -rf "$R"; mkdir -p "$R/bin" "$R/backups" "$R/outbox" "$R/sudoers.d" "$R/cron.d"; BIN="$R/bin"
  printf '%s\n' "# note $MARK" "root ALL=(ALL:ALL) ALL" > "$R/sudoers"
  echo "0 4 * * * root /usr/local/sbin/backup" > "$R/cron.d/backup"
  echo "dump" > "$R/backups/sophomores_production-20261207T000000Z.dump"
  (cd "$R/backups" && sha256sum -- sophomores_production-20261207T000000Z.dump > sophomores_production-20261207T000000Z.dump.sha256)
  echo "dump" > "$R/backups/sophomores_preview-20261207T000000Z.dump"
  (cd "$R/backups" && sha256sum -- sophomores_preview-20261207T000000Z.dump > sophomores_preview-20261207T000000Z.dump.sha256)
  echo "enc" > "$R/outbox/sophomores_production-20261207T000000Z.dump.age"
  echo "enc" > "$R/outbox/sophomores_preview-20261207T000000Z.dump.age"
  mkdir -p "$R/bin"
  stub ss 'printf "%s\n" "tcp LISTEN 0 128 127.0.0.1:5432 0.0.0.0:*" "tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:*" "tcp LISTEN 0 128 *:443 *:*" "tcp LISTEN 0 128 [::]:80 [::]:*"'
  stub docker 'printf "%s\n" "sophomores-production-app|127.0.0.1:3000->3000/tcp" "sophomores-production-pg|127.0.0.1:5432->5432/tcp"'
  stub sshd 'case "$*" in *user=root*) printf "%s\n" "permitrootlogin no" "kbdinteractiveauthentication no";; *) printf "%s\n" "passwordauthentication no" "kbdinteractiveauthentication no" "authenticationmethods publickey" "allowusers deploy AUDITMARKER-7f3a9c";; esac'
  stub ufw 'printf "%s\n" "Status: active" "Default: deny (incoming), allow (outgoing)"'
  stub systemctl 'case "$*" in *is-active*) echo active;; *) echo enabled;; esac'
  stub fail2ban-client 'exit 0'
  stub dpkg-query 'printf "install ok installed"'
  stub apt-config 'printf "%s\n" "APT::Periodic::Unattended-Upgrade \"1\";" "APT::Periodic::Enable \"1\";"'
  echo "dump" > "$R/backups/sophomores_review-20261207T000000Z.dump"
  (cd "$R/backups" && sha256sum -- sophomores_review-20261207T000000Z.dump > sophomores_review-20261207T000000Z.dump.sha256)
  echo "enc" > "$R/outbox/sophomores_review-20261207T000000Z.dump.age"
}
run() { # run <case-dir> [VAR=value ...] : runs the audit with the stubs and fixtures; sets OUT and RC
  local R="$1"; shift
  OUT="$(env PATH="$R/bin:/usr/bin:/bin" AUDIT_BACKUP_ROOT="$R/backups" AUDIT_OUTBOX="$R/outbox" AUDIT_SUDOERS="$R/sudoers" \
    AUDIT_SUDOERS_DIR="$R/sudoers.d" AUDIT_CRON_DIRS="$R/cron.d" "$@" bash "$CHECK" 2>&1)"; RC=$?
  if grep -q "$MARK" <<<"$OUT"; then fail=$((fail + 1)); echo "BAD  $CASE printed the marker"; fi
}
# expect <item> <LABEL>: the item's line must carry that label
expect() {
  local got; got="$(awk -v it="$1" '$2 == it { print $1; exit }' <<<"$OUT")"
  if [ "$got" = "$2" ]; then pass=$((pass + 1)); else fail=$((fail + 1)); echo "BAD  $CASE: $1 is '${got:-missing}', want $2"; fi
}
exitis() { if [ "$RC" = "$1" ]; then pass=$((pass + 1)); else fail=$((fail + 1)); echo "BAD  $CASE: exit $RC, want $1"; fi; }

R="$T/c"
CASE="clean host"; fixture "$R"; run "$R"; exitis 0
expect listening-ports PASS; expect docker-published PASS; expect firewall PASS; expect ssh-root PASS; expect ssh-keys PASS
expect ssh-users PASS; expect sudoers-nopasswd PASS; expect sudoers-coverage PASS; expect auto-updates PASS; expect fail2ban PASS
expect backup-sophomores_production PASS; expect outbox-sophomores_production PASS; expect offhost-delivery UNVERIFIED
expect sshd-contexts UNKNOWN

CASE="Postgres bound on all interfaces"; fixture "$R"; stub ss 'echo "tcp LISTEN 0 128 0.0.0.0:5432 0.0.0.0:*"'; run "$R"; exitis 1; expect listening-ports FAIL
CASE="Docker API on all interfaces"; fixture "$R"; stub docker 'echo "x|0.0.0.0:2370-2380->2375/tcp"'; run "$R"; exitis 1; expect docker-published FAIL
CASE="Postgres on a specific address"; fixture "$R"; stub docker 'echo "x|203.0.113.9:5432->5432/tcp"'; run "$R"; exitis 1; expect docker-published FAIL
CASE="IPv6 non-loopback port 8080"; fixture "$R"; stub docker 'echo "x|[::]:8080->8080/tcp"'; run "$R"; exitis 0; expect docker-published WARN
CASE="docker ps failed"; fixture "$R"; stub docker 'exit 1'; run "$R"; exitis 0; expect docker-published UNKNOWN
CASE="sshd -T failed"; fixture "$R"; stub sshd 'exit 1'; run "$R"; exitis 0; expect sshd-config UNKNOWN
CASE="root login allowed (prohibit-password)"; fixture "$R"; stub sshd 'case "$*" in *user=root*) echo "permitrootlogin prohibit-password";; *) printf "%s\n" "passwordauthentication no" "kbdinteractiveauthentication no" "authenticationmethods publickey" "allowusers deploy";; esac'; run "$R"; exitis 1; expect ssh-root FAIL
CASE="deploy keyboard-interactive on"; fixture "$R"; stub sshd 'case "$*" in *user=root*) echo "permitrootlogin no";; *) printf "%s\n" "passwordauthentication no" "kbdinteractiveauthentication yes" "authenticationmethods publickey" "allowusers deploy";; esac'; run "$R"; exitis 1; expect ssh-keys FAIL
CASE="deploy authenticationmethods not restricted"; fixture "$R"; stub sshd 'case "$*" in *user=root*) echo "permitrootlogin no";; *) printf "%s\n" "passwordauthentication no" "kbdinteractiveauthentication no" "authenticationmethods any" "allowusers deploy";; esac'; run "$R"; exitis 0; expect ssh-keys WARN
CASE="AllowUsers absent"; fixture "$R"; stub sshd 'case "$*" in *user=root*) echo "permitrootlogin no";; *) printf "%s\n" "passwordauthentication no" "kbdinteractiveauthentication no" "authenticationmethods publickey";; esac'; run "$R"; exitis 0; expect ssh-users WARN
CASE="NOPASSWD rule with a marker in its argument"; fixture "$R"; echo "deploy ALL=(ALL) NOPASSWD: /usr/bin/x $MARK" > "$R/sudoers.d/deploy"; run "$R"; exitis 0; expect sudoers-nopasswd WARN
CASE="sudoers main file unreadable"; fixture "$R"; run "$R" AUDIT_SUDOERS="$R/missing"; exitis 0; expect sudoers-nopasswd UNKNOWN
CASE="@include present, not inspected"; fixture "$R"; echo "@include /etc/sudoers.local" >> "$R/sudoers"; run "$R"; exitis 0; expect sudoers-coverage UNKNOWN
CASE="production dump missing"; fixture "$R"; rm -f "$R/backups/sophomores_production-"*; run "$R"; exitis 1; expect backup-sophomores_production FAIL
CASE="production dump older than 26 h"; fixture "$R"; touch -d '2 days ago' "$R/backups/sophomores_production-20261207T000000Z.dump"; run "$R"; exitis 1; expect backup-sophomores_production FAIL
CASE="production checksum does not verify"; fixture "$R"; echo changed > "$R/backups/sophomores_production-20261207T000000Z.dump"; run "$R"; exitis 1; expect backup-sophomores_production FAIL
CASE="production copy missing from the outbox"; fixture "$R"; rm -f "$R/outbox/sophomores_production-"*; run "$R"; exitis 1; expect outbox-sophomores_production FAIL
CASE="outbox copy older than 26 h"; fixture "$R"; touch -d '3 days ago' "$R/outbox/sophomores_production-20261207T000000Z.dump.age"; run "$R"; exitis 1; expect outbox-sophomores_production FAIL
CASE="preview copy missing (WARN, not FAIL)"; fixture "$R"; rm -f "$R/outbox/sophomores_preview-"*; run "$R"; exitis 0; expect outbox-sophomores_preview WARN
CASE="ufw inactive"; fixture "$R"; stub ufw 'printf "%s\n" "Status: inactive"'; run "$R"; exitis 0; expect firewall WARN
CASE="apt periodic upgrade off"; fixture "$R"; stub apt-config 'echo ""'; run "$R"; exitis 0; expect auto-updates WARN
CASE="package in config-files only"; fixture "$R"; stub dpkg-query 'printf "install ok config-files"'; run "$R"; exitis 0; expect auto-updates WARN
CASE="fail2ban sshd jail not active"; fixture "$R"; stub fail2ban-client 'exit 1'; run "$R"; exitis 0; expect fail2ban WARN
CASE="off-host delivery is never PASS"; fixture "$R"; run "$R"; exitis 0; expect offhost-delivery UNVERIFIED
CASE="udp/68 (DHCP client) is expected"; fixture "$R"; stub ss 'printf "%s\n" "tcp LISTEN 0 128 127.0.0.1:5432 0.0.0.0:*" "udp UNCONN 0 0 0.0.0.0:68 0.0.0.0:*"'; run "$R"; exitis 0; expect listening-ports PASS
CASE="mapped container port: Postgres on public 80"; fixture "$R"; stub docker 'echo "x|0.0.0.0:80->5432/tcp"'; run "$R"; exitis 1; expect docker-published FAIL
CASE="indented @include in a drop-in is not inspected"; fixture "$R"; printf '%s\n' "  @include /etc/sudoers.extra" > "$R/sudoers.d/deploy"; run "$R"; exitis 0; expect sudoers-coverage UNKNOWN
CASE="nested includedir to an uninspected directory"; fixture "$R"; echo "#includedir /etc/sudoers.other" > "$R/sudoers.d/deploy"; run "$R"; exitis 0; expect sudoers-coverage UNKNOWN
CASE="sidecar names another file"; fixture "$R"; echo "$(sha256sum "$R/backups/sophomores_preview-20261207T000000Z.dump" | cut -d' ' -f1)  sophomores_preview-20261207T000000Z.dump" > "$R/backups/sophomores_production-20261207T000000Z.dump.sha256"; run "$R"; exitis 1; expect backup-sophomores_production FAIL
CASE="review dump missing (WARN)"; fixture "$R"; rm -f "$R/backups/sophomores_review-"*; run "$R"; exitis 0; expect backup-sophomores_review WARN
CASE="review copy missing from outbox (WARN)"; fixture "$R"; rm -f "$R/outbox/sophomores_review-"*; run "$R"; exitis 0; expect outbox-sophomores_review WARN
CASE="daily apt timer not active"; fixture "$R"; stub systemctl 'case "$*" in *is-active*) echo inactive;; *) echo enabled;; esac'; run "$R"; exitis 0; expect auto-updates WARN
CASE="apt periodic enable overridden to 0"; fixture "$R"; stub apt-config 'printf "%s\n" "APT::Periodic::Unattended-Upgrade \"1\";" "APT::Periodic::Enable \"0\";"'; run "$R"; exitis 0; expect auto-updates WARN
CASE="nftables input chain without drop"; fixture "$R"; stub ufw 'echo "Status: inactive"'; stub nft 'printf "%s\n" "table inet filter {" "  chain input {" "    type filter hook input priority 0; policy accept;" "  }" "}"'; run "$R"; exitis 0; expect firewall WARN
CASE="nftables input chain with drop"; fixture "$R"; stub ufw 'echo "Status: inactive"'; stub nft 'printf "%s\n" "table inet filter {" "  chain input {" "    type filter hook input priority 0; policy drop;" "  }" "}"'; run "$R"; exitis 0; expect firewall PASS
CASE="policy drop only inside a rule comment"; fixture "$R"; stub ufw 'echo "Status: inactive"'; stub nft 'printf "%s\n" "table inet filter {" "  chain input {" "    type filter hook input priority 0; policy accept;" "    tcp dport 22 accept comment \"policy drop;\"" "  }" "}"'; run "$R"; exitis 0; expect firewall WARN
CASE="same-named chains in two tables"; fixture "$R"; stub ufw 'echo "Status: inactive"'; stub nft 'printf "%s\n" "table inet filter {" "  chain input {" "    type filter hook input priority 0; policy drop;" "  }" "}" "table ip other {" "  chain input {" "    type filter hook input priority 0; policy accept;" "  }" "}"'; run "$R"; exitis 0; expect firewall PASS
CASE="NOPASSWD not confirmed absent under an uninspected include"; fixture "$R"; echo "#includedir /etc/sudoers.other" > "$R/sudoers.d/deploy"; run "$R"; exitis 0; expect sudoers-nopasswd UNKNOWN
CASE="indented includedir is traversed, its NOPASSWD found"; fixture "$R"; mkdir -p "$R/extra"; echo "deploy ALL=(ALL) NOPASSWD: /usr/bin/x" > "$R/extra/deploy"; printf '%s\n' "  #includedir $R/extra" >> "$R/sudoers"; run "$R"; exitis 0; expect sudoers-nopasswd WARN
CASE="systemd timer query returns no state"; fixture "$R"; stub systemctl 'exit 1'; run "$R"; exitis 0; expect auto-updates UNKNOWN
CASE="apt-config fails to run"; fixture "$R"; stub apt-config 'exit 1'; run "$R"; exitis 0; expect auto-updates UNKNOWN
CASE="package query fails but prints installed (no PASS)"; fixture "$R"; stub dpkg-query 'printf "install ok installed"; exit 1'; run "$R"; exitis 0; expect auto-updates UNKNOWN
CASE="apt-config prints config but exits non-zero (no PASS)"; fixture "$R"; stub apt-config 'printf "%s\n" "APT::Periodic::Unattended-Upgrade \"1\";" "APT::Periodic::Enable \"1\";"; exit 1'; run "$R"; exitis 0; expect auto-updates UNKNOWN
CASE="timer disabled, is-enabled exits 1 with a recognised state (WARN)"; fixture "$R"; stub systemctl 'case "$*" in *is-active*) echo active;; *) echo disabled; exit 1;; esac'; run "$R"; exitis 0; expect auto-updates WARN
CASE="timer inactive, is-active exits 3 with a recognised state (WARN)"; fixture "$R"; stub systemctl 'case "$*" in *is-active*) echo inactive; exit 3;; *) echo enabled;; esac'; run "$R"; exitis 0; expect auto-updates WARN
CASE="auto-updates reports exactly one verdict"; fixture "$R"; stub dpkg-query 'printf "install ok installed"; exit 1'; run "$R"; exitis 0; [ "$(grep -c '^[A-Z]* *auto-updates ' <<<"$OUT")" = 1 ] && pass=$((pass + 1)) || { fail=$((fail + 1)); echo "BAD  $CASE: not exactly one auto-updates line"; }

CASE="apt Enable is a malformed value (successful query): UNKNOWN"; fixture "$R"; stub apt-config 'printf "%s\n" "APT::Periodic::Unattended-Upgrade \"1\";" "APT::Periodic::Enable \"maybe\";"'; run "$R"; exitis 0; expect auto-updates UNKNOWN
CASE="apt Unattended-Upgrade is a malformed value (successful query): UNKNOWN"; fixture "$R"; stub apt-config 'printf "%s\n" "APT::Periodic::Unattended-Upgrade \"yes\";" "APT::Periodic::Enable \"1\";"'; run "$R"; exitis 0; expect auto-updates UNKNOWN
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
