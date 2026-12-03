import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "transactions"
      ADD COLUMN "toss_key_fingerprint" varchar,
      ADD CONSTRAINT "transactions_toss_key_fingerprint_check" CHECK (
        "toss_key_fingerprint" IS NULL OR ("payment_method"::text = 'toss'
          AND "toss_payment_mode" IN ('live', 'test') AND "toss_key_fingerprint" ~ '^[a-f0-9]{64}$')
      );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    LOCK TABLE "transactions" IN ACCESS EXCLUSIVE MODE;
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM "transactions" WHERE "toss_key_fingerprint" IS NOT NULL) THEN
        RAISE EXCEPTION 'Pinned Toss attempts exist; refusing to discard their key identity';
      END IF;
    END $$;
    ALTER TABLE "transactions" DROP CONSTRAINT "transactions_toss_key_fingerprint_check", DROP COLUMN "toss_key_fingerprint";
  `)
}
