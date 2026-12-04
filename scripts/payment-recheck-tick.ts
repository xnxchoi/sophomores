import { writeSync } from 'node:fs'
import type { SanitizedConfig } from 'payload'
import type { PostgresAdapter } from '@payloadcms/db-postgres'

const lock = 'sphmrs:payment-recheck:v1'

async function tick() {
  const { loadTossConfig } = await import('../src/lib/commerce/toss/config')
  const channel = loadTossConfig()
  const { canSettleTestCard } = await import('../src/lib/commerce/payments/native-live')
  if (!channel || (channel.mode === 'test' && !canSettleTestCard(channel))) return { outcome: 'off' }
  const { adapterConfig } = await import('../src/lib/commerce/payments/adapter')
  adapterConfig({}) // Same runtime authority as normal Toss entrypoints, before opening the database.
  if (process.env.PAYLOAD_DROP_DATABASE || process.env.PAYLOAD_MIGRATING) throw new Error('Unexpected database mode')
  const [{ default: canonical }, { getPayload }, { closeReconciliationPool }, { runPaymentRecheck },
    { withAwaitedCommerceAfterCommit }] = await Promise.all([
    import('../src/payload.config'), import('payload'), import('../src/lib/commerce/payments/ledger-transaction'),
    import('../src/lib/commerce/payments/recheck'), import('../src/lib/commerce/_shared/transaction'),
  ])
  const config = await canonical
  const payload = await getPayload({ config: {
    ...config, typescript: { ...config.typescript, autoGenerate: false },
    admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } },
    logger: { options: { level: 'silent' } } as SanitizedConfig['logger'],
  }, disableDBConnect: true, disableOnInit: true })
  const db = payload.db as unknown as PostgresAdapter
  let pool: PostgresAdapter['pool'] | undefined
  try {
    if (db.name !== 'postgres' || !db.connect || db.push !== false || db.prodMigrations ||
      db.readReplicaOptions?.length || Object.values(db.extensions).some(Boolean)) throw new Error('Unexpected database adapter')
    db.disableCreateDatabase = true
    // pg merges URI parameters over pool settings; apply the actual limits
    // after PG has parsed the URI and before either pool exposes a session.
    db.poolOptions = { ...db.poolOptions, max: 3, connectionTimeoutMillis: 2000, lock_timeout: 1000,
      statement_timeout: 3000, idle_in_transaction_session_timeout: 5000,
      onConnect: async client => {
        await client.query("SET lock_timeout = '1s'; SET statement_timeout = '3s'; SET idle_in_transaction_session_timeout = '5s'")
      },
    }
    pool = new db.pg.Pool(db.poolOptions)
    pool.on('error', () => { /* Never log native driver details. */ })
    db.pool = pool
    await db.connect()
    const client = await pool.connect()
    try {
      const { rows } = await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS ok', [lock])
      if (rows[0]?.ok !== true) return { outcome: 'busy' }
      return await withAwaitedCommerceAfterCommit(() => runPaymentRecheck(payload))
    } finally {
      // Destroy the session instead of returning a session-level lock to the pool.
      client.release(true)
    }
  } finally {
    try { await closeReconciliationPool(payload) }
    finally {
      try { await payload.destroy() } finally { await pool?.end() }
    }
  }
}

// This one-shot owns its connections. A rejected Promise.race would leave
// work running after unlock; terminating the process also closes those sessions.
const deadline = setTimeout(() => {
  writeSync(2, '{"outcome":"failure","reason":"payment-recheck-deadline"}\n')
  process.exit(1)
}, 30_000)
void tick().then(result => { console.log(JSON.stringify(result)); if ('errors' in result && result.errors) process.exitCode = 1 },
  () => { console.error(JSON.stringify({ outcome: 'failure', reason: 'payment-recheck-unavailable' })); process.exitCode = 1 })
  .finally(() => clearTimeout(deadline))
