import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { connectDB } from '@/lib/mongoose'
import { Tenant } from '@/lib/models/Tenant'
import { User } from '@/lib/models/User'
import type { OnboardingData } from '@/types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const body: OnboardingData = await req.json()
    const { companyName, companySlug, ownerName, ownerEmail, password,
            twilioSid, twilioToken, twilioPhone, openaiKey, systemPrompt, aiVoice, plan } = body

    if (!companyName || !companySlug || !ownerEmail || !password)
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    if (password.length < 8)
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })

    const existing = await Tenant.findOne({ slug: companySlug.toLowerCase() })
    if (existing)
      return NextResponse.json({ error: 'Workspace URL already taken.' }, { status: 409 })

    const hashed = await bcrypt.hash(password, 12)
    const tenant = await Tenant.create({
      name: companyName, slug: companySlug.toLowerCase(),
      plan: plan || 'STARTER', status: 'TRIAL',
      twilioSid: twilioSid || undefined, twilioToken: twilioToken || undefined,
      twilioPhone: twilioPhone || undefined, openaiKey: openaiKey || undefined,
      systemPrompt: systemPrompt || undefined, elevenlabsVoice: aiVoice || 'alloy',
      minutesLimit: plan === 'PRO' ? 5000 : plan === 'ENTERPRISE' ? 999999 : 1000,
    })
    await User.create({ name: ownerName, email: ownerEmail.toLowerCase(),
      password: hashed, role: 'OWNER', tenantId: tenant._id })

    return NextResponse.json({ success: true, tenantId: tenant._id, slug: tenant.slug })
  } catch (err) {
    console.error('Onboarding error:', err)
    return NextResponse.json({ error: 'Failed to create workspace.' }, { status: 500 })
  }
}
