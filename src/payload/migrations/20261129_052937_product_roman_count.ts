import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Roman-numbered front-matter pages per product (product page details), read by the shop's folios. Only these two
// columns: the generator's commerce_key_grant_intents foreign-key rename is pre-existing name-truncation drift, not this change.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "products" ADD COLUMN "page_details_roman_count" numeric;
  ALTER TABLE "_products_v" ADD COLUMN "version_page_details_roman_count" numeric;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "products" DROP COLUMN "page_details_roman_count";
  ALTER TABLE "_products_v" DROP COLUMN "version_page_details_roman_count";`)
}
