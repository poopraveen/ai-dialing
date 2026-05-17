import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'
import { Contact } from '@/lib/models/Contact'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await connectDB()
    const tenant = await Tenant.findOne({}).sort({ createdAt: 1 })
    if (!tenant) return NextResponse.json({ error: 'No tenant' }, { status: 404 })

    const allCalls = await Call.find({ tenantId: tenant._id })
    const completed = allCalls.filter(c => c.status === 'COMPLETED')
    const active    = allCalls.filter(c => c.status === 'IN_PROGRESS')
    const today     = allCalls.filter(c => new Date(c.createdAt).toDateString() === new Date().toDateString())
    const avgDuration = completed.length
      ? Math.round(completed.reduce((a, c) => a + (c.duration || 0), 0) / completed.length)
      : 0
    const totalContacts = await Contact.countDocuments({ tenantId: tenant._id })

    return NextResponse.json({
      totalCalls: allCalls.length,
      activeCalls: active.length,
      completedToday: today.filter(c => c.status === 'COMPLETED').length,
      minutesUsed: tenant.minutesUsed,
      minutesLimit: tenant.minutesLimit,
      successRate: allCalls.length ? Math.round((completed.length / allCalls.length) * 100) : 0,
      avgDuration,
      totalContacts,
      tenantName: tenant.name,
      plan: tenant.plan,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
