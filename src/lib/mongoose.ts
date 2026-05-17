// src/lib/mongoose.ts
import dns from 'dns'
import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI!

if (!MONGODB_URI) {
  throw new Error('Please define MONGODB_URI in .env.local')
}

function applyMongoDnsFix() {
  const servers = process.env.MONGODB_DNS_SERVERS
    ? process.env.MONGODB_DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean)
    : process.platform === 'win32'
      ? ['8.8.8.8', '1.1.1.1']
      : null
  if (servers?.length) dns.setServers(servers)
}

let resolvedUri: string | null = null

/** Resolve mongodb+srv to a standard URI so Mongoose skips broken router SRV lookups. */
async function getMongoUri(): Promise<string> {
  if (resolvedUri) return resolvedUri
  if (process.env.MONGODB_URI_DIRECT) {
    resolvedUri = process.env.MONGODB_URI_DIRECT
    return resolvedUri
  }
  if (!MONGODB_URI.startsWith('mongodb+srv://')) {
    resolvedUri = MONGODB_URI
    return resolvedUri
  }

  applyMongoDnsFix()

  const rest = MONGODB_URI.slice('mongodb+srv://'.length)
  const atIdx = rest.indexOf('@')
  const creds = atIdx >= 0 ? `${rest.slice(0, atIdx + 1)}` : ''
  const afterAt = atIdx >= 0 ? rest.slice(atIdx + 1) : rest
  const slashIdx = afterAt.indexOf('/')
  const clusterHost = slashIdx >= 0 ? afterAt.slice(0, slashIdx) : afterAt.split('?')[0]
  const pathAndQuery = slashIdx >= 0 ? afterAt.slice(slashIdx) : ''

  let hosts = ''
  let txtParams = 'authSource=admin&ssl=true'

  try {
    const srvRecords = await dns.promises.resolveSrv(`_mongodb._tcp.${clusterHost}`)
    hosts = srvRecords.map((r) => `${r.name.replace(/\.$/, '')}:${r.port}`).join(',')
    try {
      const txtRecords = await dns.promises.resolveTxt(clusterHost)
      const txt = txtRecords.map((part) => part.join('')).join('&')
      if (txt) txtParams = txt.includes('ssl=') ? txt : `${txt}&ssl=true`
    } catch { /* use defaults */ }
  } catch {
    // Next.js/webpack on Windows: bundled dns may fail SRV; use direct URI env or Atlas host list.
    if (process.env.MONGODB_URI_DIRECT) {
      resolvedUri = process.env.MONGODB_URI_DIRECT
      return resolvedUri
    }
    throw new Error(
      'MongoDB SRV DNS lookup failed. Set MONGODB_URI_DIRECT in .env.local (standard mongodb:// URI from Atlas Connect).'
    )
  }

  const qIdx = pathAndQuery.indexOf('?')
  const path = qIdx >= 0 ? pathAndQuery.slice(0, qIdx) : pathAndQuery
  const uriQuery = qIdx >= 0 ? pathAndQuery.slice(qIdx + 1) : ''
  const query = [txtParams, uriQuery, 'ssl=true'].filter(Boolean).join('&')

  resolvedUri = `mongodb://${creds}${hosts}${path || '/'}?${query}`
  return resolvedUri
}

const globalWithMongoose = globalThis as typeof globalThis & {
  mongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
}

let cached = globalWithMongoose.mongoose

if (!cached) {
  cached = globalWithMongoose.mongoose = { conn: null, promise: null }
}

export async function connectDB() {
  if (cached!.conn) return cached!.conn

  if (!cached!.promise) {
    cached!.promise = (async () => {
      const uri = await getMongoUri()
      return mongoose.connect(uri, {
        bufferCommands: false,
        dbName: 'ai-dialing',
      })
    })()
  }

  try {
    cached!.conn = await cached!.promise
    console.log('✅ MongoDB connected')
    return cached!.conn
  } catch (err) {
    cached!.promise = null
    cached!.conn = null
    resolvedUri = null
    throw err
  }
}
