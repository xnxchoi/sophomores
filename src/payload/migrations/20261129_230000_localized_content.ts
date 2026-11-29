import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "products_page_formats_locales" (
  	"label" varchar,
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_inclusions_locales" (
  	"label" varchar,
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_about_links_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_praise_locales" (
  	"quote" varchar,
  	"name" varchar,
  	"role" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_materials_locales" (
  	"item" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_techniques_locales" (
  	"item" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_page_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "products_locales" (
  	"page_shelf_title" varchar,
  	"page_kicker" varchar,
  	"page_byline" varchar,
  	"page_long_description" jsonb,
  	"page_about_heading" varchar,
  	"page_about_body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_formats_locales" (
  	"label" varchar,
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_inclusions_locales" (
  	"label" varchar,
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_about_links_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_praise_locales" (
  	"quote" varchar,
  	"name" varchar,
  	"role" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_materials_locales" (
  	"item" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_techniques_locales" (
  	"item" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_version_page_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_products_v_locales" (
  	"version_page_shelf_title" varchar,
  	"version_page_kicker" varchar,
  	"version_page_byline" varchar,
  	"version_page_long_description" jsonb,
  	"version_page_about_heading" varchar,
  	"version_page_about_body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  ALTER TABLE "business_info_locales" ADD COLUMN "trade_name" varchar;
  ALTER TABLE "business_info_locales" ADD COLUMN "representative" varchar;
  ALTER TABLE "business_info_locales" ADD COLUMN "business_address" varchar;
  ALTER TABLE "business_info_locales" ADD COLUMN "hosting_provider" varchar;
  ALTER TABLE "products_page_formats_locales" ADD CONSTRAINT "products_page_formats_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_formats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_inclusions_locales" ADD CONSTRAINT "products_page_inclusions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_inclusions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_about_links_locales" ADD CONSTRAINT "products_page_about_links_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_about_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_praise_locales" ADD CONSTRAINT "products_page_praise_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_praise"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_materials_locales" ADD CONSTRAINT "products_page_materials_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_materials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_techniques_locales" ADD CONSTRAINT "products_page_techniques_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_techniques"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_gallery_locales" ADD CONSTRAINT "products_page_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products_page_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_locales" ADD CONSTRAINT "products_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_formats_locales" ADD CONSTRAINT "_products_v_version_page_formats_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_formats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_inclusions_locales" ADD CONSTRAINT "_products_v_version_page_inclusions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_inclusions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_about_links_locales" ADD CONSTRAINT "_products_v_version_page_about_links_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_about_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_praise_locales" ADD CONSTRAINT "_products_v_version_page_praise_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_praise"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_materials_locales" ADD CONSTRAINT "_products_v_version_page_materials_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_materials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_techniques_locales" ADD CONSTRAINT "_products_v_version_page_techniques_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_techniques"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_gallery_locales" ADD CONSTRAINT "_products_v_version_page_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v_version_page_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_locales" ADD CONSTRAINT "_products_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "products_page_formats_locales_locale_parent_id_unique" ON "products_page_formats_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_formats_locales_parent_id_idx" ON "products_page_formats_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_inclusions_locales_locale_parent_id_unique" ON "products_page_inclusions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_inclusions_locales_parent_id_idx" ON "products_page_inclusions_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_about_links_locales_locale_parent_id_unique" ON "products_page_about_links_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_about_links_locales_parent_id_idx" ON "products_page_about_links_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_praise_locales_locale_parent_id_unique" ON "products_page_praise_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_praise_locales_parent_id_idx" ON "products_page_praise_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_materials_locales_locale_parent_id_unique" ON "products_page_materials_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_materials_locales_parent_id_idx" ON "products_page_materials_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_techniques_locales_locale_parent_id_unique" ON "products_page_techniques_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_techniques_locales_parent_id_idx" ON "products_page_techniques_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_page_gallery_locales_locale_parent_id_unique" ON "products_page_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_page_gallery_locales_parent_id_idx" ON "products_page_gallery_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "products_locales_locale_parent_id_unique" ON "products_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_locales_parent_id_idx" ON "products_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_formats_locales_locale_parent_id_un" ON "_products_v_version_page_formats_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_formats_locales_parent_id_idx" ON "_products_v_version_page_formats_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_inclusions_locales_locale_parent_id" ON "_products_v_version_page_inclusions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_inclusions_locales_parent_id_idx" ON "_products_v_version_page_inclusions_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_about_links_locales_locale_parent_i" ON "_products_v_version_page_about_links_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_about_links_locales_parent_id_idx" ON "_products_v_version_page_about_links_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_praise_locales_locale_parent_id_uni" ON "_products_v_version_page_praise_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_praise_locales_parent_id_idx" ON "_products_v_version_page_praise_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_materials_locales_locale_parent_id_" ON "_products_v_version_page_materials_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_materials_locales_parent_id_idx" ON "_products_v_version_page_materials_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_techniques_locales_locale_parent_id" ON "_products_v_version_page_techniques_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_techniques_locales_parent_id_idx" ON "_products_v_version_page_techniques_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_version_page_gallery_locales_locale_parent_id_un" ON "_products_v_version_page_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_version_page_gallery_locales_parent_id_idx" ON "_products_v_version_page_gallery_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_products_v_locales_locale_parent_id_unique" ON "_products_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_products_v_locales_parent_id_idx" ON "_products_v_locales" USING btree ("_parent_id");

  -- Owner, 29 Nov: keep every existing value. Each text that was shared by both languages is copied into both, so
  -- nothing goes blank and editing one language afterwards leaves the other alone.
  INSERT INTO "products_page_formats_locales" ("label", "note", "_locale", "_parent_id") SELECT s."label", s."note", l.code::"_locales", s."id" FROM "products_page_formats" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_inclusions_locales" ("label", "note", "_locale", "_parent_id") SELECT s."label", s."note", l.code::"_locales", s."id" FROM "products_page_inclusions" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_about_links_locales" ("label", "_locale", "_parent_id") SELECT s."label", l.code::"_locales", s."id" FROM "products_page_about_links" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_praise_locales" ("quote", "name", "role", "_locale", "_parent_id") SELECT s."quote", s."name", s."role", l.code::"_locales", s."id" FROM "products_page_praise" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_materials_locales" ("item", "_locale", "_parent_id") SELECT s."item", l.code::"_locales", s."id" FROM "products_page_materials" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_techniques_locales" ("item", "_locale", "_parent_id") SELECT s."item", l.code::"_locales", s."id" FROM "products_page_techniques" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_page_gallery_locales" ("caption", "_locale", "_parent_id") SELECT s."caption", l.code::"_locales", s."id" FROM "products_page_gallery" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "products_locales" ("page_shelf_title", "page_kicker", "page_byline", "page_long_description", "page_about_heading", "page_about_body", "_locale", "_parent_id") SELECT s."page_shelf_title", s."page_kicker", s."page_byline", s."page_long_description", s."page_about_heading", s."page_about_body", l.code::"_locales", s."id" FROM "products" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_formats_locales" ("label", "note", "_locale", "_parent_id") SELECT s."label", s."note", l.code::"_locales", s."id" FROM "_products_v_version_page_formats" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_inclusions_locales" ("label", "note", "_locale", "_parent_id") SELECT s."label", s."note", l.code::"_locales", s."id" FROM "_products_v_version_page_inclusions" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_about_links_locales" ("label", "_locale", "_parent_id") SELECT s."label", l.code::"_locales", s."id" FROM "_products_v_version_page_about_links" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_praise_locales" ("quote", "name", "role", "_locale", "_parent_id") SELECT s."quote", s."name", s."role", l.code::"_locales", s."id" FROM "_products_v_version_page_praise" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_materials_locales" ("item", "_locale", "_parent_id") SELECT s."item", l.code::"_locales", s."id" FROM "_products_v_version_page_materials" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_techniques_locales" ("item", "_locale", "_parent_id") SELECT s."item", l.code::"_locales", s."id" FROM "_products_v_version_page_techniques" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_version_page_gallery_locales" ("caption", "_locale", "_parent_id") SELECT s."caption", l.code::"_locales", s."id" FROM "_products_v_version_page_gallery" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "_products_v_locales" ("version_page_shelf_title", "version_page_kicker", "version_page_byline", "version_page_long_description", "version_page_about_heading", "version_page_about_body", "_locale", "_parent_id") SELECT s."version_page_shelf_title", s."version_page_kicker", s."version_page_byline", s."version_page_long_description", s."version_page_about_heading", s."version_page_about_body", l.code::"_locales", s."id" FROM "_products_v" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code);
  INSERT INTO "business_info_locales" ("trade_name", "representative", "business_address", "hosting_provider", "_locale", "_parent_id") SELECT s."trade_name", s."representative", s."business_address", s."hosting_provider", l.code::"_locales", s."id" FROM "business_info" s CROSS JOIN (VALUES ('ko'), ('en')) AS l(code) ON CONFLICT ("_locale", "_parent_id") DO UPDATE SET "trade_name" = EXCLUDED."trade_name", "representative" = EXCLUDED."representative", "business_address" = EXCLUDED."business_address", "hosting_provider" = EXCLUDED."hosting_provider";

  ALTER TABLE "products_page_formats" DROP COLUMN "label";
  ALTER TABLE "products_page_formats" DROP COLUMN "note";
  ALTER TABLE "products_page_inclusions" DROP COLUMN "label";
  ALTER TABLE "products_page_inclusions" DROP COLUMN "note";
  ALTER TABLE "products_page_about_links" DROP COLUMN "label";
  ALTER TABLE "products_page_praise" DROP COLUMN "quote";
  ALTER TABLE "products_page_praise" DROP COLUMN "name";
  ALTER TABLE "products_page_praise" DROP COLUMN "role";
  ALTER TABLE "products_page_materials" DROP COLUMN "item";
  ALTER TABLE "products_page_techniques" DROP COLUMN "item";
  ALTER TABLE "products_page_gallery" DROP COLUMN "caption";
  ALTER TABLE "products" DROP COLUMN "page_shelf_title";
  ALTER TABLE "products" DROP COLUMN "page_kicker";
  ALTER TABLE "products" DROP COLUMN "page_byline";
  ALTER TABLE "products" DROP COLUMN "page_long_description";
  ALTER TABLE "products" DROP COLUMN "page_about_heading";
  ALTER TABLE "products" DROP COLUMN "page_about_body";
  ALTER TABLE "_products_v_version_page_formats" DROP COLUMN "label";
  ALTER TABLE "_products_v_version_page_formats" DROP COLUMN "note";
  ALTER TABLE "_products_v_version_page_inclusions" DROP COLUMN "label";
  ALTER TABLE "_products_v_version_page_inclusions" DROP COLUMN "note";
  ALTER TABLE "_products_v_version_page_about_links" DROP COLUMN "label";
  ALTER TABLE "_products_v_version_page_praise" DROP COLUMN "quote";
  ALTER TABLE "_products_v_version_page_praise" DROP COLUMN "name";
  ALTER TABLE "_products_v_version_page_praise" DROP COLUMN "role";
  ALTER TABLE "_products_v_version_page_materials" DROP COLUMN "item";
  ALTER TABLE "_products_v_version_page_techniques" DROP COLUMN "item";
  ALTER TABLE "_products_v_version_page_gallery" DROP COLUMN "caption";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_shelf_title";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_kicker";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_byline";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_long_description";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_about_heading";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_about_body";
  ALTER TABLE "business_info" DROP COLUMN "trade_name";
  ALTER TABLE "business_info" DROP COLUMN "representative";
  ALTER TABLE "business_info" DROP COLUMN "business_address";
  ALTER TABLE "business_info" DROP COLUMN "hosting_provider";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "products_page_formats_locales" CASCADE;
  DROP TABLE "products_page_inclusions_locales" CASCADE;
  DROP TABLE "products_page_about_links_locales" CASCADE;
  DROP TABLE "products_page_praise_locales" CASCADE;
  DROP TABLE "products_page_materials_locales" CASCADE;
  DROP TABLE "products_page_techniques_locales" CASCADE;
  DROP TABLE "products_page_gallery_locales" CASCADE;
  DROP TABLE "products_locales" CASCADE;
  DROP TABLE "_products_v_version_page_formats_locales" CASCADE;
  DROP TABLE "_products_v_version_page_inclusions_locales" CASCADE;
  DROP TABLE "_products_v_version_page_about_links_locales" CASCADE;
  DROP TABLE "_products_v_version_page_praise_locales" CASCADE;
  DROP TABLE "_products_v_version_page_materials_locales" CASCADE;
  DROP TABLE "_products_v_version_page_techniques_locales" CASCADE;
  DROP TABLE "_products_v_version_page_gallery_locales" CASCADE;
  DROP TABLE "_products_v_locales" CASCADE;
  ALTER TABLE "products_page_formats" ADD COLUMN "label" varchar;
  ALTER TABLE "products_page_formats" ADD COLUMN "note" varchar;
  ALTER TABLE "products_page_inclusions" ADD COLUMN "label" varchar;
  ALTER TABLE "products_page_inclusions" ADD COLUMN "note" varchar;
  ALTER TABLE "products_page_about_links" ADD COLUMN "label" varchar;
  ALTER TABLE "products_page_praise" ADD COLUMN "quote" varchar;
  ALTER TABLE "products_page_praise" ADD COLUMN "name" varchar;
  ALTER TABLE "products_page_praise" ADD COLUMN "role" varchar;
  ALTER TABLE "products_page_materials" ADD COLUMN "item" varchar;
  ALTER TABLE "products_page_techniques" ADD COLUMN "item" varchar;
  ALTER TABLE "products_page_gallery" ADD COLUMN "caption" varchar;
  ALTER TABLE "products" ADD COLUMN "page_shelf_title" varchar;
  ALTER TABLE "products" ADD COLUMN "page_kicker" varchar;
  ALTER TABLE "products" ADD COLUMN "page_byline" varchar;
  ALTER TABLE "products" ADD COLUMN "page_long_description" jsonb;
  ALTER TABLE "products" ADD COLUMN "page_about_heading" varchar;
  ALTER TABLE "products" ADD COLUMN "page_about_body" jsonb;
  ALTER TABLE "_products_v_version_page_formats" ADD COLUMN "label" varchar;
  ALTER TABLE "_products_v_version_page_formats" ADD COLUMN "note" varchar;
  ALTER TABLE "_products_v_version_page_inclusions" ADD COLUMN "label" varchar;
  ALTER TABLE "_products_v_version_page_inclusions" ADD COLUMN "note" varchar;
  ALTER TABLE "_products_v_version_page_about_links" ADD COLUMN "label" varchar;
  ALTER TABLE "_products_v_version_page_praise" ADD COLUMN "quote" varchar;
  ALTER TABLE "_products_v_version_page_praise" ADD COLUMN "name" varchar;
  ALTER TABLE "_products_v_version_page_praise" ADD COLUMN "role" varchar;
  ALTER TABLE "_products_v_version_page_materials" ADD COLUMN "item" varchar;
  ALTER TABLE "_products_v_version_page_techniques" ADD COLUMN "item" varchar;
  ALTER TABLE "_products_v_version_page_gallery" ADD COLUMN "caption" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_shelf_title" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_kicker" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_byline" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_long_description" jsonb;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_about_heading" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_about_body" jsonb;
  ALTER TABLE "business_info" ADD COLUMN "trade_name" varchar;
  ALTER TABLE "business_info" ADD COLUMN "representative" varchar;
  ALTER TABLE "business_info" ADD COLUMN "business_address" varchar;
  ALTER TABLE "business_info" ADD COLUMN "hosting_provider" varchar;
  ALTER TABLE "business_info_locales" DROP COLUMN "trade_name";
  ALTER TABLE "business_info_locales" DROP COLUMN "representative";
  ALTER TABLE "business_info_locales" DROP COLUMN "business_address";
  ALTER TABLE "business_info_locales" DROP COLUMN "hosting_provider";`)
}
