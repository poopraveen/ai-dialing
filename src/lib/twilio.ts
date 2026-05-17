// src/lib/twilio.ts
import twilio from 'twilio'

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

// TwiML response to start audio stream (Twilio Media Streams → your WebSocket server)
export function generateStreamTwiML(websocketUrl: string): string {
  const safe = escapeXmlAttr(websocketUrl)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${safe}" />
  </Connect>
</Response>`
}

/** Fallback when WebSocket server is not reachable */
export function generateSayTwiML(message: string): string {
  const safe = escapeXml(message)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${safe}</Say>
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

/** Reliable voice: Twilio speech recognition + Say (works on trial after keypress) */
export function generateVoiceStartTwiML(gatherActionUrl: string, greeting: string): string {
  const safe = escapeXml(greeting)
  const action = escapeXmlAttr(gatherActionUrl)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${safe}</Say>
  <Pause length="2"/>
  <Say voice="Polly.Joanna">Please tell me how I can help you.</Say>
  <Pause length="1"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}

export function generateVoiceListenTwiML(
  gatherActionUrl: string,
  prompt: string
): string {
  const safe = escapeXml(prompt)
  const action = escapeXmlAttr(gatherActionUrl)
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${safe}</Say>
  <Pause length="2"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}

export function generateVoiceReplyTwiML(
  gatherActionUrl: string,
  aiMessage: string,
  endCall: boolean
): string {
  const safe = escapeXml(aiMessage)
  const action = escapeXmlAttr(gatherActionUrl)
  if (endCall) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${safe}</Say>
  <Pause length="1"/>
  <Hangup/>
</Response>`
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${safe}</Say>
  <Pause length="1"/>
  <Gather ${GATHER_OPTS} action="${action}">
  </Gather>
  <Redirect method="POST">${escapeXmlAttr(appendQuery(gatherActionUrl, 'retry', '1'))}</Redirect>
</Response>`
}
