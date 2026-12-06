#!/bin/bash
# Item (a) database proof (deployment/ops/one-shot/20261206-nfc-prep.sh) on a throwaway postgres:16 container (no network):
# the cleanup role is narrow and passwordless; the cleanup + stale-check SQL works as the unit runs it, and fails on a
# backlog older than 5 minutes; dumps exclude handoff rows and a restore holds none. Not part of the unit runner. Run:
#   bash tests/nfc/edge/nfc-prep-db.test.sh deployment/ops
set -u
OPS="$1"; C=nfcprep-pg
docker rm -f "$C" >/dev/null 2>&1
# The same initdb authentication as production (installer B): host rules scram-sha-256, local trust.
docker run -d --name "$C" --network none -e POSTGRES_USER=production_super -e POSTGRES_PASSWORD=x -e POSTGRES_DB=postgres \
  -e "POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256 --auth-local=trust" postgres:16 >/dev/null
for i in $(seq 1 30); do docker exec "$C" pg_isready -U production_super -d postgres >/dev/null 2>&1 && break; sleep 1; done; sleep 2
su() { printf '%s\n' "$2" | docker exec -i "$C" psql -U production_super -d "$1" -X -q -At -v ON_ERROR_STOP=1; }
pass=0; fail=0; chk() { if [ "$2" = "$3" ]; then pass=$((pass + 1)); echo "ok   $1 ($2)"; else fail=$((fail + 1)); echo "BAD  $1: got [$2] want [$3]"; fi; }
su postgres "create role sophomores_production login connection limit 22 password 'x'; create database sophomores_production owner sophomores_production;"
printf '%s\n' "create table public.nfc_tap_handoffs (id uuid primary key default gen_random_uuid(), expires_at timestamptz not null); create table public.users (id int); create table public.payload_migrations (name text); insert into payload_migrations values ('20261206_000000');" |
  docker exec -i "$C" psql -U sophomores_production -d sophomores_production -X -q -v ON_ERROR_STOP=1
# --- what the installer runs (as the superuser) ---
su postgres "alter role sophomores_production connection limit 46; create role sophomores_production_nfc_cleanup login nosuperuser nocreatedb nocreaterole noinherit noreplication connection limit 1;"
su sophomores_production "grant connect on database sophomores_production to sophomores_production_nfc_cleanup; grant usage on schema public to sophomores_production_nfc_cleanup; grant select, delete on public.nfc_tap_handoffs to sophomores_production_nfc_cleanup; grant update (id) on public.nfc_tap_handoffs to sophomores_production_nfc_cleanup;"
chk "app role limit" "$(su postgres "select rolconnlimit from pg_roles where rolname='sophomores_production'")" 46
chk "cleanup role: no password" "$(su postgres "select rolpassword is null from pg_authid where rolname='sophomores_production_nfc_cleanup'")" t
chk "cleanup role: privileges on the handoff table" "$(su sophomores_production "select has_table_privilege('sophomores_production_nfc_cleanup','public.nfc_tap_handoffs','SELECT'), has_table_privilege('sophomores_production_nfc_cleanup','public.nfc_tap_handoffs','DELETE'), has_table_privilege('sophomores_production_nfc_cleanup','public.nfc_tap_handoffs','INSERT'), has_table_privilege('sophomores_production_nfc_cleanup','public.nfc_tap_handoffs','UPDATE')")" "t|t|f|f"
chk "cleanup role: tables it can read besides the handoffs" "$(su sophomores_production "select count(*) from pg_tables where schemaname='public' and tablename <> 'nfc_tap_handoffs' and has_table_privilege('sophomores_production_nfc_cleanup', format('%I.%I', schemaname, tablename), 'SELECT,INSERT,UPDATE,DELETE')")" 0
docker exec "$C" sh -c 'cat > /tmp/run.sql' < <(cat "$OPS/nfc-handoff-cleanup.sql" "$OPS/nfc-handoff-stale-check.sql")
run() { docker exec -i "$C" psql -U sophomores_production_nfc_cleanup -d sophomores_production -X -q -At -v ON_ERROR_STOP=1 < <(cat "$OPS/nfc-handoff-cleanup.sql" "$OPS/nfc-handoff-stale-check.sql") 2>&1; }
su sophomores_production "insert into nfc_tap_handoffs (expires_at) select now() - interval '1 minute' from generate_series(1,3); insert into nfc_tap_handoffs (expires_at) values (now() + interval '5 minutes');"
out="$(run)"; rc=$?
chk "cleanup run: exit" "$rc" 0
chk "cleanup run: removed" "$(printf '%s' "$out" | head -1)" 3
chk "cleanup run: rows left (one live)" "$(su sophomores_production "select count(*) from nfc_tap_handoffs")" 1
# stale: more expired rows than one batch (500), the oldest more than 5 minutes old -> the run fails
su sophomores_production "insert into nfc_tap_handoffs (expires_at) select now() - interval '10 minutes' - (g || ' seconds')::interval from generate_series(1,700) g;"
out="$(run)"; rc=$?
chk "stale backlog: run fails" "$([ "$rc" != 0 ] && echo failed || echo passed)" failed
chk "stale backlog: message" "$(printf '%s' "$out" | grep -c 'older than 5 minutes remain')" 1
out="$(run)"; rc=$?
chk "backlog drained: run passes again" "$rc" 0
chk "cleanup role: cannot change expires_at" "$(printf "update public.nfc_tap_handoffs set expires_at = now();\n" | docker exec -i "$C" psql -U sophomores_production_nfc_cleanup -d sophomores_production -X -q -At 2>&1 | grep -c "permission denied")" 1
chk "cleanup role: cannot reach other tables" "$(printf 'select count(*) from public.users;\n' | docker exec -i "$C" psql -U sophomores_production_nfc_cleanup -d sophomores_production -X -q -At 2>&1 | grep -c 'permission denied')" 1
# --- parsed pg_hba, socket vs TCP (round 2) ---
CR=sophomores_production_nfc_cleanup; DBN=sophomores_production
chk "parsed pg_hba: errors | passwordless host rules | first local rule for the role" "$(su postgres "SELECT count(*) FILTER (WHERE error IS NOT NULL), count(*) FILTER (WHERE type LIKE 'host%' AND auth_method NOT IN ('scram-sha-256','md5','reject')), (SELECT auth_method FROM pg_hba_file_rules r WHERE r.type = 'local' AND ('all' = ANY(r.database) OR '$DBN' = ANY(r.database)) AND ('all' = ANY(r.user_name) OR '$CR' = ANY(r.user_name)) ORDER BY r.rule_number LIMIT 1) FROM pg_hba_file_rules")" "0|0|trust"
chk "socket login as the cleanup role" "$(docker exec -i "$C" psql -U $CR -d $DBN -X -q -At -c 'SELECT current_user' 2>&1)" "$CR"
out="$(docker exec "$C" psql -h 127.0.0.1 -U $CR -d $DBN -w -X -q -At -c 'SELECT 1' 2>&1)"; rc=$?
chk "TCP (loopback) login refused for a missing password" "$([ "$rc" != 0 ] && grep -qi password <<<"$out" && echo refused || echo "allowed:$out")" refused
# Negative control: a loopback trust rule (the image's default without B's initdb args) is caught by the parsed check.
docker exec "$C" sh -c 'sed -i "1i host all all 127.0.0.1/32 trust" "$PGDATA/pg_hba.conf"' && su postgres "SELECT pg_reload_conf()" >/dev/null
chk "control: a passwordless host rule is counted" "$(su postgres "SELECT count(*) FILTER (WHERE type LIKE 'host%' AND auth_method NOT IN ('scram-sha-256','md5','reject')) FROM pg_hba_file_rules")" 1
docker exec "$C" sh -c 'sed -i "1d" "$PGDATA/pg_hba.conf"' && su postgres "SELECT pg_reload_conf()" >/dev/null
# --- conditional role drop (undo) and the limit restored separately ---
DROP="DO \$\$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$CR') THEN EXECUTE 'REVOKE ALL ON public.nfc_tap_handoffs FROM $CR'; EXECUTE 'REVOKE ALL ON SCHEMA public FROM $CR'; EXECUTE 'REVOKE ALL ON DATABASE $DBN FROM $CR'; EXECUTE 'DROP ROLE $CR'; END IF; END \$\$;"
su $DBN "$DROP" >/dev/null 2>&1; chk "undo drops an existing role" "$(su postgres "SELECT count(*) FROM pg_roles WHERE rolname = '$CR'")" 0
su $DBN "$DROP" >/dev/null 2>&1; chk "undo with the role already absent: no error" "$?" 0
su postgres "ALTER ROLE sophomores_production CONNECTION LIMIT 22;" >/dev/null; chk "limit restored on its own" "$(su postgres "SELECT rolconnlimit FROM pg_roles WHERE rolname='sophomores_production'")" 22
# --- dump exclusion and restore assert ---
su sophomores_production "insert into nfc_tap_handoffs (expires_at) values (now() + interval '5 minutes'); insert into users values (1);"
docker exec "$C" sh -c 'pg_dump -U "$POSTGRES_USER" -d sophomores_production -Fc -Z 6 --exclude-table-data=public.nfc_tap_handoffs > /tmp/d.dump'
list="$(docker exec "$C" pg_restore --list /tmp/d.dump)"
chk "dump: handoff table definition kept" "$(grep -c ' TABLE public nfc_tap_handoffs ' <<<"$list")" 1
chk "dump: handoff rows excluded" "$(grep -c ' TABLE DATA public nfc_tap_handoffs ' <<<"$list")" 0
chk "dump: other data kept" "$(grep -c ' TABLE DATA public users ' <<<"$list")" 1
su postgres "create database scratch"
docker exec "$C" sh -c 'pg_restore -U "$POSTGRES_USER" -d scratch --exit-on-error --no-owner --no-privileges /tmp/d.dump' && r=0 || r=$?
chk "restore exit" "$r" 0
chk "restore: handoff table exists" "$(su scratch "select to_regclass('public.nfc_tap_handoffs') is not null")" t
chk "restore: handoff rows" "$(su scratch "select count(*) from public.nfc_tap_handoffs")" 0
docker exec "$C" sh -c 'pg_dump -U "$POSTGRES_USER" -d sophomores_production -Fc -Z 6 > /tmp/full.dump'
chk "control: a dump without the exclusion carries handoff rows" "$(docker exec "$C" pg_restore --list /tmp/full.dump | grep -c ' TABLE DATA public nfc_tap_handoffs ')" 1
docker rm -f "$C" >/dev/null
echo "nfc-prep-pg-test: $pass passed, $fail failed"
[ "$fail" = 0 ]
