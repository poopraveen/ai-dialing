import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { Call } from '@/lib/models/Call'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await connectDB()
    const tenant = await Tenant.findOne({}).sort({ createdAt: 1 })
    if (!tenant) return NextResponse.json({ calls: [] })
    const calls = await Call.find({ tenantId: tenant._id }).sort({ createdAt: -1 }).limit(50)
    return NextResponse.json({ calls })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
