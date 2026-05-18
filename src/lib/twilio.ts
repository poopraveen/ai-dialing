// src/lib/twilio.ts
import twilio from 'twilio'
import { DEFAULT_POLLY_VOICE, resolvePollyVoice } from '@/lib/polly-voices'

export function getTwilioClient(accountSid: string, authToken: string) {
  return twilio(accountSid, authToken)
}

export async function makeOutboundCall({
  to,
  from,
  accountSid,
  authToken,
  webhookBaseUrl,
  tenantId,
  contactId,
  campaignId,
}: {
  to: string
  from: string
  accountSid: string
  authToken: string
  webhookBaseUrl: string
  tenantId: string
  contactId?: string
  campaignId?: string
}) {
  const client = getTwilioClient(accountSid, authToken)

  const params = new URLSearchParams({ tenantId })
  if (contactId) params.set('contactId', contactId)
  if (campaignId) params.set('campaignId', campaignId)

  const call = await client.calls.create({
    to,
    from,
    url: `${webhookBaseUrl}/api/webhooks/stream?${params.toString()}`,
    statusCallback: `${webhookBaseUrl}/api/webhooks/call-status?${params.toString()}`,
    statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed'],
    record: true,
    recordingStatusCallback: `${webhookBaseUrl}/api/webhooks/recording?${params.toString()}`,
  })

  return call
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const escapeXmlAttr = escapeXml

function sayVoice(voice?: string): string {
  return escapeXmlAttr(resolvePollyVoice(voice))
}

export function generateStreamTwiML(websocketUrl: string): string {
  const safe = escapeXmlAttr(websocketUrl)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${safe}" />
  </Connect>
</Response>`
}

export function generateSayTwiML(
  message: string,
  voice: string = DEFAULT_POLLY_VOICE
): string {
  const safe = escapeXml(message)
  const v = sayVoice(voice)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${v}">${safe}</Say>
  <Pause length="1"/>
  <Hangup/>
</Response>`
}

const GATHER_OPTS =
  'input="speech" speechTimeout="auto" timeout="25" method="POST" language="en-US" enhanced="true"'

function appendQuery(url: string, key: string, value: string): string {
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}${key}=${encodeURIComponent(value)}`
}

export function generateVoiceStartTwiML(
  gatherActionUrl: string,
  greeting: string,
  voice: string = DEFAULT_POLLY_VOICE
): string {
  const safe = escapeXml(greeting)
  const action = escapeXmlAttr(gatherActionUrl)
  const v = sayVoice(voice)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${v}">${safe}</Say>
  <Pause length="2"/>
  <Say voice="${v}">Please tell me how I can help you.</Say>
  <Pause length="1"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}

export function generateVoiceListenTwiML(
  gatherActionUrl: string,
  prompt: string,
  voice: string = DEFAULT_POLLY_VOICE
): string {
  const safe = escapeXml(prompt)
  const action = escapeXmlAttr(gatherActionUrl)
  const v = sayVoice(voice)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${v}">${safe}</Say>
  <Pause length="2"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}

export function generateVoiceReplyTwiML(
  gatherActionUrl: string,
  aiMessage: string,
  endCall: boolean,
  voice: string = DEFAULT_POLLY_VOICE
): string {
  const safe = escapeXml(aiMessage)
  const action = escapeXmlAttr(gatherActionUrl)
  const v = sayVoice(voice)
  if (endCall) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${v}">${safe}</Say>
  <Pause length="1"/>
  <Hangup/>
</Response>`
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${v}">${safe}</Say>
  <Pause length="1"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}
