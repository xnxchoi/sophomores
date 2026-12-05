import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "enum_commerce_order_requests_kind" AS ENUM ('cancel', 'return', 'exchange');
    CREATE TYPE "enum_commerce_order_requests_state" AS ENUM ('requested', 'approved', 'declined', 'completed');
    CREATE TYPE "enum_commerce_order_requests_reason" AS ENUM ('changed-mind', 'damaged', 'wrong-item', 'late', 'other');
    CREATE TABLE "commerce_order_requests" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE restrict,
      "replay_key" varchar NOT NULL,
      "kind" "enum_commerce_order_requests_kind" NOT NULL,
      "state" "enum_commerce_order_requests_state" NOT NULL,
      "reason" "enum_commerce_order_requests_reason" NOT NULL,
      "note" varchar,
      "decision_reason" varchar,
      "progress" jsonb,
      "decided_at" timestamp(3) with time zone,
      "decided_by_id" uuid REFERENCES "admins"("id") ON DELETE set null,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX "commerce_order_requests_order_idx" ON "commerce_order_requests" ("order_id");
    CREATE INDEX "commerce_order_requests_decided_by_idx" ON "commerce_order_requests" ("decided_by_id");
    CREATE INDEX "commerce_order_requests_created_at_idx" ON "commerce_order_requests" ("created_at");
    CREATE INDEX "commerce_order_requests_updated_at_idx" ON "commerce_order_requests" ("updated_at");
    CREATE UNIQUE INDEX "commerce_order_requests_replay_key_idx" ON "commerce_order_requests" ("replay_key");
    CREATE UNIQUE INDEX "commerce_order_requests_open_idx" ON "commerce_order_requests" ("order_id")
      WHERE "state" IN ('requested', 'approved');
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    LOCK TABLE "commerce_order_requests" IN ACCESS EXCLUSIVE MODE;
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM "commerce_order_requests") THEN
        RAISE EXCEPTION 'Order requests exist; refusing to discard decision history';
      END IF;
    END $$;
    DROP TABLE "commerce_order_requests";
    DROP TYPE "enum_commerce_order_requests_reason";
    DROP TYPE "enum_commerce_order_requests_state";
    DROP TYPE "enum_commerce_order_requests_kind";
  `);
}
