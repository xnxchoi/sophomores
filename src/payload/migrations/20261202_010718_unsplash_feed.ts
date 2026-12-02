import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "unsplash_feed" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"collection_i_d" varchar DEFAULT 'ss4mf7XDnBo',
  	"refresh_hours" numeric DEFAULT 24,
  	"synced_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "media" ADD COLUMN "unsplash_photo_i_d" varchar;
  ALTER TABLE "media" ADD COLUMN "unsplash_photographer" varchar;
  ALTER TABLE "media" ADD COLUMN "unsplash_photographer_u_r_l" varchar;
  ALTER TABLE "media" ADD COLUMN "unsplash_page_u_r_l" varchar;
  ALTER TABLE "media" ADD COLUMN "unsplash_download_location" varchar;
  ALTER TABLE "media" ADD COLUMN "unsplash_used_at" timestamp(3) with time zone;
  CREATE UNIQUE INDEX "media_unsplash_unsplash_photo_i_d_idx" ON "media" USING btree ("unsplash_photo_i_d");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "unsplash_feed" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "unsplash_feed" CASCADE;
  DROP INDEX "media_unsplash_unsplash_photo_i_d_idx";
  ALTER TABLE "media" DROP COLUMN "unsplash_photo_i_d";
  ALTER TABLE "media" DROP COLUMN "unsplash_photographer";
  ALTER TABLE "media" DROP COLUMN "unsplash_photographer_u_r_l";
  ALTER TABLE "media" DROP COLUMN "unsplash_page_u_r_l";
  ALTER TABLE "media" DROP COLUMN "unsplash_download_location";
  ALTER TABLE "media" DROP COLUMN "unsplash_used_at";`)
}
