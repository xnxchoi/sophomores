import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Run on the actual updated row: a CMS read-before-write hook can race an inbox
  // confirmation or another staff edit between its read and its write.
  await db.execute(sql`
    ALTER TABLE "pre_launch_signups"
      ADD COLUMN "message_confirmed_at" timestamptz(3),
      ADD COLUMN "message_confirmation_hash" varchar,
      ADD COLUMN "message_confirmation_email" varchar,
      ADD COLUMN "message_confirmation_expires_at" timestamptz(3);
    CREATE UNIQUE INDEX "pre_launch_signups_message_confirmation_hash_idx"
      ON "pre_launch_signups" ("message_confirmation_hash");
    UPDATE "pre_launch_signups" SET "message_consent" = false WHERE "message_consent" IS TRUE;

    CREATE FUNCTION "pre_launch_clear_consent_on_email_change"() RETURNS trigger
      LANGUAGE plpgsql AS $$
    BEGIN
      NEW.message_consent := false;
      NEW.message_consent_at := NULL;
      NEW.message_consent_version := NULL;
      NEW.message_confirmed_at := NULL;
      NEW.message_confirmation_hash := NULL;
      NEW.message_confirmation_email := NULL;
      NEW.message_confirmation_expires_at := NULL;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER "pre_launch_clear_consent_on_email_change"
      BEFORE UPDATE OF "email" ON "pre_launch_signups"
      FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email)
      EXECUTE FUNCTION "pre_launch_clear_consent_on_email_change"();
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TRIGGER "pre_launch_clear_consent_on_email_change" ON "pre_launch_signups";
    DROP FUNCTION "pre_launch_clear_consent_on_email_change"();
    UPDATE "pre_launch_signups" SET "message_consent" = false WHERE "message_consent" IS TRUE;
    ALTER TABLE "pre_launch_signups"
      DROP COLUMN "message_confirmed_at",
      DROP COLUMN "message_confirmation_hash",
      DROP COLUMN "message_confirmation_email",
      DROP COLUMN "message_confirmation_expires_at";
  `);
}
