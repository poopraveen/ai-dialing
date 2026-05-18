'use server'

import { connectDB } from '@/lib/mongoose'
import { initiateOutboundCall } from '@/lib/initiate-outbound-call'

export async function requestEmbedCall(input: {
  phone: string
  name?: string
  note?: string
  tenantSlug?: string
}) {
  if (process.env.DIALAI_EMBED_ENABLED !== 'true') {
    return { ok: false as const, error: 'Embed calls are disabled on this server.' }
  }

  await connectDB()
  const result = await initiateOutboundCall({
    phone: input.phone,
    name: input.name,
    note: input.note || 'Visitor used Connect embed iframe',
    tenantSlug: input.tenantSlug || 'hiloo',
  })

  if (!result.ok) {
    return { ok: false as const, error: result.error }
  }

  return {
    ok: true as const,
    message: result.simulated
      ? 'Demo call started.'
      : 'We are calling you now. Please answer your phone.',
  }
}
