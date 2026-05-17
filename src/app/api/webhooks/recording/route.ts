import { NextResponse } from 'next/server'

/** Twilio recording status callback — acknowledge so calls are not marked failed */
export async function POST() {
  return NextResponse.json({ ok: true })
}
