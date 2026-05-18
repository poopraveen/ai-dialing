import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { initiateOutboundCall } from '@/lib/initiate-outbound-call'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const body = await req.json()
    const result = await initiateOutboundCall(body)

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json({
      success: true,
      callId: result.callId,
      callSid: result.callSid,
      ...(result.simulated ? { status: 'queued' } : {}),
    })
  } catch (err) {
    console.error('Dial error:', err)
    return NextResponse.json({ error: 'Failed to initiate call.' }, { status: 500 })
  }
}
