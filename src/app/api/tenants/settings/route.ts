import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { resolvePollyVoice } from '@/lib/polly-voices'

export const dynamic = 'force-dynamic'

const DEFAULT_SLUG = 'hiloo'

export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const slug = new URL(req.url).searchParams.get('slug') || DEFAULT_SLUG
    const tenant = await Tenant.findOne({ slug })
    if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })

    return NextResponse.json({
      name: tenant.name,
      slug: tenant.slug,
      systemPrompt: tenant.systemPrompt || '',
      openaiKeySet: Boolean(tenant.openaiKey || process.env.OPENAI_API_KEY),
      twilioVoice: resolvePollyVoice(tenant.twilioVoice),
      elevenlabsVoice: tenant.elevenlabsVoice || 'alloy',
      twilioPhone: tenant.twilioPhone || process.env.TWILIO_PHONE_NUMBER || '',
      connectApiKeySet: Boolean(
        tenant.connectApiKey || process.env.DIALAI_CONNECT_API_KEY
      ),
      connectApiKeyHint: tenant.connectApiKey
        ? `••••${tenant.connectApiKey.slice(-4)}`
        : process.env.DIALAI_CONNECT_API_KEY
          ? 'env (DIALAI_CONNECT_API_KEY)'
          : null,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB()
    const body = await req.json()
    const slug = body.slug || DEFAULT_SLUG
    const tenant = await Tenant.findOne({ slug })
    if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })

    const update: Record<string, string> = {}
    if (typeof body.systemPrompt === 'string') update.systemPrompt = body.systemPrompt
    if (typeof body.name === 'string') update.name = body.name
    if (typeof body.elevenlabsVoice === 'string') update.elevenlabsVoice = body.elevenlabsVoice
    if (typeof body.twilioVoice === 'string') {
      update.twilioVoice = resolvePollyVoice(body.twilioVoice)
    }
    if (typeof body.openaiKey === 'string' && body.openaiKey.trim()) {
      update.openaiKey = body.openaiKey.trim()
    }

    let newConnectKey: string | undefined
    if (body.generateConnectKey === true) {
      newConnectKey = `dial_${nanoid(32)}`
      update.connectApiKey = newConnectKey
    }

    await Tenant.findByIdAndUpdate(tenant._id, update)

    return NextResponse.json({
      success: true,
      ...(newConnectKey ? { connectApiKey: newConnectKey } : {}),
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
