import { Call } from '@/lib/models/Call'
import { Tenant } from '@/lib/models/Tenant'
import { generateCallSummary } from '@/lib/call-summary'

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * After Twilio marks a call completed, gather webhooks may still be writing the
 * transcript. Retry a few times before generating the summary.
 */
export async function finalizeCallSummary(
  callSid: string,
  tenantId?: string
): Promise<void> {
  const delays = [0, 1500, 3000, 5000]

  for (const waitMs of delays) {
    if (waitMs > 0) await sleep(waitMs)

    const call = await Call.findOne({ callSid })
    if (!call) return
    if (call.summary?.trim()) return

    const transcript = call.transcript?.trim()
    if (!transcript) continue

    const tenant = tenantId ? await Tenant.findById(tenantId) : null
    const summary = await generateCallSummary(
      transcript,
      tenant?.openaiKey || process.env.OPENAI_API_KEY
    )

    if (summary) {
      await Call.findByIdAndUpdate(call._id, {
        summary,
        status: 'COMPLETED',
        endedAt: call.endedAt || new Date(),
      })
      return
    }
  }
}
