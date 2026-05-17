// Standalone WebSocket server on WS_PORT (optional — prefer: npm run dev:all)
require('../lib/mongo-dns')
require('dotenv').config({ path: require('path').join(__dirname, '../.env.local') })

const http = require('http')
const mongoose = require('mongoose')
const { attachTwilioMediaWebSocket } = require('./twilio-media-ws')

const PORT = process.env.WS_PORT || 8080
const MONGODB_URI = process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI

async function start() {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI not set in .env.local')
    process.exit(1)
  }

  await mongoose.connect(MONGODB_URI, { dbName: 'ai-dialing' })
  console.log('✅ MongoDB connected')

  const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('Twilio media WebSocket server')
  })

  attachTwilioMediaWebSocket(server)
  server.listen(PORT, () => {
    console.log(`🎙️  WebSocket server → ws://localhost:${PORT}/api/twilio-media-stream`)
  })
}

start().catch((err) => {
  console.error('❌ Start failed:', err.message)
  process.exit(1)
})
