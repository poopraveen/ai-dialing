// src/lib/voice-engine.ts
// Core AI pipeline: STT → LLM → TTS

import OpenAI from 'openai'
import axios from 'axios'

// ── Speech to Text (Deepgram) ──────────────────────────────────
export async function transcribeAudio(
  audioBuffer: Buffer,
  apiKey: string
): Promise<string> {
  const response = await axios.post(
    'https://api.deepgram.com/v1/listen?model=nova-2&encoding=mulaw&sample_rate=8000&punctuate=true',
    audioBuffer,
    {
      headers: {
        Authorization: `Token ${apiKey}`,
        'Content-Type': 'audio/mulaw',
      },
    }
  )
  return (
    response.data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || ''
  )
}

// ── LLM Response (OpenAI) ──────────────────────────────────────
export interface Message {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function getAIResponse(
  userMessage: string,
  history: Message[],
  systemPrompt: string,
  apiKey: string
): Promise<string> {
  const client = new OpenAI({ apiKey })

  const messages: Message[] = [
    {
      role: 'system',
      content: `${systemPrompt}

IMPORTANT VOICE RULES:
- Keep responses under 2 sentences for phone calls
- Be natural and conversational
- Never use bullet points or markdown
- If you cannot help, offer to connect to a human agent`,
    },
    ...history.slice(-10), // last 10 turns for context
    { role: 'user', content: userMessage },
  ]

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    max_tokens: 150,
    temperature: 0.7,
  })

  return response.choices[0].message.content || 'I apologize, could you repeat that?'
}

// ── Text to Speech (ElevenLabs) ────────────────────────────────
export async function textToSpeech(
  text: string,
  voiceId: string,
  apiKey: string
): Promise<Buffer> {
  const response = await axios.post(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      text,
      model_id: 'eleven_turbo_v2',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        speed: 1.0,
      },
    },
    {
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      responseType: 'arraybuffer',
    }
  )
  return Buffer.from(response.data)
}

// ── Fallback TTS using OpenAI (if no ElevenLabs) ──────────────
export async function openAITextToSpeech(
  text: string,
  apiKey: string
): Promise<Buffer> {
  const client = new OpenAI({ apiKey })
  const mp3 = await client.audio.speech.create({
    model: 'tts-1',
    voice: 'alloy',
    input: text,
    speed: 1.0,
  })
  return Buffer.from(await mp3.arrayBuffer())
}

// ── Call summarizer ────────────────────────────────────────────
export async function summarizeCall(
  transcript: string,
  apiKey: string
): Promise<string> {
  const client = new OpenAI({ apiKey })

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'Summarize this customer service call in 2-3 sentences. Include: main issue, resolution, and any follow-up needed.',
      },
      { role: 'user', content: transcript },
    ],
    max_tokens: 200,
  })

  return response.choices[0].message.content || ''
}
