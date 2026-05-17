// scripts/seed.js
// Run: node scripts/seed.js
require('../lib/mongo-dns')
require('dotenv').config({ path: '.env.local' })
const mongoose = require('mongoose')

const MONGODB_URI = process.env.MONGODB_URI
if (!MONGODB_URI) { console.error('❌ MONGODB_URI not set in .env.local'); process.exit(1) }

// ── Inline schemas (avoid TS compilation) ──────────────────────
const TenantSchema = new mongoose.Schema({
  name: String, slug: { type: String, unique: true },
  plan: { type: String, default: 'PRO' },
  status: { type: String, default: 'ACTIVE' },
  twilioPhone: String, openaiKey: String, systemPrompt: String,
  minutesUsed: { type: Number, default: 0 },
  minutesLimit: { type: Number, default: 5000 },
}, { timestamps: true })

const UserSchema = new mongoose.Schema({
  name: String, email: String, password: String,
  role: { type: String, default: 'OWNER' },
  tenantId: mongoose.Schema.Types.ObjectId,
}, { timestamps: true })

const CallSchema = new mongoose.Schema({
  callSid: String, direction: String, status: String,
  fromNumber: String, toNumber: String, contactName: String,
  duration: Number, transcript: String, summary: String,
  tenantId: mongoose.Schema.Types.ObjectId,
  startedAt: Date, endedAt: Date,
}, { timestamps: true })

const ContactSchema = new mongoose.Schema({
  name: String, phone: String, email: String,
  company: String, tags: [String], notes: String,
  tenantId: mongoose.Schema.Types.ObjectId,
}, { timestamps: true })

const CampaignSchema = new mongoose.Schema({
  name: String, description: String,
  status: { type: String, default: 'DRAFT' },
  tenantId: mongoose.Schema.Types.ObjectId,
  contactIds: [mongoose.Schema.Types.ObjectId],
}, { timestamps: true })

const Tenant   = mongoose.models.Tenant   || mongoose.model('Tenant',   TenantSchema)
const User     = mongoose.models.User     || mongoose.model('User',     UserSchema)
const Call     = mongoose.models.Call     || mongoose.model('Call',     CallSchema)
const Contact  = mongoose.models.Contact  || mongoose.model('Contact',  ContactSchema)
const Campaign = mongoose.models.Campaign || mongoose.model('Campaign', CampaignSchema)

async function seed() {
  await mongoose.connect(MONGODB_URI, { dbName: 'ai-dialing' })
  console.log('✅ Connected to MongoDB')

  // Clear existing
  await Promise.all([
    Tenant.deleteMany({}), User.deleteMany({}),
    Call.deleteMany({}), Contact.deleteMany({}), Campaign.deleteMany({})
  ])
  console.log('🗑️  Cleared existing data')

  // ── Tenant 1: Hiloo ──────────────────────────────────────────
  const hiloo = await Tenant.create({
    name: 'Hiloo Website',
    slug: 'hiloo',
    plan: 'PRO',
    status: 'ACTIVE',
    twilioPhone: '+6563001234',
    openaiKey: process.env.OPENAI_API_KEY,
    systemPrompt: `You are a professional customer service AI for Hiloo, a modern e-commerce platform.
Be friendly, concise (1-2 sentences max), and helpful.
Handle: orders, refunds, account issues, product queries.
If you cannot resolve the issue, say: "Let me connect you to a human agent."`,
    minutesUsed: 320,
    minutesLimit: 5000,
  })

  await User.create({
    name: 'Praveen',
    email: 'praveen@hiloo.com',
    password: '$2a$12$placeholder_hash',
    role: 'OWNER',
    tenantId: hiloo._id,
  })

  // ── Tenant 2: Acme Corp ───────────────────────────────────────
  const acme = await Tenant.create({
    name: 'Acme Corp',
    slug: 'acme',
    plan: 'STARTER',
    status: 'TRIAL',
    twilioPhone: '+6563009999',
    systemPrompt: 'You are a customer service AI for Acme Corp. Be professional and helpful.',
    minutesUsed: 45,
    minutesLimit: 1000,
  })

  await User.create({
    name: 'John Smith',
    email: 'john@acme.com',
    password: '$2a$12$placeholder_hash',
    role: 'OWNER',
    tenantId: acme._id,
  })

  console.log('🏢 Created 2 tenants: Hiloo, Acme Corp')

  // ── Contacts for Hiloo ────────────────────────────────────────
  const contactData = [
    { name: 'Ravi Kumar',    phone: '+6591234501', email: 'ravi@email.com',   company: 'TechCo',    tags: ['vip'] },
    { name: 'Priya Sharma',  phone: '+6591234502', email: 'priya@email.com',  company: 'DesignLab', tags: ['new'] },
    { name: 'Mohammed Ali',  phone: '+6591234503', email: 'mali@email.com',   company: 'Retail Inc', tags: [] },
    { name: 'Sarah Lim',     phone: '+6591234504', email: 'sarah@email.com',  company: 'Finance Co', tags: ['vip', 'renewal'] },
    { name: 'David Tan',     phone: '+6591234505', email: 'david@email.com',  company: 'StartupXYZ', tags: ['trial'] },
    { name: 'Anita Nair',    phone: '+6591234506', email: 'anita@email.com',  company: 'MediaHouse', tags: [] },
    { name: 'James Wong',    phone: '+6591234507', email: 'james@email.com',  company: 'LogiCo',    tags: ['renewal'] },
    { name: 'Fatima Hassan', phone: '+6591234508', email: 'fati@email.com',   company: 'HealthCare', tags: ['vip'] },
  ]

  const contacts = await Contact.insertMany(
    contactData.map(c => ({ ...c, tenantId: hiloo._id }))
  )
  console.log(`👥 Created ${contacts.length} contacts`)

  // ── Calls for Hiloo ───────────────────────────────────────────
  const callStatuses = ['COMPLETED','COMPLETED','COMPLETED','NO_ANSWER','COMPLETED','FAILED','IN_PROGRESS','COMPLETED']
  const callSummaries = [
    'Customer asked about order #4521. Confirmed delivery for tomorrow.',
    'Refund request processed for order #3812. ₹450 will be credited in 3-5 days.',
    'Customer updated shipping address successfully.',
    null,
    'Product availability query resolved. Item back in stock next week.',
    null,
    null,
    'Account password reset completed. Customer satisfied.',
  ]
  const transcripts = [
    'AI: Hello! I\'m calling from Hiloo support. How can I help?\nCustomer: Yes, I wanted to check my order status.\nAI: I can see your order #4521 is out for delivery and will arrive tomorrow.',
    'AI: Hi, this is Hiloo AI support. How can I assist you today?\nCustomer: I want to return my purchase.\nAI: I understand. I\'ve initiated a refund for order #3812. You\'ll receive ₹450 within 3-5 business days.',
    null, null,
    'AI: Good day! How may I help you?\nCustomer: Is the blue hoodie back in stock?\nAI: That item will be restocked next week. Would you like me to set up a notification?',
    null, null,
    'AI: Hello! Hiloo support here.\nCustomer: I forgot my password.\nAI: No problem. I\'ve sent a password reset link to your registered email. Is there anything else?',
  ]

  const now = Date.now()
  await Call.insertMany(
    callStatuses.map((status, i) => ({
      callSid: `CA${String(i+1).padStart(32, '0')}`,
      direction: 'OUTBOUND',
      status,
      fromNumber: '+6563001234',
      toNumber: contacts[i].phone,
      contactName: contacts[i].name,
      duration: status === 'COMPLETED' ? 90 + i * 30 : status === 'IN_PROGRESS' ? undefined : 0,
      transcript: transcripts[i],
      summary: callSummaries[i],
      tenantId: hiloo._id,
      contactId: contacts[i]._id,
      startedAt: new Date(now - (i + 1) * 600000),
      endedAt: status === 'COMPLETED' ? new Date(now - (i + 1) * 600000 + (90 + i * 30) * 1000) : undefined,
    }))
  )
  console.log(`📞 Created ${callStatuses.length} calls`)

  // ── Campaigns for Hiloo ───────────────────────────────────────
  await Campaign.insertMany([
    {
      name: 'Q2 Re-engagement',
      description: 'Follow up with customers who haven\'t ordered in 30 days',
      status: 'RUNNING',
      tenantId: hiloo._id,
      contactIds: contacts.slice(0, 5).map(c => c._id),
    },
    {
      name: 'New Product Launch',
      description: 'Inform VIP customers about summer collection',
      status: 'SCHEDULED',
      scheduledAt: new Date(Date.now() + 86400000 * 3),
      tenantId: hiloo._id,
      contactIds: contacts.filter((_, i) => [0, 3, 7].includes(i)).map(c => c._id),
    },
    {
      name: 'Feedback Survey',
      description: 'Post-purchase satisfaction survey calls',
      status: 'DRAFT',
      tenantId: hiloo._id,
      contactIds: [],
    },
  ])
  console.log('📣 Created 3 campaigns')

  // ── OpenAI test ───────────────────────────────────────────────
  if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('placeholder')) {
    try {
      const { default: OpenAI } = await import('openai')
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: 'Say "AI connection OK" in 4 words.' }],
        max_tokens: 10,
      })
      console.log(`🤖 OpenAI test: ${res.choices[0].message.content}`)
    } catch (e) {
      console.warn('⚠️  OpenAI test failed:', e.message)
    }
  }

  console.log('\n✅ Seed complete!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  Tenants : Hiloo (PRO), Acme (STARTER)')
  console.log('  Contacts: 8 seeded for Hiloo')
  console.log('  Calls   : 8 seeded for Hiloo')
  console.log('  Campaigns: 3 seeded for Hiloo')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  Login: praveen@hiloo.com')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  process.exit(0)
}

seed().catch(err => { console.error('❌ Seed failed:', err); process.exit(1) })
