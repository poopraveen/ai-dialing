// Twilio answers → returns TwiML (speech gather by default, or media stream if configured)
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'
import {
  generateStreamTwiML,
  generateSayTwiML,
  generateVoiceStartTwiML,
} from '@/lib/twilio'
import { buildCallGreeting } from '@/lib/call-ai-prompt'
import { resolvePollyVoice } from '@/lib/polly-voices'

export const dynamic = 'force-dynamic'

function buildMediaStreamUrl(
  tenantId: string,
  contactId: string,
  campaignId: string
): string | null {
  const params = new URLSearchParams({ tenantId })
  if (contactId) params.set('contactId', contactId)
  if (campaignId) params.set('campaignId', campaignId)

  const wsOverride = process.env.WS_PUBLIC_URL?.trim()
  const appBase = process.env.NEXT_PUBLIC_APP_URL?.trim()

  let base = wsOverride
  if (!base && appBase) {
    base = appBase.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://')
  }
  if (!base) return null

  return `${base.replace(/\/$/, '')}/api/twilio-media-stream?${params.toString()}`
}

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId') || ''
    const contactId = searchParams.get('contactId') || ''
    const campaignId = searchParams.get('campaignId') || ''
    const callSid = searchParams.get('callSid') || ''

    const appBase = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '')
    if (!appBase?.startsWith('https://')) {
      const twiml = generateSayTwiML(
        'Application URL is not configured. Set NEXT_PUBLIC_APP_URL to your HTTPS ngrok address.',
        resolvePollyVoice()
      )
      return new NextResponse(twiml, { headers: { 'Content-Type': 'text/xml' } })
    }

    const voiceMode = (process.env.TWILIO_VOICE_MODE || 'gather').toLowerCase()

    // Media stream (needs dev:all + working WebSocket)
    if (voiceMode === 'stream') {
      const wsUrl = buildMediaStreamUrl(tenantId, contactId, campaignId)
      if (!wsUrl) {
        return new NextResponse(
          generateSayTwiML('Voice server is not available.', resolvePollyVoice()),
          { headers: { 'Content-Type': 'text/xml' } }
        )
      }
      console.log('Twilio stream URL:', wsUrl)
      return new NextResponse(generateStreamTwiML(wsUrl), {
        headers: { 'Content-Type': 'text/xml' },
      })
    }

    // Default: Twilio speech gather + Polly (stable on trial accounts)
    await connectDB()
    const tenant = tenantId ? await Tenant.findById(tenantId) : null
    const name = tenant?.name || 'Dial AI'

    const gatherParams = new URLSearchParams({ tenantId, attempt: '0' })
    if (callSid) gatherParams.set('callSid', callSid)
    const gatherUrl = `${appBase}/api/webhooks/voice/gather?${gatherParams.toString()}`

    const formData = await req.formData()
    const twilioCallSid = (formData.get('CallSid') as string) || callSid
    const existing = twilioCallSid
      ? await Call.findOne({ callSid: twilioCallSid })
      : null
    const pollyVoice = resolvePollyVoice(tenant?.twilioVoice)
    const greeting = buildCallGreeting(name, existing?.aiContext)
    if (twilioCallSid) {
      const line = `AI: ${greeting}`
      await Call.findOneAndUpdate(
        { callSid: twilioCallSid },
        {
          status: 'IN_PROGRESS',
          startedAt: new Date(),
          ...(!existing?.transcript?.trim() ? { transcript: line } : {}),
        }
      )
    }


    const twiml = generateVoiceStartTwiML(gatherUrl, greeting, pollyVoice)
    return new NextResponse(twiml, { headers: { 'Content-Type': 'text/xml' } })
  } catch (err) {
    console.error('Stream webhook error:', err)
    return new NextResponse(
      generateSayTwiML('Sorry, a technical error occurred. Please try again later.', resolvePollyVoice()),
      { headers: { 'Content-Type': 'text/xml' } }
    )
  }
}
