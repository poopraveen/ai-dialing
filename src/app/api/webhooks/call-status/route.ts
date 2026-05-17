import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { Call } from '@/lib/models/Call'
import { Tenant } from '@/lib/models/Tenant'
import { generateCallSummary } from '@/lib/call-summary'

export const dynamic = 'force-dynamic'

const STATUS_MAP: Record<string, string> = {
  queued: 'QUEUED', ringing: 'RINGING', 'in-progress': 'IN_PROGRESS',
  completed: 'COMPLETED', failed: 'FAILED', busy: 'BUSY', 'no-answer': 'NO_ANSWER',
}

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const formData = await req.formData()
    const callSid = formData.get('CallSid') as string
    const callStatus = formData.get('CallStatus') as string
    const duration = parseInt((formData.get('CallDuration') as string) || '0', 10)
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId') || ''
    if (!callSid) return NextResponse.json({ ok: true })

    const mappedStatus = STATUS_MAP[callStatus] || 'FAILED'
    const update: Record<string, unknown> = { status: mappedStatus }
    if (callStatus === 'in-progress') update.startedAt = new Date()
    if (callStatus === 'completed') { update.endedAt = new Date(); update.duration = duration }

    const call = await Call.findOneAndUpdate({ callSid }, update, { new: true })
    if (callStatus === 'completed' && tenantId) {
      await Tenant.findByIdAndUpdate(tenantId, { $inc: { minutesUsed: Math.ceil(duration / 60) } })
    }

    if (callStatus === 'completed' && call?.transcript?.trim() && !call.summary) {
      const tenant = tenantId ? await Tenant.findById(tenantId) : null
      const summary = await generateCallSummary(
        call.transcript,
        tenant?.openaiKey || process.env.OPENAI_API_KEY
      )
      if (summary) {
        await Call.findByIdAndUpdate(call._id, { summary })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Status webhook error:', err)
    return NextResponse.json({ ok: true })
  }
}
