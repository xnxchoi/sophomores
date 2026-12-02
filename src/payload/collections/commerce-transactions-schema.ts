import { sql } from "@payloadcms/db-postgres";
import { check } from "@payloadcms/db-postgres/drizzle/pg-core";
import type { PostgresSchemaHook } from "@payloadcms/drizzle/postgres";

/** Payload's raw field schema cannot express a provider-dependent CHECK. */
export const commerceTransactionChecks: PostgresSchemaHook = ({ extendTable, schema }) => {
  const t = schema.tables.transactions;
  if (!t) throw new Error("Commerce transaction table is unavailable");
  extendTable({ table: t, extraConfig: () => ({
    providerData: check("transactions_provider_data_check", sql`
      CASE WHEN ${t.paymentMethod}::text = 'toss' THEN
        ${t.toss_paymentID} IS NOT NULL AND ${t.toss_prepareKey} IS NOT NULL
        AND ${t.toss_snapshot} IS NOT NULL AND ${t.toss_snapshotHash} IS NOT NULL
        AND ${t.toss_paymentMode} IS NOT NULL AND ${t.toss_clientKey} IS NOT NULL
        AND num_nonnulls(${t.portone_paymentID}, ${t.portone_prepareKey}, ${t.portone_snapshot},
          ${t.portone_snapshotHash}, ${t.portone_paymentMode}, ${t.portone_storeID}, ${t.portone_channelKey}) = 0
      ELSE
        ${t.portone_paymentID} IS NOT NULL AND ${t.portone_prepareKey} IS NOT NULL
        AND ${t.portone_snapshot} IS NOT NULL AND ${t.portone_snapshotHash} IS NOT NULL
        AND ${t.portone_storeID} IS NOT NULL AND ${t.portone_channelKey} IS NOT NULL
        AND num_nonnulls(${t.toss_paymentID}, ${t.toss_prepareKey}, ${t.toss_snapshot},
          ${t.toss_snapshotHash}, ${t.toss_paymentMode}, ${t.toss_clientKey}) = 0
      END
    `),
  }) });
  return schema;
};
