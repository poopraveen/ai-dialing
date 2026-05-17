// Twilio Media Stream WebSocket handlers (shared by websocket.js and dev-with-ws.js)
const WebSocket = require('ws')
const mongoose = require('mongoose')
const OpenAI = require('openai')
const axios = require('axios')

const CallSchema = new mongoose.Schema({
  callSid: String, direction: String, status: String,
  fromNumber: String, toNumber: String, contactName: String,
  aiContext: String,
  duration: Number, transcript: String, summary: String,
  tenantId: mongoose.Schema.Types.ObjectId,
  startedAt: Date, endedAt: Date,
}, { timestamps: true })

function buildSystemPrompt(tenant, call) {
  const base =
    tenant.systemPrompt?.trim() ||
    'You are a helpful customer service AI on a live phone call.'
  const parts = [
    base,
    'VOICE RULES: Max 2 sentences. Natural tone. Stay on topic for this call.',
  ]
  const ctx = call?.aiContext?.trim()
  if (ctx) {
    parts.push(
      `CALL SCRIPT / CONTEXT (follow for the whole conversation):\n${ctx}`
    )
  }
  if (call?.contactName?.trim()) parts.push(`Customer name: ${call.contactName.trim()}`)
  return parts.join('\n\n')
}

function buildGreeting(tenantName, aiContext) {
  const name = tenantName || 'Dial AI'
  const ctx = aiContext?.trim()
  if (!ctx) {
    return `Hello! I'm your AI assistant from ${name}. How can I help you today?`
  }
  const topic = ctx.length > 140 ? `${ctx.slice(0, 137).trim()}...` : ctx
  return `Hello! I'm calling from ${name} about ${topic}. How can I help you today?`
}

const TenantSchema = new mongoose.Schema({
  name: String, slug: String, plan: String, status: String,
  twilioPhone: String, openaiKey: String, deepgramKey: String,
  elevenlabsKey: String, elevenlabsVoice: String, systemPrompt: String,
  minutesUsed: Number, minutesLimit: Number,
}, { timestamps: true })

const Call = mongoose.models.Call || mongoose.model('Call', CallSchema)
const Tenant = mongoose.models.Tenant || mongoose.model('Tenant', TenantSchema)

const STREAM_PATH = '/api/twilio-media-stream'

async function transcribe(audioBuffer, tenant) {
  const apiKey = tenant.deepgramKey || process.env.DEEPGRAM_API_KEY
  if (!apiKey) return ''
  try {
    const r = await axios.post(
      'https://api.deepgram.com/v1/listen?model=nova-2&encoding=mulaw&sample_rate=8000&punctuate=true',
      audioBuffer,
      { headers: { Authorization: `Token ${apiKey}`, 'Content-Type': 'audio/mulaw' } }
    )
    return r.data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || ''
  } catch (e) {
    console.error('STT error:', e.message)
    return ''
  }
}

async function getAIReply(userMessage, history, tenant, call) {
  const apiKey = tenant.openaiKey || process.env.OPENAI_API_KEY
  if (!apiKey) return 'AI is not configured.'
  try {
    const openai = new OpenAI({ apiKey })
    const r = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: buildSystemPrompt(tenant, call) },
        ...history.slice(-10),
        { role: 'user', content: userMessage },
      ],
      max_tokens: 100,
      temperature: 0.7,
    })
    return r.choices[0].message.content || 'Could you repeat that?'
  } catch (e) {
    console.error('LLM error:', e.message)
    return 'Could you repeat that?'
  }
}

async function sendAudio(ws, streamSid, text, tenant) {
  try {
    const openai = new OpenAI({ apiKey: tenant.openaiKey || process.env.OPENAI_API_KEY })
    const speech = await openai.audio.speech.create({
      model: 'tts-1',
      voice: tenant.elevenlabsVoice || 'alloy',
      input: text,
    })
    const buf = Buffer.from(await speech.arrayBuffer())
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event: 'media', streamSid, media: { payload: buf.toString('base64') } }))
    }
  } catch (e) {
    console.error('TTS error:', e.message)
  }
}

function attachTwilioMediaWebSocket(server) {
  const wss = new WebSocket.Server({ noServer: true })

  server.on('upgrade', (req, socket, head) => {
    const host = req.headers.host || 'localhost'
    const pathname = new URL(req.url, `http://${host}`).pathname
    if (pathname !== STREAM_PATH) {
      socket.destroy()
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req)
    })
  })

  wss.on('connection', async (ws, req) => {
    const host = req.headers.host || 'localhost'
    const url = new URL(req.url, `http://${host}`)
    const tenantId = url.searchParams.get('tenantId')

    let streamSid = null
    let callSid = null
    let audioBuffer = Buffer.alloc(0)
    let history = []
    let fullTranscript = ''
    let isProcessing = false
    let tenant = null
    let callRecord = null

    try {
      tenant = await Tenant.findById(tenantId)
      if (!tenant) {
        console.error('❌ Tenant not found:', tenantId)
        ws.close()
        return
      }
      console.log(`📞 Media stream → ${tenant.name}`)
    } catch (err) {
      console.error('DB error:', err.message)
      ws.close()
      return
    }

    ws.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString())
        switch (msg.event) {
          case 'connected':
            break
          case 'start':
            streamSid = msg.start.streamSid
            callSid = msg.start.callSid
            if (callSid) {
              callRecord = await Call.findOne({ callSid })
              await Call.findOneAndUpdate(
                { callSid },
                { status: 'IN_PROGRESS', startedAt: new Date() }
              )
            }
            const greeting = buildGreeting(tenant.name, callRecord?.aiContext)
            await sendAudio(ws, streamSid, greeting, tenant)
            break
          case 'media':
            audioBuffer = Buffer.concat([
              audioBuffer,
              Buffer.from(msg.media.payload, 'base64'),
            ])
            if (audioBuffer.length >= 8000 && !isProcessing) {
              isProcessing = true
              const chunk = audioBuffer
              audioBuffer = Buffer.alloc(0)
              try {
                const transcript = await transcribe(chunk, tenant)
                if (transcript && transcript.trim().length > 2) {
                  console.log(`👤 User: ${transcript}`)
                  fullTranscript += `\nCustomer: ${transcript}`
                  if (!callRecord && callSid) {
                    callRecord = await Call.findOne({ callSid })
                  }
                  const reply = await getAIReply(transcript, history, tenant, callRecord)
                  console.log(`🤖 AI: ${reply}`)
                  fullTranscript += `\nAI: ${reply}`
                  history.push({ role: 'user', content: transcript })
                  history.push({ role: 'assistant', content: reply })
                  await sendAudio(ws, streamSid, reply, tenant)
                }
              } finally {
                isProcessing = false
              }
            }
            break
          case 'stop':
            console.log(`🔴 Stream ended: ${streamSid}`)
            if (callSid && fullTranscript.trim()) {
              let summary = ''
              try {
                const openai = new OpenAI({
                  apiKey: tenant.openaiKey || process.env.OPENAI_API_KEY,
                })
                const r = await openai.chat.completions.create({
                  model: 'gpt-4o-mini',
                  messages: [
                    {
                      role: 'system',
                      content:
                        'Summarize this call in 1 sentence. Include: main issue and resolution.',
                    },
                    { role: 'user', content: fullTranscript },
                  ],
                  max_tokens: 80,
                })
                summary = r.choices[0].message.content || ''
              } catch (e) {
                console.error('Summary error:', e.message)
              }
              await Call.findOneAndUpdate(
                { callSid },
                {
                  status: 'COMPLETED',
                  transcript: fullTranscript.trim(),
                  summary,
                  endedAt: new Date(),
                }
              )
            }
            break
        }
      } catch (err) {
        console.error('Message error:', err.message)
      }
    })

    ws.on('close', () => console.log(`📵 Disconnected: ${streamSid}`))
    ws.on('error', (e) => console.error('WS error:', e.message))
  })

  console.log(`🎙️  Twilio media stream path: ${STREAM_PATH}`)
  return wss
}

module.exports = { attachTwilioMediaWebSocket, STREAM_PATH }
