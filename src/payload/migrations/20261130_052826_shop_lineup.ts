import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_page_book_finish" AS ENUM('paper', 'cloth', 'gloss');
  CREATE TYPE "public"."enum__products_v_version_page_book_finish" AS ENUM('paper', 'cloth', 'gloss');
  CREATE TABLE "site_editorial_shop_shelf_pieces" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" uuid,
  	"url" varchar
  );
  
  CREATE TABLE "site_editorial_shop_shelf_pieces_locales" (
  	"title" varchar NOT NULL,
  	"line" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "products" ADD COLUMN "page_book_finish" "enum_products_page_book_finish";
  ALTER TABLE "products" ADD COLUMN "page_book_sticker_text" varchar;
  ALTER TABLE "products" ADD COLUMN "page_book_sticker_image_id" uuid;
  ALTER TABLE "products" ADD COLUMN "page_book_sticker_off" boolean;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_finish" "enum__products_v_version_page_book_finish";
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_sticker_text" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_sticker_image_id" uuid;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_sticker_off" boolean;
  ALTER TABLE "site_editorial_shop_shelf_pieces" ADD CONSTRAINT "site_editorial_shop_shelf_pieces_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_editorial_shop_shelf_pieces" ADD CONSTRAINT "site_editorial_shop_shelf_pieces_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_editorial"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_editorial_shop_shelf_pieces_locales" ADD CONSTRAINT "site_editorial_shop_shelf_pieces_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_editorial_shop_shelf_pieces"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_editorial_shop_shelf_pieces_order_idx" ON "site_editorial_shop_shelf_pieces" USING btree ("_order");
  CREATE INDEX "site_editorial_shop_shelf_pieces_parent_id_idx" ON "site_editorial_shop_shelf_pieces" USING btree ("_parent_id");
  CREATE INDEX "site_editorial_shop_shelf_pieces_image_idx" ON "site_editorial_shop_shelf_pieces" USING btree ("image_id");
  CREATE UNIQUE INDEX "site_editorial_shop_shelf_pieces_locales_locale_parent_id_un" ON "site_editorial_shop_shelf_pieces_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_editorial_shop_shelf_pieces_locales_parent_id_idx" ON "site_editorial_shop_shelf_pieces_locales" USING btree ("_parent_id");
  ALTER TABLE "products" ADD CONSTRAINT "products_page_book_sticker_image_id_media_id_fk" FOREIGN KEY ("page_book_sticker_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v" ADD CONSTRAINT "_products_v_version_page_book_sticker_image_id_media_id_fk" FOREIGN KEY ("version_page_book_sticker_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "products_page_book_sticker_page_book_sticker_image_idx" ON "products" USING btree ("page_book_sticker_image_id");
  CREATE INDEX "_products_v_version_page_book_sticker_version_page_book__idx" ON "_products_v" USING btree ("version_page_book_sticker_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_editorial_shop_shelf_pieces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_editorial_shop_shelf_pieces_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_editorial_shop_shelf_pieces" CASCADE;
  DROP TABLE "site_editorial_shop_shelf_pieces_locales" CASCADE;
  ALTER TABLE "products" DROP CONSTRAINT "products_page_book_sticker_image_id_media_id_fk";
  
  ALTER TABLE "_products_v" DROP CONSTRAINT "_products_v_version_page_book_sticker_image_id_media_id_fk";
  
  DROP INDEX "products_page_book_sticker_page_book_sticker_image_idx";
  DROP INDEX "_products_v_version_page_book_sticker_version_page_book__idx";
  ALTER TABLE "products" DROP COLUMN "page_book_finish";
  ALTER TABLE "products" DROP COLUMN "page_book_sticker_text";
  ALTER TABLE "products" DROP COLUMN "page_book_sticker_image_id";
  ALTER TABLE "products" DROP COLUMN "page_book_sticker_off";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_finish";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_sticker_text";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_sticker_image_id";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_book_sticker_off";
  DROP TYPE "public"."enum_products_page_book_finish";
  DROP TYPE "public"."enum__products_v_version_page_book_finish";`)
}
