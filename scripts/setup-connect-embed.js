/**
 * Generate Connect API key for Hiloo tenant and print setup instructions.
 * Usage: node scripts/setup-connect-embed.js
 */
require('dotenv').config({ path: '.env.local' })
require('../lib/mongo-dns')
const { nanoid } = require('nanoid')
const mongoose = require('mongoose')

const MONGODB_URI = process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI

async function main() {
  await mongoose.connect(MONGODB_URI)
  const tenants = mongoose.connection.collection('tenants')
  const tenant = await tenants.findOne({ slug: 'hiloo' })
  if (!tenant) {
    console.error('Hiloo tenant not found. Run: npm run seed')
    process.exit(1)
  }

  const key = `dial_${nanoid(32)}`
  await tenants.updateOne({ _id: tenant._id }, { $set: { connectApiKey: key } })

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001').replace(
    /\/$/,
    ''
  )

  console.log('\n=== DialAI Connect setup ===\n')
  console.log('Add to .env.local and Vercel:\n')
  console.log(`DIALAI_CONNECT_API_KEY=${key}`)
  console.log(`DIALAI_EMBED_ENABLED=true`)
  console.log(`ALLOWED_CONNECT_ORIGINS=https://your-website.com,http://localhost:5500\n`)
  console.log('--- iframe (no API key on your site) ---\n')
  console.log(
    `<iframe src="${appUrl}/embed/connect" width="400" height="420" style="border:0;border-radius:12px" title="Connect"></iframe>\n`
  )
  console.log('--- JavaScript embed ---\n')
  console.log(`<script src="${appUrl}/embed/connect.js"`)
  console.log(`  data-api-url="${appUrl}"`)
  console.log(`  data-api-key="${key}"`)
  console.log(`  data-tenant="hiloo"></script>\n`)

  await mongoose.disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
