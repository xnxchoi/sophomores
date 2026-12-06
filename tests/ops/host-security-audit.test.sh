#!/bin/bash
# deployment/ops/host-security-audit.sh against stubs (ss, sshd, docker, ufw, systemctl, dpkg) and temporary fixture folders.
# Proves each item's PASS, WARN and FAIL, the exit status, and that no planted marker value is printed. Bash only, no Docker.
#   bash tests/ops/host-security-audit.test.sh deployment/ops/host-security-audit.sh
set -u
CHECK="$1"
MARK="AUDITMARKER-7f3a9c"
pass=0; fail=0
build() { # build <root> : a clean host (every item passes) with stubs and fixtures
  local R="$1"; rm -rf "$R"; mkdir -p "$R/bin" "$R/backups" "$R/sudoers.d" "$R/cron.d"
  echo "# $MARK" > "$R/sudoers"; echo "root ALL=(ALL:ALL) ALL" >> "$R/sudoers"
  echo "0 3 * * * root /usr/local/sbin/sophomores-backup" > "$R/cron.d/backup"
  echo "0 4 * * * root rclone sync /var/backups remote:x" > "$R/cron.d/offhost"
  echo "dump" > "$R/backups/sophomores_production-1.dump"
  printf 'APT::Periodic::Unattended-Upgrade "1";\n' > "$R/20auto-upgrades"
  cat >"$R/bin/ss" <<'SH'
#!/bin/bash
printf '%s\n' "tcp LISTEN 0 128 127.0.0.1:5432 0.0.0.0:*" "tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:*" "tcp LISTEN 0 128 *:443 *:*" "tcp LISTEN 0 128 [::]:80 [::]:*"
SH
  cat >"$R/bin/sshd" <<'SH'
#!/bin/bash
printf '%s\n' "passwordauthentication no" "permitrootlogin no" "allowusers deploy"
SH
  cat >"$R/bin/docker" <<'SH'
#!/bin/bash
printf '%s\n' "sophomores-production-app|127.0.0.1:3000->3000/tcp" "sophomores-production-pg|127.0.0.1:5432->5432/tcp"
SH
  cat >"$R/bin/ufw" <<'SH'
#!/bin/bash
echo "Status: active"
SH
  cat >"$R/bin/systemctl" <<'SH'
#!/bin/bash
echo active
SH
  cat >"$R/bin/dpkg" <<'SH'
#!/bin/bash
exit 0
SH
  chmod +x "$R/bin/"*
}
# case_run <ok|bad|warn> <name> <root> <pattern or empty> [VAR=value ...]
case_run() {
  local want="$1" name="$2" R="$3" pat="$4"; shift 4; local out rc ok=0
  out="$(env PATH="$R/bin:/usr/bin:/bin" AUDIT_BACKUP_ROOT="$R/backups" AUDIT_SUDOERS="$R/sudoers" AUDIT_SUDOERS_DIR="$R/sudoers.d" \
    AUDIT_CRON_DIRS="$R/cron.d" AUDIT_APT_CONF="$R/20auto-upgrades" "$@" bash "$CHECK" 2>&1)"; rc=$?
  case "$want" in
    ok) [ "$rc" = 0 ] && ok=1 ;;
    bad) [ "$rc" != 0 ] && grep -q '^FAIL' <<<"$out" && ok=1 ;;
    warn) [ "$rc" = 0 ] && grep -q '^WARN' <<<"$out" && ok=1 ;;
  esac
  if [ -n "$pat" ] && ! grep -qE "$pat" <<<"$out"; then ok=0; fi
  if [ "$ok" = 1 ]; then pass=$((pass + 1)); echo "ok   $name (exit $rc)"
  else fail=$((fail + 1)); echo "BAD  $name: exit $rc"; sed 's/^/     /' <<<"$out"; fi
  if grep -q "$MARK" <<<"$out"; then fail=$((fail + 1)); echo "BAD  $name printed the marker"; fi
}
R=/tmp/hsa
build $R; case_run ok "clean host: no FAIL" $R ""
build $R; cat >"$R/bin/ss" <<'SH'
#!/bin/bash
printf '%s\n' "tcp LISTEN 0 128 0.0.0.0:5432 0.0.0.0:*"
SH
chmod +x "$R/bin/ss"; case_run bad "Postgres bound on all interfaces" $R "^FAIL +listening-ports"
build $R; cat >"$R/bin/docker" <<'SH'
#!/bin/bash
echo "sophomores-review-api|0.0.0.0:2375->2375/tcp"
SH
chmod +x "$R/bin/docker"; case_run bad "Docker API published on all interfaces" $R "^FAIL +docker-published"
build $R; cat >"$R/bin/sshd" <<'SH'
#!/bin/bash
printf '%s\n' "passwordauthentication yes" "permitrootlogin no"
SH
chmod +x "$R/bin/sshd"; case_run bad "password login on" $R "^FAIL +ssh-password"
build $R; cat >"$R/bin/sshd" <<'SH'
#!/bin/bash
printf '%s\n' "passwordauthentication no" "permitrootlogin yes"
SH
chmod +x "$R/bin/sshd"; case_run bad "root login on" $R "^FAIL +ssh-root"
build $R; rm -f "$R/backups"/*; case_run bad "no backup files" $R "^FAIL +backups"
build $R; echo "deploy ALL=(ALL) NOPASSWD: ALL" > "$R/sudoers.d/deploy"; case_run warn "NOPASSWD rule" $R "^WARN +sudoers-nopasswd"
build $R; rm -f "$R/cron.d/offhost"; case_run warn "no off-host copy job" $R "^WARN +offhost-copy"
build $R; cat >"$R/bin/ufw" <<'SH'
#!/bin/bash
echo "Status: inactive"
SH
chmod +x "$R/bin/ufw"; case_run warn "firewall inactive" $R "^WARN +firewall"
rm -rf "$R"
echo "pass $pass"; echo "fail $fail"
[ "$fail" = 0 ]
