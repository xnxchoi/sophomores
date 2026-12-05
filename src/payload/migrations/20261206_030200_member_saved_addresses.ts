import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "enum_addresses_country" ADD VALUE IF NOT EXISTS 'KR';
    ALTER TABLE "addresses"
      ADD COLUMN "recipient_name" varchar,
      ADD COLUMN "delivery_instructions" varchar,
      ADD COLUMN "is_default" boolean DEFAULT false;
    ALTER TABLE "addresses" DROP CONSTRAINT "addresses_customer_id_users_id_fk";
    ALTER TABLE "addresses" ADD CONSTRAINT "addresses_customer_id_users_id_fk"
      FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE cascade;
    CREATE UNIQUE INDEX "addresses_one_default_idx" ON "addresses" ("customer_id")
      WHERE "is_default" IS TRUE AND "recipient_name" IS NOT NULL;
  `);
}

// Leave the additive enum value; removing it requires rebuilding the existing column type.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    LOCK TABLE "addresses" IN ACCESS EXCLUSIVE MODE;
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM "addresses" WHERE "recipient_name" IS NOT NULL) THEN
        RAISE EXCEPTION 'Saved addresses exist; refusing to discard member data';
      END IF;
    END $$;
    ALTER TABLE "addresses" DROP CONSTRAINT "addresses_customer_id_users_id_fk";
    ALTER TABLE "addresses" ADD CONSTRAINT "addresses_customer_id_users_id_fk"
      FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE set null;
    DROP INDEX "addresses_one_default_idx";
    ALTER TABLE "addresses" DROP COLUMN "is_default", DROP COLUMN "delivery_instructions", DROP COLUMN "recipient_name";
  `);
}
