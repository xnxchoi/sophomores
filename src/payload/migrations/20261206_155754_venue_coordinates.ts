import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events_details_venues" ADD COLUMN "latitude" numeric;
  ALTER TABLE "events_details_venues" ADD COLUMN "longitude" numeric;
  ALTER TABLE "_events_v_version_details_venues" ADD COLUMN "latitude" numeric;
  ALTER TABLE "_events_v_version_details_venues" ADD COLUMN "longitude" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events_details_venues" DROP COLUMN "latitude";
  ALTER TABLE "events_details_venues" DROP COLUMN "longitude";
  ALTER TABLE "_events_v_version_details_venues" DROP COLUMN "latitude";
  ALTER TABLE "_events_v_version_details_venues" DROP COLUMN "longitude";`)
}
