import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'
import {
  generateVoiceListenTwiML,
  generateVoiceReplyTwiML,
  generateSayTwiML,
} from '@/lib/twilio'
import { generateCallSummary } from '@/lib/call-summary'
import { buildCallSystemPrompt } from '@/lib/call-ai-prompt'
import { resolvePollyVoice } from '@/lib/polly-voices'

export const dynamic = 'force-dynamic'

function gatherActionUrl(
  tenantId: string,
  callSid: string,
  attempt: number
): string {
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || ''
  const params = new URLSearchParams({
    tenantId,
    callSid,
    attempt: String(attempt),
  })
  return `${base}/api/webhooks/voice/gather?${params.toString()}`
}

function parseSpeech(formData: FormData): string {
  return (
    (formData.get('SpeechResult') as string) ||
    (formData.get('UnstableSpeechResult') as string) ||
    ''
  ).trim()
}

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId') || ''
    let callSid = searchParams.get('callSid') || ''
    let attempt = parseInt(searchParams.get('attempt') || '0', 10)

    const formData = await req.formData()
    const speech = parseSpeech(formData)
    const twilioCallSid = (formData.get('CallSid') as string) || callSid
    callSid = twilioCallSid || callSid

    const confidence = parseFloat((formData.get('Confidence') as string) || '0')
    console.log('Voice gather:', {
      callSid,
      attempt,
      speech: speech.slice(0, 80),
      confidence,
    })

    const tenant = await Tenant.findById(tenantId)
    if (!tenant) {
      return new NextResponse(
        generateSayTwiML('Sorry, workspace not found. Goodbye.', resolvePollyVoice()),
        { headers: { 'Content-Type': 'text/xml' } }
      )
    }

    const pollyVoice = resolvePollyVoice(tenant.twilioVoice)

    if (twilioCallSid) {
      await Call.findOneAndUpdate(
        { callSid: twilioCallSid },
        { status: 'IN_PROGRESS', startedAt: new Date() },
        { upsert: false }
      )
    }

    // No speech detected — retry up to 3 times instead of hanging up immediately
    if (!speech) {
      attempt += 1
      if (attempt <= 3) {
        const prompts = [
          'I am having trouble hearing you. Please speak clearly after the tone.',
          'I still cannot hear you. Try speaking louder, closer to your phone.',
          'I am sorry, the line is not picking up your voice. Let us try one more time. Please speak now.',
        ]
        const twiml = generateVoiceListenTwiML(
          gatherActionUrl(tenantId, callSid, attempt),
          prompts[Math.min(attempt - 1, prompts.length - 1)],
          pollyVoice
        )
        return new NextResponse(twiml, { headers: { 'Content-Type': 'text/xml' } })
      }
      return new NextResponse(
        generateSayTwiML(
          'I am sorry, I could not hear you on this call. Please call again. Goodbye.',
          pollyVoice
        ),
        { headers: { 'Content-Type': 'text/xml' } }
      )
    }

    const openaiKey = tenant.openaiKey || process.env.OPENAI_API_KEY
    let reply = 'I understand. How else can I help you?'

    if (openaiKey) {
      const openai = new OpenAI({ apiKey: openaiKey })
      const call = twilioCallSid ? await Call.findOne({ callSid: twilioCallSid }) : null
      const prior = call?.transcript || ''

      const systemPrompt = buildCallSystemPrompt(tenant, call)

      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: prior
              ? `Previous conversation:\n${prior}\n\nCustomer just said: ${speech}`
              : `Customer said: ${speech}`,
          },
        ],
        max_tokens: 120,
        temperature: 0.7,
      })
      reply = res.choices[0].message.content?.trim() || reply
    }

    const endCall = /\b(goodbye|bye|thank you bye|hang up|that's all)\b/i.test(speech)
    const transcriptChunk = `Customer: ${speech}\nAI: ${reply}`

    if (twilioCallSid) {
      const existing = await Call.findOne({ callSid: twilioCallSid })
      const transcript = existing?.transcript
        ? `${existing.transcript}\n${transcriptChunk}`
        : transcriptChunk

      let summary = existing?.summary
      if (endCall && transcript.trim() && !summary) {
        summary = await generateCallSummary(
          transcript,
          tenant.openaiKey || process.env.OPENAI_API_KEY
        )
      }

      await Call.findOneAndUpdate(
        { callSid: twilioCallSid },
        {
          status: endCall ? 'COMPLETED' : 'IN_PROGRESS',
          transcript,
          ...(summary ? { summary } : {}),
          ...(endCall ? { endedAt: new Date() } : {}),
        }
      )
    }

    const twiml = generateVoiceReplyTwiML(
      gatherActionUrl(tenantId, callSid, 0),
      reply,
      endCall,
      pollyVoice
    )
    return new NextResponse(twiml, { headers: { 'Content-Type': 'text/xml' } })
  } catch (err) {
    console.error('Voice gather error:', err)
    return new NextResponse(
      generateSayTwiML('Sorry, something went wrong. Please try again later. Goodbye.', resolvePollyVoice()),
      { headers: { 'Content-Type': 'text/xml' } }
    )
  }
}
