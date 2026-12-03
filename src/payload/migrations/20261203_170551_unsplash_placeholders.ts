import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_hero_image_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum__events_v_version_hero_image_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum_products_page_stage_art_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum_products_page_photos_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum__products_v_version_page_stage_art_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum__products_v_version_page_photos_placeholder" AS ENUM('site', 'on', 'off');
  CREATE TYPE "public"."enum_site_editorial_shop_shelf_pieces_image_placeholder" AS ENUM('site', 'on', 'off');
  ALTER TABLE "events" ADD COLUMN "hero_image_placeholder" "enum_events_hero_image_placeholder" DEFAULT 'site';
  ALTER TABLE "_events_v" ADD COLUMN "version_hero_image_placeholder" "enum__events_v_version_hero_image_placeholder" DEFAULT 'site';
  ALTER TABLE "products" ADD COLUMN "page_stage_art_placeholder" "enum_products_page_stage_art_placeholder" DEFAULT 'site';
  ALTER TABLE "products" ADD COLUMN "page_photos_placeholder" "enum_products_page_photos_placeholder" DEFAULT 'site';
  ALTER TABLE "_products_v" ADD COLUMN "version_page_stage_art_placeholder" "enum__products_v_version_page_stage_art_placeholder" DEFAULT 'site';
  ALTER TABLE "_products_v" ADD COLUMN "version_page_photos_placeholder" "enum__products_v_version_page_photos_placeholder" DEFAULT 'site';
  ALTER TABLE "site_editorial_shop_shelf_pieces" ADD COLUMN "image_placeholder" "enum_site_editorial_shop_shelf_pieces_image_placeholder" DEFAULT 'site';
  ALTER TABLE "unsplash_feed" ADD COLUMN "placeholders_event_hero_image" boolean DEFAULT true;
  ALTER TABLE "unsplash_feed" ADD COLUMN "placeholders_product_stage_art" boolean DEFAULT true;
  ALTER TABLE "unsplash_feed" ADD COLUMN "placeholders_product_photos" boolean DEFAULT false;
  ALTER TABLE "unsplash_feed" ADD COLUMN "placeholders_shelf_piece_image" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" DROP COLUMN "hero_image_placeholder";
  ALTER TABLE "_events_v" DROP COLUMN "version_hero_image_placeholder";
  ALTER TABLE "products" DROP COLUMN "page_stage_art_placeholder";
  ALTER TABLE "products" DROP COLUMN "page_photos_placeholder";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_stage_art_placeholder";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_photos_placeholder";
  ALTER TABLE "site_editorial_shop_shelf_pieces" DROP COLUMN "image_placeholder";
  ALTER TABLE "unsplash_feed" DROP COLUMN "placeholders_event_hero_image";
  ALTER TABLE "unsplash_feed" DROP COLUMN "placeholders_product_stage_art";
  ALTER TABLE "unsplash_feed" DROP COLUMN "placeholders_product_photos";
  ALTER TABLE "unsplash_feed" DROP COLUMN "placeholders_shelf_piece_image";
  DROP TYPE "public"."enum_events_hero_image_placeholder";
  DROP TYPE "public"."enum__events_v_version_hero_image_placeholder";
  DROP TYPE "public"."enum_products_page_stage_art_placeholder";
  DROP TYPE "public"."enum_products_page_photos_placeholder";
  DROP TYPE "public"."enum__products_v_version_page_stage_art_placeholder";
  DROP TYPE "public"."enum__products_v_version_page_photos_placeholder";
  DROP TYPE "public"."enum_site_editorial_shop_shelf_pieces_image_placeholder";`)
}
