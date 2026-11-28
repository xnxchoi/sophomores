import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_notices" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "href" varchar,
    "active" boolean DEFAULT true,
    "published_at" timestamp(3) with time zone NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "site_notices_locales" (
    "title" varchar NOT NULL,
    "text" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" uuid NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "site_notices_id" uuid;
  ALTER TABLE "site_notices_locales" ADD CONSTRAINT "site_notices_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_notices"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_notices_published_at_idx" ON "site_notices" USING btree ("published_at");
  CREATE INDEX "site_notices_updated_at_idx" ON "site_notices" USING btree ("updated_at");
  CREATE INDEX "site_notices_created_at_idx" ON "site_notices" USING btree ("created_at");
  CREATE UNIQUE INDEX "site_notices_locales_locale_parent_id_unique" ON "site_notices_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_notices_locales_parent_id_idx" ON "site_notices_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_notices_fk" FOREIGN KEY ("site_notices_id") REFERENCES "public"."site_notices"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_site_notices_id_idx" ON "payload_locked_documents_rels" USING btree ("site_notices_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // The locking relation first (its FK, index and column), then the locales table, then the notices it references.
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_site_notices_fk";
  DROP INDEX "payload_locked_documents_rels_site_notices_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "site_notices_id";
  DROP TABLE "site_notices_locales";
  DROP TABLE "site_notices";`)
}
