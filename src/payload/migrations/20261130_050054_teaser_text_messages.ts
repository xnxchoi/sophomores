import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page_texts" RENAME TO "home_page_text_messages";
  ALTER TABLE "home_page_texts_locales" RENAME TO "home_page_text_messages_locales";
  ALTER TABLE "_home_page_v_version_texts" RENAME TO "_home_page_v_version_text_messages";
  ALTER TABLE "_home_page_v_version_texts_locales" RENAME TO "_home_page_v_version_text_messages_locales";
  ALTER TABLE "home_page_text_messages" DROP CONSTRAINT "home_page_texts_parent_id_fk";
  
  ALTER TABLE "home_page_text_messages_locales" DROP CONSTRAINT "home_page_texts_locales_parent_id_fk";
  
  ALTER TABLE "_home_page_v_version_text_messages" DROP CONSTRAINT "_home_page_v_version_texts_parent_id_fk";
  
  ALTER TABLE "_home_page_v_version_text_messages_locales" DROP CONSTRAINT "_home_page_v_version_texts_locales_parent_id_fk";
  
  DROP INDEX "home_page_texts_order_idx";
  DROP INDEX "home_page_texts_parent_id_idx";
  DROP INDEX "home_page_texts_locales_locale_parent_id_unique";
  DROP INDEX "home_page_texts_locales_parent_id_idx";
  DROP INDEX "_home_page_v_version_texts_order_idx";
  DROP INDEX "_home_page_v_version_texts_parent_id_idx";
  DROP INDEX "_home_page_v_version_texts_locales_locale_parent_id_unique";
  DROP INDEX "_home_page_v_version_texts_locales_parent_id_idx";
  ALTER TABLE "home_page_text_messages" ADD CONSTRAINT "home_page_text_messages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_text_messages_locales" ADD CONSTRAINT "home_page_text_messages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page_text_messages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_text_messages" ADD CONSTRAINT "_home_page_v_version_text_messages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_text_messages_locales" ADD CONSTRAINT "_home_page_v_version_text_messages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v_version_text_messages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_page_text_messages_order_idx" ON "home_page_text_messages" USING btree ("_order");
  CREATE INDEX "home_page_text_messages_parent_id_idx" ON "home_page_text_messages" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_page_text_messages_locales_locale_parent_id_unique" ON "home_page_text_messages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_page_text_messages_locales_parent_id_idx" ON "home_page_text_messages_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_page_v_version_text_messages_order_idx" ON "_home_page_v_version_text_messages" USING btree ("_order");
  CREATE INDEX "_home_page_v_version_text_messages_parent_id_idx" ON "_home_page_v_version_text_messages" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_home_page_v_version_text_messages_locales_locale_parent_id_" ON "_home_page_v_version_text_messages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_page_v_version_text_messages_locales_parent_id_idx" ON "_home_page_v_version_text_messages_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page_text_messages" RENAME TO "home_page_texts";
  ALTER TABLE "home_page_text_messages_locales" RENAME TO "home_page_texts_locales";
  ALTER TABLE "_home_page_v_version_text_messages" RENAME TO "_home_page_v_version_texts";
  ALTER TABLE "_home_page_v_version_text_messages_locales" RENAME TO "_home_page_v_version_texts_locales";
  ALTER TABLE "home_page_texts" DROP CONSTRAINT "home_page_text_messages_parent_id_fk";
  
  ALTER TABLE "home_page_texts_locales" DROP CONSTRAINT "home_page_text_messages_locales_parent_id_fk";
  
  ALTER TABLE "_home_page_v_version_texts" DROP CONSTRAINT "_home_page_v_version_text_messages_parent_id_fk";
  
  ALTER TABLE "_home_page_v_version_texts_locales" DROP CONSTRAINT "_home_page_v_version_text_messages_locales_parent_id_fk";
  
  DROP INDEX "home_page_text_messages_order_idx";
  DROP INDEX "home_page_text_messages_parent_id_idx";
  DROP INDEX "home_page_text_messages_locales_locale_parent_id_unique";
  DROP INDEX "home_page_text_messages_locales_parent_id_idx";
  DROP INDEX "_home_page_v_version_text_messages_order_idx";
  DROP INDEX "_home_page_v_version_text_messages_parent_id_idx";
  DROP INDEX "_home_page_v_version_text_messages_locales_locale_parent_id_";
  DROP INDEX "_home_page_v_version_text_messages_locales_parent_id_idx";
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
