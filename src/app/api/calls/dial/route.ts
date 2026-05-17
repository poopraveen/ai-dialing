import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'
import { Campaign } from '@/lib/models/Campaign'
import { buildCallSystemPrompt } from '@/lib/call-ai-prompt'
import OpenAI from 'openai'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const { phone, name, note, contactId, campaignId, tenantSlug } = await req.json()

    if (!phone) return NextResponse.json({ error: 'Phone number is required' }, { status: 400 })

    // In production get tenantId from session; use slug or first tenant for demo
    const tenant = await Tenant.findOne(tenantSlug ? { slug: tenantSlug } : {}).sort({ createdAt: 1 })
    if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })

    if (tenant.minutesUsed >= tenant.minutesLimit)
      return NextResponse.json({ error: 'Monthly minute limit reached. Please upgrade.' }, { status: 429 })

    const twilioSid =
      tenant.twilioSid || process.env.TWILIO_ACCOUNT_SID
    const twilioToken =
      tenant.twilioToken || process.env.TWILIO_AUTH_TOKEN
    const twilioPhone =
      tenant.twilioPhone || process.env.TWILIO_PHONE_NUMBER

    let aiContext = typeof note === 'string' ? note.trim() : ''
    if (campaignId) {
      const campaign = await Campaign.findById(campaignId)
      if (campaign?.script?.trim()) {
        aiContext = [campaign.script.trim(), aiContext].filter(Boolean).join('\n\n')
      }
    }

    // Create call record in MongoDB
    const call = await Call.create({
      direction: 'OUTBOUND',
      status: 'QUEUED',
      fromNumber: twilioPhone || '+6563001234',
      toNumber: phone,
      contactName: name || undefined,
      aiContext: aiContext || undefined,
      tenantId: tenant._id,
      contactId: contactId || undefined,
      campaignId: campaignId || undefined,
      startedAt: new Date(),
    })

    // If real Twilio creds exist (tenant or .env.local), make real call. Otherwise simulate.
    if (twilioSid && twilioToken && twilioPhone) {
      const twilio = require('twilio')(twilioSid, twilioToken)
      const webhookBase = process.env.NEXT_PUBLIC_APP_URL
      if (!webhookBase?.startsWith('https://'))
        return NextResponse.json(
          {
            error:
              'Real calls need a public HTTPS URL. Set NEXT_PUBLIC_APP_URL to your ngrok URL (not localhost).',
          },
          { status: 400 }
        )
      const tc = await twilio.calls.create({
        to: phone, from: twilioPhone,
        url: `${webhookBase}/api/webhooks/stream?tenantId=${tenant._id}`,
        statusCallback: `${webhookBase}/api/webhooks/call-status?tenantId=${tenant._id}`,
      })
      await Call.findByIdAndUpdate(call._id, { callSid: tc.sid, status: 'RINGING' })
      return NextResponse.json({ success: true, callId: call._id, callSid: tc.sid })
    }

    // ── Simulated AI call (no Twilio needed for demo) ───────────
    const callId = call._id.toString()
    const openaiKey = tenant.openaiKey || process.env.OPENAI_API_KEY
    const callDoc = await Call.findById(callId)
    const systemPrompt = buildCallSystemPrompt(tenant, callDoc)

    // Simulate async call lifecycle
    ;(async () => {
      await sleep(1000)
      await Call.findByIdAndUpdate(callId, { status: 'RINGING' })
      await sleep(2000)
      await Call.findByIdAndUpdate(callId, { status: 'IN_PROGRESS' })

      // Generate AI conversation with OpenAI
      let transcript = ''
      let summary = ''
      if (openaiKey) {
        try {
          const openai = new OpenAI({ apiKey: openaiKey })
          const res = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `${systemPrompt}\n\nSimulate a brief customer call transcript in this format:\nAI: [greeting]\nCustomer: [query]\nAI: [response]\nCustomer: [follow-up or thanks]\nAI: [closing]\n\nThe conversation MUST follow the call script/context above.`,
              },
              {
                role: 'user',
                content: `Simulate a 2-minute support call with ${name || 'a customer'} at ${phone}.`,
              },
            ],
            max_tokens: 300,
          })
          transcript = res.choices[0].message.content || ''

          // Summarize
          const sumRes = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'Summarize this call in 1 sentence. Include: main issue and resolution.' },
              { role: 'user', content: transcript }
            ],
            max_tokens: 80,
          })
          summary = sumRes.choices[0].message.content || ''
        } catch (e) {
          console.error('OpenAI error:', e)
          transcript = `AI: Hello! This is an AI assistant calling regarding your account.\nCustomer: Oh yes, I had a question about my order.\nAI: I'd be happy to help with that. Your order is being processed.\nCustomer: Great, thanks!\nAI: You're welcome! Have a wonderful day.`
          summary = 'Customer inquiry handled successfully by AI.'
        }
      }

      const duration = Math.floor(Math.random() * 120) + 60
      await Call.findByIdAndUpdate(callId, {
        status: 'COMPLETED',
        duration,
        transcript,
        summary,
        endedAt: new Date(),
      })
      // Update minutes used
      await Tenant.findByIdAndUpdate(tenant._id, {
        $inc: { minutesUsed: Math.ceil(duration / 60) }
      })
    })()

    return NextResponse.json({ success: true, callId: call._id, callSid: `SIM_${callId}`, status: 'queued' })
  } catch (err) {
    console.error('Dial error:', err)
    return NextResponse.json({ error: 'Failed to initiate call.' }, { status: 500 })
  }
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }
