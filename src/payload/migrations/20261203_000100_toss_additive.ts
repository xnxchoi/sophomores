import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "enum_transactions_payment_method" ADD VALUE IF NOT EXISTS 'toss';
    ALTER TYPE "enum_orders_payment_provider" ADD VALUE IF NOT EXISTS 'toss';
    CREATE TYPE "enum_transactions_toss_payment_mode" AS ENUM ('test', 'live', 'manual');
    ALTER TABLE "transactions"
      ALTER COLUMN "portone_payment_i_d" DROP NOT NULL,
      ALTER COLUMN "portone_prepare_key" DROP NOT NULL,
      ALTER COLUMN "portone_snapshot" DROP NOT NULL,
      ALTER COLUMN "portone_snapshot_hash" DROP NOT NULL,
      ALTER COLUMN "portone_store_i_d" DROP NOT NULL,
      ALTER COLUMN "portone_channel_key" DROP NOT NULL,
      ADD COLUMN "toss_payment_i_d" varchar,
      ADD COLUMN "toss_prepare_key" varchar,
      ADD COLUMN "toss_snapshot" jsonb,
      ADD COLUMN "toss_snapshot_hash" varchar,
      ADD COLUMN "toss_payment_mode" "enum_transactions_toss_payment_mode",
      ADD COLUMN "toss_client_key" varchar,
      ADD CONSTRAINT "transactions_provider_data_check" CHECK (
        CASE WHEN "payment_method"::text = 'toss' THEN
          "toss_payment_i_d" IS NOT NULL AND "toss_prepare_key" IS NOT NULL
          AND "toss_snapshot" IS NOT NULL AND "toss_snapshot_hash" IS NOT NULL
          AND "toss_payment_mode" IS NOT NULL AND "toss_client_key" IS NOT NULL
          AND num_nonnulls("portone_payment_i_d", "portone_prepare_key", "portone_snapshot",
            "portone_snapshot_hash", "portone_payment_mode", "portone_store_i_d", "portone_channel_key") = 0
        ELSE
          "portone_payment_i_d" IS NOT NULL AND "portone_prepare_key" IS NOT NULL
          AND "portone_snapshot" IS NOT NULL AND "portone_snapshot_hash" IS NOT NULL
          AND "portone_store_i_d" IS NOT NULL AND "portone_channel_key" IS NOT NULL
          AND num_nonnulls("toss_payment_i_d", "toss_prepare_key", "toss_snapshot",
            "toss_snapshot_hash", "toss_payment_mode", "toss_client_key") = 0
        END
      );
    CREATE UNIQUE INDEX "transactions_toss_toss_payment_i_d_idx" ON "transactions" ("toss_payment_i_d");
    CREATE UNIQUE INDEX "transactions_toss_toss_prepare_key_idx" ON "transactions" ("toss_prepare_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // No automatic downgrade after the first Toss write. Keep enum members and
  // the original DB default, so a pre-write app rollback never rewrites history.
  await db.execute(sql`
    LOCK TABLE "orders", "transactions" IN ACCESS EXCLUSIVE MODE;
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM "transactions" WHERE "payment_method"::text = 'toss')
        OR EXISTS (SELECT 1 FROM "orders" WHERE "payment_provider"::text = 'toss') THEN
        RAISE EXCEPTION 'Toss rows exist; use the reviewed payment-preserving recovery plan';
      END IF;
    END $$;
    ALTER TABLE "transactions"
      DROP CONSTRAINT "transactions_provider_data_check",
      DROP COLUMN "toss_payment_i_d",
      DROP COLUMN "toss_prepare_key",
      DROP COLUMN "toss_snapshot",
      DROP COLUMN "toss_snapshot_hash",
      DROP COLUMN "toss_payment_mode",
      DROP COLUMN "toss_client_key",
      ALTER COLUMN "portone_payment_i_d" SET NOT NULL,
      ALTER COLUMN "portone_prepare_key" SET NOT NULL,
      ALTER COLUMN "portone_snapshot" SET NOT NULL,
      ALTER COLUMN "portone_snapshot_hash" SET NOT NULL,
      ALTER COLUMN "portone_store_i_d" SET NOT NULL,
      ALTER COLUMN "portone_channel_key" SET NOT NULL;
    DROP TYPE "enum_transactions_toss_payment_mode";
  `)
}
