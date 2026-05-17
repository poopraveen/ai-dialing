/**
 * Generate summaries for completed calls that have a transcript but no summary.
 * Usage: node scripts/backfill-summaries.js
 */
require('dotenv').config({ path: '.env.local' })
require('../lib/mongo-dns')
const mongoose = require('mongoose')
const OpenAI = require('openai')

const MONGODB_URI =
  process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI

async function summarize(transcript) {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('OPENAI_API_KEY required')
  const openai = new OpenAI({ apiKey: key })
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'Summarize this phone call in 1–2 short sentences. Include the main topic and outcome.',
      },
      { role: 'user', content: transcript },
    ],
    max_tokens: 100,
  })
  return res.choices[0].message.content?.trim() || ''
}

async function main() {
  await mongoose.connect(MONGODB_URI)
  const Call = mongoose.connection.collection('calls')
  const cursor = Call.find({
    status: 'COMPLETED',
    transcript: { $exists: true, $ne: '' },
    $or: [{ summary: { $exists: false } }, { summary: '' }, { summary: null }],
  })

  let n = 0
  for await (const call of cursor) {
    const summary = await summarize(call.transcript)
    if (summary) {
      await Call.updateOne({ _id: call._id }, { $set: { summary } })
      console.log('Updated', call._id, '→', summary.slice(0, 60) + '…')
      n++
    }
  }
  console.log(`Done. ${n} call(s) updated.`)
  await mongoose.disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
