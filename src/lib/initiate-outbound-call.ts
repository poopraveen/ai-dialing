import { Tenant, type ITenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'
import { Campaign } from '@/lib/models/Campaign'
import { buildCallSystemPrompt } from '@/lib/call-ai-prompt'
import OpenAI from 'openai'

export type InitiateCallInput = {
  phone: string
  name?: string
  note?: string
  contactId?: string
  campaignId?: string
  tenantSlug?: string
}

export type InitiateCallResult =
  | {
      ok: true
      callId: string
      callSid: string
      simulated: boolean
    }
  | {
      ok: false
      status: number
      error: string
    }

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function resolveTenant(slug?: string): Promise<ITenant | null> {
  return Tenant.findOne(slug ? { slug } : {}).sort({ createdAt: 1 })
}

async function buildAiContext(
  note?: string,
  campaignId?: string
): Promise<string> {
  let aiContext = typeof note === 'string' ? note.trim() : ''
  if (campaignId) {
    const campaign = await Campaign.findById(campaignId)
    if (campaign?.script?.trim()) {
      aiContext = [campaign.script.trim(), aiContext].filter(Boolean).join('\n\n')
    }
  }
  return aiContext
}

function startSimulatedCall(
  tenant: ITenant,
  callId: string,
  phone: string,
  name?: string
) {
  const openaiKey = tenant.openaiKey || process.env.OPENAI_API_KEY

  ;(async () => {
    await sleep(1000)
    await Call.findByIdAndUpdate(callId, { status: 'RINGING' })
    await sleep(2000)
    await Call.findByIdAndUpdate(callId, { status: 'IN_PROGRESS' })

    let transcript = ''
    let summary = ''
    const callDoc = await Call.findById(callId)
    const systemPrompt = buildCallSystemPrompt(tenant, callDoc)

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

        const sumRes = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'Summarize this call in 1 sentence. Include: main issue and resolution.',
            },
            { role: 'user', content: transcript },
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
    await Tenant.findByIdAndUpdate(tenant._id, {
      $inc: { minutesUsed: Math.ceil(duration / 60) },
    })
  })()
}

export async function initiateOutboundCall(
  input: InitiateCallInput
): Promise<InitiateCallResult> {
  const { phone, name, note, contactId, campaignId, tenantSlug } = input

  if (!phone?.trim()) {
    return { ok: false, status: 400, error: 'Phone number is required' }
  }

  const tenant = await resolveTenant(tenantSlug)
  if (!tenant) {
    return { ok: false, status: 404, error: 'Tenant not found' }
  }

  if (tenant.minutesUsed >= tenant.minutesLimit) {
    return {
      ok: false,
      status: 429,
      error: 'Monthly minute limit reached. Please upgrade.',
    }
  }

  const twilioSid = tenant.twilioSid || process.env.TWILIO_ACCOUNT_SID
  const twilioToken = tenant.twilioToken || process.env.TWILIO_AUTH_TOKEN
  const twilioPhone = tenant.twilioPhone || process.env.TWILIO_PHONE_NUMBER

  const aiContext = await buildAiContext(note, campaignId)

  const call = await Call.create({
    direction: 'OUTBOUND',
    status: 'QUEUED',
    fromNumber: twilioPhone || '+6563001234',
    toNumber: phone.trim(),
    contactName: name || undefined,
    aiContext: aiContext || undefined,
    tenantId: tenant._id,
    contactId: contactId || undefined,
    campaignId: campaignId || undefined,
    startedAt: new Date(),
  })

  const callId = String(call._id)

  if (twilioSid && twilioToken && twilioPhone) {
    const webhookBase = process.env.NEXT_PUBLIC_APP_URL
    if (!webhookBase?.startsWith('https://')) {
      return {
        ok: false,
        status: 400,
        error:
          'Real calls need a public HTTPS URL. Set NEXT_PUBLIC_APP_URL to your production or ngrok URL.',
      }
    }

    const twilio = require('twilio')(twilioSid, twilioToken)
    const tc = await twilio.calls.create({
      to: phone.trim(),
      from: twilioPhone,
      url: `${webhookBase}/api/webhooks/stream?tenantId=${tenant._id}`,
      statusCallback: `${webhookBase}/api/webhooks/call-status?tenantId=${tenant._id}`,
    })
    await Call.findByIdAndUpdate(call._id, { callSid: tc.sid, status: 'RINGING' })
    return {
      ok: true,
      callId,
      callSid: tc.sid,
      simulated: false,
    }
  }

  startSimulatedCall(tenant, callId, phone.trim(), name)
  return {
    ok: true,
    callId,
    callSid: `SIM_${callId}`,
    simulated: true,
  }
}

export async function validateConnectApiKey(
  providedKey: string | null,
  tenantSlug?: string
): Promise<{ valid: boolean; tenant?: ITenant }> {
  if (!providedKey?.trim()) return { valid: false }

  const key = providedKey.trim()
  const tenant = await resolveTenant(tenantSlug)

  if (tenant?.connectApiKey && tenant.connectApiKey === key) {
    return { valid: true, tenant }
  }

  const envKey = process.env.DIALAI_CONNECT_API_KEY?.trim()
  if (envKey && envKey === key) {
    return { valid: true, tenant: tenant || undefined }
  }

  return { valid: false }
}
