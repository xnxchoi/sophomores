import { sql, type MigrateDownArgs, type MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Today's Edition I limit is business data. Keep explicit staff values and
  // backfill the drafts too, so a later publish does not undo the setting.
  await db.execute(sql`
    UPDATE products SET maximum_per_person = 1
    WHERE commerce_model = 'native-edition-v2' AND maximum_per_person IS NULL
      AND id IN ('c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1001', 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1002',
                 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1003', 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1004',
                 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1005');
    UPDATE _products_v SET version_maximum_per_person = 1
    WHERE version_commerce_model = 'native-edition-v2' AND version_maximum_per_person IS NULL
      AND parent_id IN ('c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1001', 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1002',
                        'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1003', 'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1004',
                        'c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1005');
  `);
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Rollback intentionally retains the backfilled caps as valid business data.
  // The previous app enforces one, and a staff-entered 1 is indistinguishable from a backfilled 1.
}
