import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { connectDB } = await import('@/lib/mongoose')
    const { Call } = await import('@/lib/models/Call')
    await connectDB()
    const call = await Call.findById(params.id).lean()
    if (!call) return NextResponse.json({ error: 'Call not found' }, { status: 404 })

    return NextResponse.json({
      id: String(call._id),
      status: call.status,
      transcript: call.transcript || '',
      summary: call.summary || '',
      aiContext: call.aiContext || '',
      duration: call.duration,
      contactName: call.contactName,
      toNumber: call.toNumber,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
