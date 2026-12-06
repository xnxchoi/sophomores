-- Writer identity for scripts/nfc-registry.ts (inventory, bind, revoke). Run once by the DB owner, after the
-- migrations that create the nfc_* tables. Least privilege: it reads users and admins, writes only the NFC tables,
-- and has no DELETE, TRUNCATE or DDL. The NFC event table is append-only by its Payload hook as well.
-- Password: none in this file. The verifier is set on the host, never in SQL or a log (as
-- deployment/ops/one-shot/20261205-db-roles.sh does for sophomores_key_job).
-- Connection budget: CONNECTION LIMIT 1 (one registry run at a time). With the app (22) and the key job (4) that
-- is 27 of the 27 usable connections (max_connections 30 minus superuser_reserved 3).
-- Usage: psql -v db=<database> -v ON_ERROR_STOP=1 -f nfc-registry-role.sql (as the owner role)
\set ON_ERROR_STOP on
SELECT format('CREATE ROLE sophomores_nfc_registry LOGIN CONNECTION LIMIT 1')
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sophomores_nfc_registry') \gexec
GRANT CONNECT ON DATABASE :"db" TO sophomores_nfc_registry;
GRANT USAGE ON SCHEMA public TO sophomores_nfc_registry;
-- Read: eligibility and the actor (users, admins) and the NFC records.
GRANT SELECT ON users, admins, nfc_cards, nfc_card_epochs, nfc_card_events, nfc_member_welcome TO sophomores_nfc_registry;
-- FOR UPDATE row locks on users need UPDATE; column-level, so no user column is writable.
GRANT UPDATE (id) ON users TO sophomores_nfc_registry;
-- Writes: cards and epochs are updated in place (status, member, retirement); events are append-only.
GRANT INSERT, UPDATE ON nfc_cards, nfc_card_epochs TO sophomores_nfc_registry;
GRANT INSERT ON nfc_card_events TO sophomores_nfc_registry;
