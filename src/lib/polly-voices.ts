export const DEFAULT_POLLY_VOICE = 'Polly.Joanna'

export const POLLY_VOICES = [
  { id: 'Polly.Joanna', label: 'Joanna', desc: 'US English, female' },
  { id: 'Polly.Matthew', label: 'Matthew', desc: 'US English, male' },
  { id: 'Polly.Amy', label: 'Amy', desc: 'British English, female' },
  { id: 'Polly.Brian', label: 'Brian', desc: 'British English, male' },
  { id: 'Polly.Salli', label: 'Salli', desc: 'US English, female (soft)' },
  { id: 'Polly.Joey', label: 'Joey', desc: 'US English, male (casual)' },
] as const

const ALLOWED = new Set(POLLY_VOICES.map((v) => v.id))

export function resolvePollyVoice(voice?: string | null): string {
  if (!voice?.trim()) return DEFAULT_POLLY_VOICE
  const v = voice.trim()
  if (ALLOWED.has(v as (typeof POLLY_VOICES)[number]['id'])) return v
  if (v.startsWith('Polly.')) return v
  return DEFAULT_POLLY_VOICE
}
