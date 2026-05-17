// src/lib/db.ts
// In-memory mock database for local dev (no Postgres needed)
// Replace with real Prisma in production

import { nanoid } from 'nanoid'

type AnyRecord = Record<string, unknown>

function createStore<T extends AnyRecord>() {
  const store: T[] = []
  return {
    findMany: (where?: Partial<T>) => {
      if (!where) return [...store]
      return store.filter(r => Object.entries(where).every(([k, v]) => r[k] === v))
    },
    findFirst: (where: Partial<T>) =>
      store.find(r => Object.entries(where).every(([k, v]) => r[k] === v)) || null,
    findUnique: (where: Partial<T>) =>
      store.find(r => Object.entries(where).every(([k, v]) => r[k] === v)) || null,
    create: (data: Omit<T, 'id' | 'createdAt'> & { id?: string }) => {
      const record = { id: nanoid(), createdAt: new Date().toISOString(), ...data } as unknown as T
      store.push(record)
      return record
    },
    update: (where: Partial<T>, data: Partial<T>) => {
      const idx = store.findIndex(r => Object.entries(where).every(([k, v]) => r[k] === v))
      if (idx === -1) return null
      store[idx] = { ...store[idx], ...data, updatedAt: new Date().toISOString() }
      return store[idx]
    },
    updateMany: (where: Partial<T>, data: Partial<T>) => {
      let count = 0
      store.forEach((r, i) => {
        if (Object.entries(where).every(([k, v]) => r[k] === v)) {
          store[i] = { ...r, ...data }
          count++
        }
      })
      return { count }
    },
    delete: (where: Partial<T>) => {
      const idx = store.findIndex(r => Object.entries(where).every(([k, v]) => r[k] === v))
      if (idx === -1) return null
      return store.splice(idx, 1)[0]
    },
    count: (where?: Partial<T>) => {
      if (!where) return store.length
      return store.filter(r => Object.entries(where).every(([k, v]) => r[k] === v)).length
    },
  }
}

// ── Stores ─────────────────────────────────────────────────────
const tenants  = createStore<AnyRecord>()
const users    = createStore<AnyRecord>()
const calls    = createStore<AnyRecord>()
const contacts = createStore<AnyRecord>()
const campaigns = createStore<AnyRecord>()
const apiKeys  = createStore<AnyRecord>()

// Seed demo tenant on first load
const DEMO_TENANT_ID = 'demo-tenant-001'
tenants.create({
  id: DEMO_TENANT_ID,
  name: 'Hiloo Website',
  slug: 'hiloo',
  plan: 'PRO',
  status: 'ACTIVE',
  twilioPhone: '+6563001234',
  systemPrompt: 'You are a helpful customer service AI for Hiloo. Be concise and friendly.',
  minutesUsed: 320,
  minutesLimit: 5000,
})
users.create({
  id: 'demo-user-001',
  name: 'Praveen',
  email: 'praveen@hiloo.com',
  password: '$2a$12$demo',
  role: 'OWNER',
  tenantId: DEMO_TENANT_ID,
})

// Seed demo calls
;['COMPLETED','IN_PROGRESS','NO_ANSWER','COMPLETED','FAILED'].forEach((status, i) => {
  calls.create({
    callSid: `CA00${i+1}`,
    direction: 'OUTBOUND',
    status,
    fromNumber: '+6563001234',
    toNumber: `+6591234${String(i).padStart(3,'0')}`,
    duration: status === 'COMPLETED' ? 120 + i * 40 : undefined,
    tenantId: DEMO_TENANT_ID,
    summary: status === 'COMPLETED' ? 'Customer query resolved by AI.' : undefined,
    startedAt: new Date(Date.now() - (i+1) * 300000).toISOString(),
    endedAt: status === 'COMPLETED' ? new Date(Date.now() - (i+1) * 200000).toISOString() : undefined,
  })
})

// ── Public db object (Prisma-like API) ─────────────────────────
export const db = {
  tenant: tenants,
  user: users,
  call: calls,
  contact: contacts,
  campaign: campaigns,
  apiKey: apiKeys,

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  $transaction: async (fn: (tx: any) => Promise<unknown>) => fn(db),
}

export { DEMO_TENANT_ID }
