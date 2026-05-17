import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** Twilio recording status callback — acknowledge so calls are not marked failed */
export async function POST() {
  return NextResponse.json({ ok: true })
}
