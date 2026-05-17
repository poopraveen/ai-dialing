// Next.js + Twilio Media WebSocket on ONE port (works with a single ngrok tunnel)
require('../lib/mongo-dns')
require('dotenv').config({ path: require('path').join(__dirname, '../.env.local') })

const http = require('http')
const { parse } = require('url')
const next = require('next')
const mongoose = require('mongoose')
const { attachTwilioMediaWebSocket } = require('./twilio-media-ws')

const port = parseInt(process.env.PORT || '3001', 10)
const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev, dir: require('path').join(__dirname, '..') })
const handle = app.getRequestHandler()
const MONGODB_URI = process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI

app.prepare().then(async () => {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI not set')
    process.exit(1)
  }
  await mongoose.connect(MONGODB_URI, { dbName: 'ai-dialing' })
  console.log('✅ MongoDB connected')

  const server = http.createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  })

  attachTwilioMediaWebSocket(server)

  server.listen(port, () => {
    console.log(`> Ready on http://localhost:${port}`)
    console.log(`> Twilio webhooks: ${process.env.NEXT_PUBLIC_APP_URL || '(set NEXT_PUBLIC_APP_URL)'}`)
  })
})
