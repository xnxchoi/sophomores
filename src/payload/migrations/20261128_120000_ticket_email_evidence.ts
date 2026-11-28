import { sql, type MigrateDownArgs, type MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE commerce_key_grant_intents ADD COLUMN ticket_email jsonb;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    LOCK TABLE commerce_key_grant_intents IN ACCESS EXCLUSIVE MODE;
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM commerce_key_grant_intents WHERE ticket_email IS NOT NULL) THEN
        RAISE EXCEPTION 'Cannot drop recorded ticket email evidence';
      END IF;
    END $$;
    ALTER TABLE commerce_key_grant_intents DROP COLUMN ticket_email;
  `);
}
