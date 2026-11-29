import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_page_texts" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "home_page_texts_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_home_page_v_version_texts" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_page_v_version_texts_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  ALTER TABLE "home_page_locales" ADD COLUMN "orbit_return" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "commentary_line1" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "commentary_line2" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "closing_headline" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "light_line" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "event_pitch" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "tickets_open_label" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "perks_line" varchar;
  ALTER TABLE "home_page_locales" ADD COLUMN "pre_register_label" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_orbit_return" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_commentary_line1" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_commentary_line2" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_closing_headline" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_light_line" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_event_pitch" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_tickets_open_label" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_perks_line" varchar;
  ALTER TABLE "_home_page_v_locales" ADD COLUMN "version_pre_register_label" varchar;
  ALTER TABLE "pre_launch_signups" ADD COLUMN "message_consent" boolean DEFAULT false;
  ALTER TABLE "pre_launch_signups" ADD COLUMN "message_consent_at" timestamp(3) with time zone;
  ALTER TABLE "pre_launch_signups" ADD COLUMN "message_consent_version" varchar;
  ALTER TABLE "home_page_texts" ADD CONSTRAINT "home_page_texts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_texts_locales" ADD CONSTRAINT "home_page_texts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page_texts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_texts" ADD CONSTRAINT "_home_page_v_version_texts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_texts_locales" ADD CONSTRAINT "_home_page_v_version_texts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v_version_texts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_page_texts_order_idx" ON "home_page_texts" USING btree ("_order");
  CREATE INDEX "home_page_texts_parent_id_idx" ON "home_page_texts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_page_texts_locales_locale_parent_id_unique" ON "home_page_texts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_page_texts_locales_parent_id_idx" ON "home_page_texts_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_page_v_version_texts_order_idx" ON "_home_page_v_version_texts" USING btree ("_order");
  CREATE INDEX "_home_page_v_version_texts_parent_id_idx" ON "_home_page_v_version_texts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_home_page_v_version_texts_locales_locale_parent_id_unique" ON "_home_page_v_version_texts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_page_v_version_texts_locales_parent_id_idx" ON "_home_page_v_version_texts_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_page_texts" CASCADE;
  DROP TABLE "home_page_texts_locales" CASCADE;
  DROP TABLE "_home_page_v_version_texts" CASCADE;
  DROP TABLE "_home_page_v_version_texts_locales" CASCADE;
  ALTER TABLE "home_page_locales" DROP COLUMN "orbit_return";
  ALTER TABLE "home_page_locales" DROP COLUMN "commentary_line1";
  ALTER TABLE "home_page_locales" DROP COLUMN "commentary_line2";
  ALTER TABLE "home_page_locales" DROP COLUMN "closing_headline";
  ALTER TABLE "home_page_locales" DROP COLUMN "light_line";
  ALTER TABLE "home_page_locales" DROP COLUMN "event_pitch";
  ALTER TABLE "home_page_locales" DROP COLUMN "tickets_open_label";
  ALTER TABLE "home_page_locales" DROP COLUMN "perks_line";
  ALTER TABLE "home_page_locales" DROP COLUMN "pre_register_label";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_orbit_return";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_commentary_line1";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_commentary_line2";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_closing_headline";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_light_line";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_event_pitch";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_tickets_open_label";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_perks_line";
  ALTER TABLE "_home_page_v_locales" DROP COLUMN "version_pre_register_label";
  ALTER TABLE "pre_launch_signups" DROP COLUMN "message_consent";
  ALTER TABLE "pre_launch_signups" DROP COLUMN "message_consent_at";
  ALTER TABLE "pre_launch_signups" DROP COLUMN "message_consent_version";`)
}
