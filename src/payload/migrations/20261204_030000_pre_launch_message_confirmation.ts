import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "pre_launch_signups"
      ADD COLUMN "message_confirmed_at" timestamptz(3),
      ADD COLUMN "message_confirmation_hash" varchar,
      ADD COLUMN "message_confirmation_expires_at" timestamptz(3);
    CREATE UNIQUE INDEX "pre_launch_signups_message_confirmation_hash_idx"
      ON "pre_launch_signups" ("message_confirmation_hash");
    UPDATE "pre_launch_signups" SET "message_consent" = false WHERE "message_consent" IS TRUE;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "pre_launch_signups" SET "message_consent" = false WHERE "message_consent" IS TRUE;
    ALTER TABLE "pre_launch_signups"
      DROP COLUMN "message_confirmed_at",
      DROP COLUMN "message_confirmation_hash",
      DROP COLUMN "message_confirmation_expires_at";
  `);
}
