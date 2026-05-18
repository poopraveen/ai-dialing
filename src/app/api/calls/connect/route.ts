import { NextRequest } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import {
  initiateOutboundCall,
  validateConnectApiKey,
} from '@/lib/initiate-outbound-call'
import { corsHeaders, isOriginAllowed, jsonWithCors, optionsResponse } from '@/lib/cors'
import { checkRateLimit, rateLimitKey } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function extractApiKey(req: NextRequest): string | null {
  const header = req.headers.get('authorization')
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim()
  }
  return req.headers.get('x-api-key')?.trim() || null
}

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req)
}

export async function POST(req: NextRequest) {
  if (!isOriginAllowed(req)) {
    return jsonWithCors(
      req,
      { error: 'Origin not allowed. Set ALLOWED_CONNECT_ORIGINS on the server.' },
      403
    )
  }

  const limit = checkRateLimit(rateLimitKey(req))
  if (!limit.allowed) {
    return jsonWithCors(
      req,
      { error: 'Too many requests. Try again later.', retryAfterSec: limit.retryAfterSec },
      429
    )
  }

  try {
    await connectDB()
    const body = await req.json()
    const apiKey = extractApiKey(req)
    const auth = await validateConnectApiKey(apiKey, body.tenantSlug)

    if (!auth.valid) {
      return jsonWithCors(req, { error: 'Invalid or missing API key' }, 401)
    }

    const result = await initiateOutboundCall({
      phone: body.phone,
      name: body.name,
      note: body.note,
      contactId: body.contactId,
      campaignId: body.campaignId,
      tenantSlug: body.tenantSlug || auth.tenant?.slug,
    })

    if (!result.ok) {
      return jsonWithCors(req, { error: result.error }, result.status)
    }

    return jsonWithCors(req, {
      success: true,
      callId: result.callId,
      callSid: result.callSid,
      message: result.simulated
        ? 'Demo call started (no Twilio credentials).'
        : 'We are calling you now. Please answer your phone.',
    })
  } catch (err) {
    console.error('Connect API error:', err)
    return jsonWithCors(req, { error: 'Failed to initiate call.' }, 500)
  }
}
