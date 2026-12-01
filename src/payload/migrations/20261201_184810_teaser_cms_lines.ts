import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_products_page_book_page_colours_ground" ADD VALUE 'noirPur' BEFORE 'noir';
  ALTER TYPE "public"."enum_products_page_book_page_colours_ink" ADD VALUE 'noirPur' BEFORE 'noir';
  ALTER TYPE "public"."enum__products_v_version_page_book_page_colours_ground" ADD VALUE 'noirPur' BEFORE 'noir';
  ALTER TYPE "public"."enum__products_v_version_page_book_page_colours_ink" ADD VALUE 'noirPur' BEFORE 'noir';
  ALTER TABLE "home_page_locales" ADD COLUMN "opening_line" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "problem_caption_a" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "problem_caption_b" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "orb_shrink_line" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "warp_reverse_line" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_opening_line" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_problem_caption_a" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_problem_caption_b" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_orb_shrink_line" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_warp_reverse_line" varchar;
  ALTER TABLE "home_page_locales" DROP COLUMN "warp_passage_line2";
  ALTER TABLE "home_page_locales" DROP COLUMN "commentary_line2";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_warp_passage_line2";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_commentary_line2";
  ALTER TABLE "events_locales" DROP COLUMN "warp_passage2";
  ALTER TABLE "events_locales" DROP COLUMN "warp_warp_caption";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_warp_passage2";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_warp_warp_caption";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ALTER COLUMN "page_book_page_colours_ground" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_page_book_page_colours_ground";
  CREATE TYPE "public"."enum_products_page_book_page_colours_ground" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  ALTER TABLE "products" ALTER COLUMN "page_book_page_colours_ground" SET DATA TYPE "public"."enum_products_page_book_page_colours_ground" USING "page_book_page_colours_ground"::"public"."enum_products_page_book_page_colours_ground";
  ALTER TABLE "products" ALTER COLUMN "page_book_page_colours_ink" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_page_book_page_colours_ink";
  CREATE TYPE "public"."enum_products_page_book_page_colours_ink" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  ALTER TABLE "products" ALTER COLUMN "page_book_page_colours_ink" SET DATA TYPE "public"."enum_products_page_book_page_colours_ink" USING "page_book_page_colours_ink"::"public"."enum_products_page_book_page_colours_ink";
  ALTER TABLE "_products_v" ALTER COLUMN "version_page_book_page_colours_ground" SET DATA TYPE text;
  DROP TYPE "public"."enum__products_v_version_page_book_page_colours_ground";
  CREATE TYPE "public"."enum__products_v_version_page_book_page_colours_ground" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  ALTER TABLE "_products_v" ALTER COLUMN "version_page_book_page_colours_ground" SET DATA TYPE "public"."enum__products_v_version_page_book_page_colours_ground" USING "version_page_book_page_colours_ground"::"public"."enum__products_v_version_page_book_page_colours_ground";
  ALTER TABLE "_products_v" ALTER COLUMN "version_page_book_page_colours_ink" SET DATA TYPE text;
  DROP TYPE "public"."enum__products_v_version_page_book_page_colours_ink";
  CREATE TYPE "public"."enum__products_v_version_page_book_page_colours_ink" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  ALTER TABLE "_products_v" ALTER COLUMN "version_page_book_page_colours_ink" SET DATA TYPE "public"."enum__products_v_version_page_book_page_colours_ink" USING "version_page_book_page_colours_ink"::"public"."enum__products_v_version_page_book_page_colours_ink";
  ALTER TABLE "home_page_locales" ADD COLUMN "warp_passage_line2" varchar DEFAULT 'We create the room where different worlds cross paths.';
  ALTER TABLE "home_page_locales" ADD COLUMN "commentary_line2" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_warp_passage_line2" varchar DEFAULT 'We create the room where different worlds cross paths.';
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_commentary_line2" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "warp_passage2" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "warp_warp_caption" varchar;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_warp_passage2" varchar;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_warp_warp_caption" varchar;
  ALTER TABLE "home_page_locales" DROP COLUMN "opening_line";
  ALTER TABLE "home_page_locales" DROP COLUMN "problem_caption_a";
  ALTER TABLE "home_page_locales" DROP COLUMN "problem_caption_b";
  ALTER TABLE "home_page_locales" DROP COLUMN "orb_shrink_line";
  ALTER TABLE "home_page_locales" DROP COLUMN "warp_reverse_line";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_opening_line";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_problem_caption_a";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_problem_caption_b";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_orb_shrink_line";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_warp_reverse_line";`)
}
