import type { ITenant } from '@/lib/models/Tenant'
import type { ICall } from '@/lib/models/Call'

const PHONE_RULES =
  'PHONE RULES: Max 2 short sentences. Speak naturally. No bullet points or symbols. Stay on topic for this call.'

export function buildCallSystemPrompt(
  tenant: Pick<ITenant, 'systemPrompt'>,
  call?: Pick<ICall, 'aiContext' | 'contactName'> | null
): string {
  const base =
    tenant.systemPrompt?.trim() ||
    'You are a helpful customer service AI on a live phone call.'

  const parts = [base, PHONE_RULES]

  const ctx = call?.aiContext?.trim()
  if (ctx) {
    parts.push(
      `CALL SCRIPT / CONTEXT (follow this for the whole conversation — stay on script):\n${ctx}`
    )
  }
  if (call?.contactName?.trim()) {
    parts.push(`Customer name: ${call.contactName.trim()}`)
  }

  return parts.join('\n\n')
}

/** Short spoken greeting; uses per-call context when provided. */
export function buildCallGreeting(
  tenantName: string,
  aiContext?: string
): string {
  const name = tenantName || 'Dial AI'
  const ctx = aiContext?.trim()
  if (!ctx) {
    return `Hello! I am your AI assistant from ${name}. How can I help you today?`
  }
  const topic =
    ctx.length > 140 ? `${ctx.slice(0, 137).trim()}...` : ctx
  return `Hello! I am calling from ${name} about ${topic}. How can I help you today?`
}
