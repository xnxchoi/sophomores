import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The edition page's own sections (owner, 6 Dec): products.page.sections, one block type with a kind. Only these tables and
// types are added. The snapshot beside this file is what the config declares (so the next migrate:create diffs clean), not
// a dump of the migrated database: it leaves out what SQL migrations own and the config does not declare, i.e.
// transactions_toss_key_fingerprint_check (20261204_000100), addresses_one_default_idx (20261206_030200) and
// commerce_order_requests_open_idx (20261206_030100); adding them makes migrate:create emit DROPs for live objects.
// Also disclosed: 20261206_030100 names its foreign keys inline (Postgres *_fkey) while the snapshot has Drizzle's *_fk
// names; no diff arises, but a later migration that drops those keys must use the names in the database.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_blocks_edition_section_kind" AS ENUM('cover', 'yearbook', 'membership', 'ticket', 'blend', 'plate', 'custom');
  CREATE TYPE "public"."enum__products_v_blocks_edition_section_kind" AS ENUM('cover', 'yearbook', 'membership', 'ticket', 'blend', 'plate', 'custom');
  CREATE TABLE "products_blocks_edition_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_products_blocks_edition_section_kind",
  	"image_id" uuid,
  	"block_name" varchar
  );
  
  CREATE TABLE "products_blocks_edition_section_locales" (
  	"title" varchar,
  	"body" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_products_v_blocks_edition_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"kind" "enum__products_v_blocks_edition_section_kind",
  	"image_id" uuid,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_products_v_blocks_edition_section_locales" (
  	"title" varchar,
  	"body" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  ALTER TABLE "products_blocks_edition_section" ADD CONSTRAINT "products_blocks_edition_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_blocks_edition_section" ADD CONSTRAINT "products_blocks_edition_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_blocks_edition_section_locales" ADD CONSTRAINT "products_blocks_edition_section_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_blocks_edition_section"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_blocks_edition_section" ADD CONSTRAINT "_products_v_blocks_edition_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v_blocks_edition_section" ADD CONSTRAINT "_products_v_blocks_edition_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_blocks_edition_section_locales" ADD CONSTRAINT "_products_v_blocks_edition_section_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_blocks_edition_section"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_blocks_edition_section_order_idx" ON "products_blocks_edition_section" USING btree ("_order");
  CREATE INDEX "products_blocks_edition_section_parent_id_idx" ON "products_blocks_edition_section" USING btree ("_parent_id");
  CREATE INDEX "products_blocks_edition_section_path_idx" ON "products_blocks_edition_section" USING btree ("_path");
  CREATE INDEX "products_blocks_edition_section_image_idx" ON "products_blocks_edition_section" USING btree ("image_id");
  CREATE UNIQUE INDEX "products_blocks_edition_section_locales_locale_parent_id_uni" ON "products_blocks_edition_section_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_blocks_edition_section_locales_parent_id_idx" ON "products_blocks_edition_section_locales" USING btree ("_parent_id");
  CREATE INDEX "_products_v_blocks_edition_section_order_idx" ON "_products_v_blocks_edition_section" USING btree ("_order");
  CREATE INDEX "_products_v_blocks_edition_section_parent_id_idx" ON "_products_v_blocks_edition_section" USING btree ("_parent_id");
  CREATE INDEX "_products_v_blocks_edition_section_path_idx" ON "_products_v_blocks_edition_section" USING btree ("_path");
  CREATE INDEX "_products_v_blocks_edition_section_image_idx" ON "_products_v_blocks_edition_section" USING btree ("image_id");
  CREATE UNIQUE INDEX "_products_v_blocks_edition_section_locales_locale_parent_id_" ON "_products_v_blocks_edition_section_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_blocks_edition_section_locales_parent_id_idx" ON "_products_v_blocks_edition_section_locales" USING btree ("_parent_id");`)
}

// Down drops the editors' saved sections (draft and published). Like the adjacent migrations it refuses once any exist,
// rather than deleting editorial content; remove those rows deliberately first if the rollback is really wanted. The
// parent tables are locked before the check, in the same transaction, so a save cannot slip in between check and drop.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   LOCK TABLE "products_blocks_edition_section", "_products_v_blocks_edition_section" IN ACCESS EXCLUSIVE MODE;
   DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM "products_blocks_edition_section") OR EXISTS (SELECT 1 FROM "_products_v_blocks_edition_section") THEN
      RAISE EXCEPTION 'Edition sections rollback refused: saved sections exist';
    END IF;
   END $$;
  ALTER TABLE "products_blocks_edition_section" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "products_blocks_edition_section_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_blocks_edition_section" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_blocks_edition_section_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_blocks_edition_section" CASCADE;
  DROP TABLE "products_blocks_edition_section_locales" CASCADE;
  DROP TABLE "_products_v_blocks_edition_section" CASCADE;
  DROP TABLE "_products_v_blocks_edition_section_locales" CASCADE;
  DROP TYPE "public"."enum_products_blocks_edition_section_kind";
  DROP TYPE "public"."enum__products_v_blocks_edition_section_kind";`)
}
