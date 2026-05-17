// Sync TWILIO_* from .env.local → Hiloo tenant in MongoDB
require('../lib/mongo-dns')
require('dotenv').config({ path: '.env.local' })
const mongoose = require('mongoose')

const sid = process.env.TWILIO_ACCOUNT_SID
const token = process.env.TWILIO_AUTH_TOKEN
const phone = process.env.TWILIO_PHONE_NUMBER

if (!sid || !token || !phone) {
  console.error('❌ Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER in .env.local')
  process.exit(1)
}

const TenantSchema = new mongoose.Schema({
  name: String,
  slug: String,
  twilioSid: String,
  twilioToken: String,
  twilioPhone: String,
})
const Tenant = mongoose.models.Tenant || mongoose.model('Tenant', TenantSchema)

async function main() {
  const uri = process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI
  await mongoose.connect(uri, { dbName: 'ai-dialing' })
  const tenant = await Tenant.findOneAndUpdate(
    { slug: 'hiloo' },
    { twilioSid: sid, twilioToken: token, twilioPhone: phone },
    { new: true }
  )
  if (!tenant) {
    console.error('❌ Hiloo tenant not found. Run: npm run seed')
    process.exit(1)
  }
  console.log('✅ Twilio credentials saved to Hiloo tenant')
  console.log('   Phone:', tenant.twilioPhone)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
