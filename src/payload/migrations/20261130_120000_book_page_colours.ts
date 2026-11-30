import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_page_book_page_colours_ground" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  CREATE TYPE "public"."enum_products_page_book_page_colours_ink" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  CREATE TYPE "public"."enum__products_v_version_page_book_page_colours_ground" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  CREATE TYPE "public"."enum__products_v_version_page_book_page_colours_ink" AS ENUM('noir', 'gris900', 'gris700', 'gris600', 'gris500', 'gris200', 'blanc', 'os', 'vert900', 'vert800', 'prune900', 'prune800', 'prune700', 'rouge700', 'rouge600', 'orange600', 'orange500', 'orange400', 'olive500', 'olive300', 'bleu800', 'bleu600', 'bleu400');
  ALTER TABLE "products" ADD COLUMN "page_book_page_colours_ground" "enum_products_page_book_page_colours_ground";
  ALTER TABLE "products" ADD COLUMN "page_book_page_colours_ink" "enum_products_page_book_page_colours_ink";
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_page_colours_ground" "enum__products_v_version_page_book_page_colours_ground";
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_page_colours_ink" "enum__products_v_version_page_book_page_colours_ink";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "page_book_page_colours_ground";
  ALTER TABLE "products" DROP COLUMN "page_book_page_colours_ink";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_page_colours_ground";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_page_colours_ink";
  DROP TYPE "public"."enum_products_page_book_page_colours_ground";
  DROP TYPE "public"."enum_products_page_book_page_colours_ink";
  DROP TYPE "public"."enum__products_v_version_page_book_page_colours_ground";
  DROP TYPE "public"."enum__products_v_version_page_book_page_colours_ink";`)
}
