import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  // PostgreSQL requires the enum label to commit before it can be used as a default.
  // The label addition is intentionally idempotent in case the later DDL rolls back.
  await payload.db.pool.query(`ALTER TYPE "public"."enum_admins_role" ADD VALUE IF NOT EXISTS 'viewer'`);
  await db.execute(sql`
  LOCK TABLE "products_page_book_pages", "_products_v_version_page_book_pages" IN ACCESS EXCLUSIVE MODE;
  DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM "products_page_book_pages") OR
       EXISTS (SELECT 1 FROM "_products_v_version_page_book_pages") THEN
      RAISE EXCEPTION 'Tonight fields requires empty legacy book-page tables';
    END IF;
  END $$;
   CREATE TYPE "public"."enum_events_details_status" AS ENUM('scheduled', 'postponed', 'cancelled');
  CREATE TYPE "public"."enum_events_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_version_details_status" AS ENUM('scheduled', 'postponed', 'cancelled');
  CREATE TYPE "public"."enum__events_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_published_locale" AS ENUM('en', 'ko');
  CREATE TYPE "public"."enum_products_page_book_draft_pages_kind" AS ENUM('plain', 'logo', 'title', 'colophon', 'contents', 'epigraph', 'prose', 'heading');
  CREATE TYPE "public"."enum_products_page_book_inside_source" AS ENUM('images', 'pdf', 'draft');
  CREATE TYPE "public"."enum__products_v_version_page_book_draft_pages_kind" AS ENUM('plain', 'logo', 'title', 'colophon', 'contents', 'epigraph', 'prose', 'heading');
  CREATE TYPE "public"."enum__products_v_version_page_book_inside_source" AS ENUM('images', 'pdf', 'draft');
  CREATE TYPE "public"."enum_orders_payment_mode" AS ENUM('test', 'live', 'manual');
  CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('card', 'bank-transfer');
  CREATE TYPE "public"."enum_transactions_portone_payment_mode" AS ENUM('test', 'live', 'manual');
  CREATE TYPE "public"."enum_transactions_checkout_method" AS ENUM('card', 'bank-transfer');
  ALTER TYPE "public"."enum_orders_status" ADD VALUE 'awaiting-transfer' BEFORE 'pending';
  ALTER TYPE "public"."enum_orders_payment_provider" ADD VALUE 'bank-transfer' BEFORE 'complimentary';
  CREATE TABLE "events_details_venues" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "map_url" varchar
  );

  CREATE TABLE "events_details_venues_locales" (
    "name" varchar,
    "address" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" varchar NOT NULL
  );

  CREATE TABLE "events_details_schedule" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "time" varchar
  );

  CREATE TABLE "events_details_schedule_locales" (
    "item" varchar,
    "note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" varchar NOT NULL
  );

  CREATE TABLE "events" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "slug" varchar,
    "ticket_event_id" uuid,
    "hero_image_id" uuid,
    "details_starts_at" timestamp(3) with time zone,
    "details_ends_at" timestamp(3) with time zone,
    "details_status" "enum_events_details_status" DEFAULT 'scheduled',
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_events_status" DEFAULT 'draft'
  );

  CREATE TABLE "events_locales" (
    "details_title" varchar,
    "details_tagline" varchar,
    "details_concept" varchar,
    "details_theme" varchar,
    "details_brief" varchar,
    "details_body" jsonb,
    "warp_prelude_left" varchar,
    "warp_prelude_right" varchar,
    "warp_passage1" varchar,
    "warp_passage2" varchar,
    "warp_warp_caption" varchar,
    "warp_notice1_sender" varchar,
    "warp_notice1_time" varchar,
    "warp_notice1_body" varchar,
    "warp_notice2_sender" varchar,
    "warp_notice2_time" varchar,
    "warp_notice2_body" varchar,
    "warp_center_headline" varchar,
    "warp_skip_label" varchar,
    "warp_chapter_labels_hero" varchar,
    "warp_chapter_labels_origin" varchar,
    "warp_chapter_labels_strategy" varchar,
    "warp_chapter_labels_people" varchar,
    "warp_chapter_labels_contacts" varchar,
    "shop_kicker" varchar,
    "shop_blurb" varchar,
    "ticket_name" varchar,
    "ticket_note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" uuid NOT NULL
  );

  CREATE TABLE "_events_v_version_details_venues" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "map_url" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "_events_v_version_details_venues_locales" (
    "name" varchar,
    "address" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" uuid NOT NULL
  );

  CREATE TABLE "_events_v_version_details_schedule" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "time" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "_events_v_version_details_schedule_locales" (
    "item" varchar,
    "note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" uuid NOT NULL
  );

  CREATE TABLE "_events_v" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "parent_id" uuid,
    "version_slug" varchar,
    "version_ticket_event_id" uuid,
    "version_hero_image_id" uuid,
    "version_details_starts_at" timestamp(3) with time zone,
    "version_details_ends_at" timestamp(3) with time zone,
    "version_details_status" "enum__events_v_version_details_status" DEFAULT 'scheduled',
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__events_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__events_v_published_locale",
    "latest" boolean,
    "autosave" boolean
  );

  CREATE TABLE "_events_v_locales" (
    "version_details_title" varchar,
    "version_details_tagline" varchar,
    "version_details_concept" varchar,
    "version_details_theme" varchar,
    "version_details_brief" varchar,
    "version_details_body" jsonb,
    "version_warp_prelude_left" varchar,
    "version_warp_prelude_right" varchar,
    "version_warp_passage1" varchar,
    "version_warp_passage2" varchar,
    "version_warp_warp_caption" varchar,
    "version_warp_notice1_sender" varchar,
    "version_warp_notice1_time" varchar,
    "version_warp_notice1_body" varchar,
    "version_warp_notice2_sender" varchar,
    "version_warp_notice2_time" varchar,
    "version_warp_notice2_body" varchar,
    "version_warp_center_headline" varchar,
    "version_warp_skip_label" varchar,
    "version_warp_chapter_labels_hero" varchar,
    "version_warp_chapter_labels_origin" varchar,
    "version_warp_chapter_labels_strategy" varchar,
    "version_warp_chapter_labels_people" varchar,
    "version_warp_chapter_labels_contacts" varchar,
    "version_shop_kicker" varchar,
    "version_shop_blurb" varchar,
    "version_ticket_name" varchar,
    "version_ticket_note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" uuid NOT NULL
  );

  CREATE TABLE "products_page_inclusions" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "note" varchar
  );

  CREATE TABLE "products_page_book_draft_pages" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "kind" "enum_products_page_book_draft_pages_kind" DEFAULT 'prose',
    "heading" varchar,
    "body" varchar,
    "folio" varchar
  );

  CREATE TABLE "_products_v_version_page_inclusions" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "label" varchar,
    "note" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "_products_v_version_page_book_draft_pages" (
    "_order" integer NOT NULL,
    "_parent_id" uuid NOT NULL,
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "kind" "enum__products_v_version_page_book_draft_pages_kind" DEFAULT 'prose',
    "heading" varchar,
    "body" varchar,
    "folio" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "bank_transfer_settings" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "enabled" boolean DEFAULT false,
    "bank_name" varchar,
    "holder" varchar,
    "account_number" varchar,
    "deadline_hours" numeric DEFAULT 48 NOT NULL,
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  ALTER TABLE "products_page_book_pages" DROP CONSTRAINT "products_page_book_pages_front_id_media_id_fk";

  ALTER TABLE "products_page_book_pages" DROP CONSTRAINT "products_page_book_pages_back_id_media_id_fk";

  ALTER TABLE "_products_v_version_page_book_pages" DROP CONSTRAINT "_products_v_version_page_book_pages_front_id_media_id_fk";

  ALTER TABLE "_products_v_version_page_book_pages" DROP CONSTRAINT "_products_v_version_page_book_pages_back_id_media_id_fk";


  DROP INDEX "products_page_book_pages_front_idx";
  DROP INDEX "products_page_book_pages_back_idx";
  DROP INDEX "_products_v_version_page_book_pages_front_idx";
  DROP INDEX "_products_v_version_page_book_pages_back_idx";
  ALTER TABLE "admins" ALTER COLUMN "role" SET DEFAULT 'viewer';
  ALTER TABLE "products_page_book_pages" ADD COLUMN "image_id" uuid;
  ALTER TABLE "products" ADD COLUMN "page_book_inside_source" "enum_products_page_book_inside_source" DEFAULT 'images';
  ALTER TABLE "products" ADD COLUMN "page_book_draft_style_paper" varchar DEFAULT '#f8f4ea';
  ALTER TABLE "products" ADD COLUMN "page_book_draft_style_ink" varchar DEFAULT '#1d1d1b';
  ALTER TABLE "products" ADD COLUMN "page_book_draft_style_type_size" numeric DEFAULT 36;
  ALTER TABLE "products" ADD COLUMN "page_book_draft_style_leading" numeric DEFAULT 1.5;
  ALTER TABLE "products" ADD COLUMN "page_book_draft_style_margin" numeric DEFAULT 150;
  ALTER TABLE "_products_v_version_page_book_pages" ADD COLUMN "image_id" uuid;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_inside_source" "enum__products_v_version_page_book_inside_source" DEFAULT 'images';
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_draft_style_paper" varchar DEFAULT '#f8f4ea';
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_draft_style_ink" varchar DEFAULT '#1d1d1b';
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_draft_style_type_size" numeric DEFAULT 36;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_draft_style_leading" numeric DEFAULT 1.5;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_book_draft_style_margin" numeric DEFAULT 150;
  ALTER TABLE "orders" ADD COLUMN "payment_mode" "enum_orders_payment_mode";
  ALTER TABLE "orders" ADD COLUMN "payment_channel" varchar;
  ALTER TABLE "orders" ADD COLUMN "payment_method" "enum_orders_payment_method";
  ALTER TABLE "orders" ADD COLUMN "transfer_reference" varchar;
  ALTER TABLE "orders" ADD COLUMN "transfer_deadline" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "transfer_bank_name" varchar;
  ALTER TABLE "orders" ADD COLUMN "transfer_holder" varchar;
  ALTER TABLE "orders" ADD COLUMN "transfer_account_number" varchar;
  ALTER TABLE "orders" ADD COLUMN "transfer_confirmed_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "transfer_confirmed_by" varchar;
  ALTER TABLE "transactions" ADD COLUMN "portone_payment_mode" "enum_transactions_portone_payment_mode";
  ALTER TABLE "transactions" ADD COLUMN "checkout_method" "enum_transactions_checkout_method";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "events_id" uuid;
  ALTER TABLE "business_info" ADD COLUMN "hosting_provider" varchar;
  ALTER TABLE "site_editorial" ADD COLUMN "featured_event_id" uuid;
  ALTER TABLE "events_details_venues" ADD CONSTRAINT "events_details_venues_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_details_venues_locales" ADD CONSTRAINT "events_details_venues_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_details_venues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_details_schedule" ADD CONSTRAINT "events_details_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_details_schedule_locales" ADD CONSTRAINT "events_details_schedule_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_details_schedule"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_ticket_event_id_commerce_events_id_fk" FOREIGN KEY ("ticket_event_id") REFERENCES "public"."commerce_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_details_venues" ADD CONSTRAINT "_events_v_version_details_venues_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_details_venues_locales" ADD CONSTRAINT "_events_v_version_details_venues_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v_version_details_venues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_details_schedule" ADD CONSTRAINT "_events_v_version_details_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_details_schedule_locales" ADD CONSTRAINT "_events_v_version_details_schedule_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v_version_details_schedule"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_parent_id_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_ticket_event_id_commerce_events_id_fk" FOREIGN KEY ("version_ticket_event_id") REFERENCES "public"."commerce_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_inclusions" ADD CONSTRAINT "products_page_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_page_book_draft_pages" ADD CONSTRAINT "products_page_book_draft_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_inclusions" ADD CONSTRAINT "_products_v_version_page_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_book_draft_pages" ADD CONSTRAINT "_products_v_version_page_book_draft_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_details_venues_order_idx" ON "events_details_venues" USING btree ("_order");
  CREATE INDEX "events_details_venues_parent_id_idx" ON "events_details_venues" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_details_venues_locales_locale_parent_id_unique" ON "events_details_venues_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_details_venues_locales_parent_id_idx" ON "events_details_venues_locales" USING btree ("_parent_id");
  CREATE INDEX "events_details_schedule_order_idx" ON "events_details_schedule" USING btree ("_order");
  CREATE INDEX "events_details_schedule_parent_id_idx" ON "events_details_schedule" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_details_schedule_locales_locale_parent_id_unique" ON "events_details_schedule_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_details_schedule_locales_parent_id_idx" ON "events_details_schedule_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE UNIQUE INDEX "events_ticket_event_idx" ON "events" USING btree ("ticket_event_id");
  CREATE INDEX "events_hero_image_idx" ON "events" USING btree ("hero_image_id");
  CREATE INDEX "events_details_details_starts_at_idx" ON "events" USING btree ("details_starts_at");
  CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX "events__status_idx" ON "events" USING btree ("_status");
  CREATE UNIQUE INDEX "events_locales_locale_parent_id_unique" ON "events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_locales_parent_id_idx" ON "events_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_version_details_venues_order_idx" ON "_events_v_version_details_venues" USING btree ("_order");
  CREATE INDEX "_events_v_version_details_venues_parent_id_idx" ON "_events_v_version_details_venues" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_events_v_version_details_venues_locales_locale_parent_id_un" ON "_events_v_version_details_venues_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_version_details_venues_locales_parent_id_idx" ON "_events_v_version_details_venues_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_version_details_schedule_order_idx" ON "_events_v_version_details_schedule" USING btree ("_order");
  CREATE INDEX "_events_v_version_details_schedule_parent_id_idx" ON "_events_v_version_details_schedule" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_events_v_version_details_schedule_locales_locale_parent_id_" ON "_events_v_version_details_schedule_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_version_details_schedule_locales_parent_id_idx" ON "_events_v_version_details_schedule_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_parent_idx" ON "_events_v" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v" USING btree ("version_slug");
  CREATE INDEX "_events_v_version_version_ticket_event_idx" ON "_events_v" USING btree ("version_ticket_event_id");
  CREATE INDEX "_events_v_version_version_hero_image_idx" ON "_events_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_events_v_version_details_version_details_starts_at_idx" ON "_events_v" USING btree ("version_details_starts_at");
  CREATE INDEX "_events_v_version_version_updated_at_idx" ON "_events_v" USING btree ("version_updated_at");
  CREATE INDEX "_events_v_version_version_created_at_idx" ON "_events_v" USING btree ("version_created_at");
  CREATE INDEX "_events_v_version_version__status_idx" ON "_events_v" USING btree ("version__status");
  CREATE INDEX "_events_v_created_at_idx" ON "_events_v" USING btree ("created_at");
  CREATE INDEX "_events_v_updated_at_idx" ON "_events_v" USING btree ("updated_at");
  CREATE INDEX "_events_v_snapshot_idx" ON "_events_v" USING btree ("snapshot");
  CREATE INDEX "_events_v_published_locale_idx" ON "_events_v" USING btree ("published_locale");
  CREATE INDEX "_events_v_latest_idx" ON "_events_v" USING btree ("latest");
  CREATE INDEX "_events_v_autosave_idx" ON "_events_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_events_v_locales_locale_parent_id_unique" ON "_events_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_locales_parent_id_idx" ON "_events_v_locales" USING btree ("_parent_id");
  CREATE INDEX "products_page_inclusions_order_idx" ON "products_page_inclusions" USING btree ("_order");
  CREATE INDEX "products_page_inclusions_parent_id_idx" ON "products_page_inclusions" USING btree ("_parent_id");
  CREATE INDEX "products_page_book_draft_pages_order_idx" ON "products_page_book_draft_pages" USING btree ("_order");
  CREATE INDEX "products_page_book_draft_pages_parent_id_idx" ON "products_page_book_draft_pages" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_page_inclusions_order_idx" ON "_products_v_version_page_inclusions" USING btree ("_order");
  CREATE INDEX "_products_v_version_page_inclusions_parent_id_idx" ON "_products_v_version_page_inclusions" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_page_book_draft_pages_order_idx" ON "_products_v_version_page_book_draft_pages" USING btree ("_order");
  CREATE INDEX "_products_v_version_page_book_draft_pages_parent_id_idx" ON "_products_v_version_page_book_draft_pages" USING btree ("_parent_id");
  ALTER TABLE "products_page_book_pages" ADD CONSTRAINT "products_page_book_pages_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v_version_page_book_pages" ADD CONSTRAINT "_products_v_version_page_book_pages_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_editorial" ADD CONSTRAINT "site_editorial_featured_event_id_events_id_fk" FOREIGN KEY ("featured_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "products_page_book_pages_image_idx" ON "products_page_book_pages" USING btree ("image_id");
  CREATE INDEX "_products_v_version_page_book_pages_image_idx" ON "_products_v_version_page_book_pages" USING btree ("image_id");
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE UNIQUE INDEX "orders_transfer_reference_idx" ON "orders" USING btree ("transfer_reference");
  CREATE INDEX "orders_transfer_deadline_idx" ON "orders" USING btree ("transfer_deadline");
  CREATE INDEX "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");
  CREATE INDEX "site_editorial_featured_event_idx" ON "site_editorial" USING btree ("featured_event_id");
  ALTER TABLE "products_page_book_pages" DROP COLUMN "front_id";
  ALTER TABLE "products_page_book_pages" DROP COLUMN "back_id";
  ALTER TABLE "_products_v_version_page_book_pages" DROP COLUMN "front_id";
  ALTER TABLE "_products_v_version_page_book_pages" DROP COLUMN "back_id";`)
}

export async function down(_: MigrateDownArgs): Promise<void> {
  throw new Error("Tonight fields is forward-only; restore the pre-migration database for rollback.");
}
