import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "interface_copy" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"en" varchar,
  	"ko" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "interface_copy_id" uuid;
  CREATE UNIQUE INDEX "interface_copy_key_idx" ON "interface_copy" USING btree ("key");
  CREATE INDEX "interface_copy_updated_at_idx" ON "interface_copy" USING btree ("updated_at");
  CREATE INDEX "interface_copy_created_at_idx" ON "interface_copy" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_interface_copy_fk" FOREIGN KEY ("interface_copy_id") REFERENCES "public"."interface_copy"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_interface_copy_id_idx" ON "payload_locked_documents_rels" USING btree ("interface_copy_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "interface_copy" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "interface_copy" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_interface_copy_fk";
  
  DROP INDEX "payload_locked_documents_rels_interface_copy_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "interface_copy_id";`)
}
