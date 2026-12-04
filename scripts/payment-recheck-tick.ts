import type { SanitizedConfig } from 'payload'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { loadTossConfig } from '../src/lib/commerce/toss/config'
import { canSettleTestCard } from '../src/lib/commerce/payments/native-live'
import { closeReconciliationPool } from '../src/lib/commerce/payments/ledger-transaction'
import { runPaymentRecheck } from '../src/lib/commerce/payments/recheck'

const lock = 'sphmrs:payment-recheck:v1'

async function tick() {
  const channel = loadTossConfig()
  if (!channel || (channel.mode === 'test' && !canSettleTestCard(channel))) return { outcome: 'off' }
  if (process.env.PAYLOAD_DROP_DATABASE || process.env.PAYLOAD_MIGRATING) throw new Error('Unexpected database mode')
  const [{ default: canonical }, { getPayload }] = await Promise.all([import('../src/payload.config'), import('payload')])
  const config = await canonical
  const payload = await getPayload({ config: {
    ...config, typescript: { ...config.typescript, autoGenerate: false },
    admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } },
    logger: { options: { level: 'silent' } } as SanitizedConfig['logger'],
  }, disableOnInit: true })
  try {
    const db = payload.db as unknown as PostgresAdapter
    if (db.name !== 'postgres' || !db.pool) throw new Error('Unexpected database adapter')
    const client = await db.pool.connect()
    try {
      const { rows } = await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS ok', [lock])
      if (rows[0]?.ok !== true) return { outcome: 'busy' }
      return await runPaymentRecheck(payload, channel)
    } finally {
      // Destroy the session instead of returning a session-level lock to the pool.
      client.release(true)
    }
  } finally {
    try { await closeReconciliationPool(payload) } finally { await payload.destroy() }
  }
}

tick().then(result => { console.log(JSON.stringify(result)); if ('errors' in result && result.errors) process.exitCode = 1 },
  () => { console.error(JSON.stringify({ outcome: 'failure', reason: 'payment-recheck-unavailable' })); process.exitCode = 1 })
