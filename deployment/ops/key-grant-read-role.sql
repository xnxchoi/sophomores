-- The key-grant queue receipt's read role (scripts/key-grant-queue-read.ts checks it is this role and cannot write the
-- intents table). Run by install-key-job.sh --read-role through psql, with :db set and, on first creation or rotation,
-- :pw. A Postgres role and its grants are not Payload data: no Payload API creates them, so this is ops SQL.
\if :{?pw}
SELECT format('CREATE ROLE sophomores_key_grant_read LOGIN PASSWORD %L', :'pw')
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sophomores_key_grant_read') \gexec
ALTER ROLE sophomores_key_grant_read PASSWORD :'pw';
\endif
ALTER ROLE sophomores_key_grant_read WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
ALTER ROLE sophomores_key_grant_read SET default_transaction_read_only = on;
GRANT CONNECT ON DATABASE :"db" TO sophomores_key_grant_read;
GRANT USAGE ON SCHEMA public TO sophomores_key_grant_read;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO sophomores_key_grant_read;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM sophomores_key_grant_read;
