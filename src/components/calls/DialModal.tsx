// src/components/calls/DialModal.tsx
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  parseTranscript,
  playSimulatedCallAudio,
  speakText,
  stopSimulatedVoice,
  type TranscriptLine,
} from '@/lib/simulated-call-voice'

interface Props {
  onClose: () => void
  contactId?: string
  campaignId?: string
}

type DialStatus = 'idle' | 'dialing' | 'ringing' | 'connected' | 'error'
const NON_IDLE: DialStatus[] = ['dialing', 'ringing', 'connected']

export default function DialModal({ onClose, contactId, campaignId }: Props) {
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<DialStatus>('idle')
  const [callSid, setCallSid] = useState('')
  const [callId, setCallId] = useState('')
  const [isSimulated, setIsSimulated] = useState(false)
  const [error, setError] = useState('')
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([])
  const [summary, setSummary] = useState('')
  const [activeScript, setActiveScript] = useState('')
  const [activeLineIndex, setActiveLineIndex] = useState(-1)
  const [voiceStatus, setVoiceStatus] = useState<'waiting' | 'speaking' | 'done' | 'unsupported'>('waiting')

  const abortRef = useRef<AbortController | null>(null)

  const endCall = useCallback(() => {
    abortRef.current?.abort()
    stopSimulatedVoice()
    setStatus('idle')
    setTranscriptLines([])
    setSummary('')
    setActiveScript('')
    setActiveLineIndex(-1)
    setVoiceStatus('waiting')
    onClose()
  }, [onClose])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      stopSimulatedVoice()
    }
  }, [])

  // Poll transcript + play browser TTS for simulated calls
  useEffect(() => {
    if (status !== 'connected' || !isSimulated || !callId) return

    const ac = new AbortController()
    abortRef.current = ac

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setVoiceStatus('unsupported')
      return
    }

    const run = async () => {
      setVoiceStatus('waiting')
      setTranscriptLines([{ role: 'ai', text: 'Preparing your AI agent...' }])

      // Poll until server finishes OpenAI transcript
      let lines: TranscriptLine[] = []
      for (let attempt = 0; attempt < 40 && !ac.signal.aborted; attempt++) {
        const res = await fetch(`/api/calls/${callId}`)
        if (!res.ok) break
        const data = await res.json()
        if (data.transcript?.trim()) {
          lines = parseTranscript(data.transcript)
          setTranscriptLines(lines)
          break
        }
        if (data.status === 'COMPLETED' && !data.transcript) break
        await new Promise((r) => setTimeout(r, 1500))
      }

      if (ac.signal.aborted) return

      if (lines.length === 0) {
        lines = [
          { role: 'ai', text: 'Hello! How can I help you today?' },
          { role: 'customer', text: 'I had a question about my order.' },
          {
            role: 'ai',
            text: "I'd be happy to help. Your order is being processed and should arrive soon.",
          },
        ]
        setTranscriptLines(lines)
      }

      setVoiceStatus('speaking')
      await playSimulatedCallAudio(
        lines,
        (index, line) => {
          setActiveLineIndex(index)
          if (line.role === 'ai') setVoiceStatus('speaking')
        },
        ac.signal
      )

      if (!ac.signal.aborted) {
        setVoiceStatus('done')
        setActiveLineIndex(-1)
      }
    }

    run().catch(() => setVoiceStatus('unsupported'))

    return () => {
      ac.abort()
      stopSimulatedVoice()
    }
  }, [status, isSimulated, callId, name])

  // Poll MongoDB transcript for real Twilio calls (updates after each speech turn)
  useEffect(() => {
    if (status !== 'connected' || isSimulated || !callId) return

    const ac = new AbortController()
    abortRef.current = ac
    setVoiceStatus('waiting')

    const poll = async () => {
      for (let i = 0; i < 120 && !ac.signal.aborted; i++) {
        try {
          const res = await fetch(`/api/calls/${callId}`, { signal: ac.signal })
          if (!res.ok) break
          const data = await res.json()

          if (data.transcript?.trim()) {
            setTranscriptLines(parseTranscript(data.transcript))
            setVoiceStatus('done')
          }
          if (data.summary?.trim()) setSummary(data.summary)
          if (data.aiContext?.trim()) setActiveScript(data.aiContext)

          if (data.status === 'COMPLETED' || data.status === 'FAILED') {
            if (data.transcript?.trim()) setTranscriptLines(parseTranscript(data.transcript))
            if (data.summary?.trim()) setSummary(data.summary)
            break
          }
        } catch {
          if (ac.signal.aborted) break
        }
        await new Promise((r) => setTimeout(r, 2000))
      }
    }

    poll()
    return () => ac.abort()
  }, [status, isSimulated, callId])

  const dial = async () => {
    if (!phone.trim()) return
    setStatus('dialing')
    setError('')
    setTranscriptLines([])
    setSummary('')
    setActiveScript('')
    setActiveLineIndex(-1)
    setVoiceStatus('waiting')

    try {
      const res = await fetch('/api/calls/dial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          name,
          note,
          contactId,
          campaignId,
          tenantSlug: 'hiloo',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to initiate call')

      const sid = data.callSid as string
      const simulated = String(sid).startsWith('SIM_')
      setCallSid(sid)
      setCallId(data.callId || '')
      setIsSimulated(simulated)
      if (note.trim()) setActiveScript(note.trim())

      // Unlock browser TTS during the click gesture (Chrome blocks delayed speech otherwise)
      if (simulated && typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
        const prime = new SpeechSynthesisUtterance(' ')
        prime.volume = 0
        window.speechSynthesis.speak(prime)
      }

      if (simulated) {
        setStatus('connected')
      } else {
        setStatus('ringing')
        setTimeout(() => setStatus('connected'), 2000)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to connect')
      setStatus('error')
    }
  }

  const DIAL_PAD = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['*', '0', '#'],
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={endCall} />

      <div className="relative w-full sm:max-w-md bg-surface-1 border border-subtle sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col max-h-[100dvh] sm:max-h-[min(90dvh,720px)]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-subtle shrink-0">
          <h2 className="font-display font-bold text-white text-lg sm:text-xl">
            {status === 'idle' && 'New AI Call'}
            {status === 'dialing' && 'Connecting...'}
            {status === 'ringing' && 'Ringing...'}
            {status === 'connected' && 'AI Call Active'}
            {status === 'error' && 'Call Failed'}
          </h2>
          <button
            onClick={endCall}
            className="text-muted hover:text-white transition-colors text-2xl w-8 h-8 flex items-center justify-center shrink-0"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 min-h-0">
          {status === 'idle' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+65 9123 4567"
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-2.5 text-white text-lg sm:text-xl font-mono placeholder-muted focus:outline-none focus:border-brand-500 transition-colors text-center tracking-widest"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {DIAL_PAD.flat().map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPhone((p) => p + key)}
                    className="bg-surface-2 hover:bg-surface-3 border border-subtle text-white font-display font-bold text-lg sm:text-xl py-2.5 sm:py-3 rounded-xl transition-all active:scale-95"
                  >
                    {key}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Optional"
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-2 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                  Call script (custom AI instructions)
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. You are calling about order #8821. Ask if delivery arrived. Offer 10% discount if unhappy."
                  rows={2}
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-2 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors text-sm resize-none"
                />
              </div>

              <p className="text-xs text-muted text-center">
                Demo mode: no real phone call. AI voice plays on your speakers after you connect.
              </p>
            </div>
          )}

          {(status === 'dialing' || status === 'ringing' || status === 'connected') && (
            <div className="text-center py-4 sm:py-6">
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-4 sm:mb-6">
                {NON_IDLE.includes(status) && (
                  <>
                    <div
                      className={`absolute inset-0 rounded-full border-2 border-brand-500/30 ${status === 'connected' && voiceStatus === 'speaking' ? 'animate-ping' : ''}`}
                    />
                    <div
                      className={`absolute inset-4 rounded-full border-2 border-brand-500/50 ${status === 'connected' && voiceStatus === 'speaking' ? 'animate-ping' : ''}`}
                      style={{ animationDelay: '0.2s' }}
                    />
                  </>
                )}
                <div className="absolute inset-6 sm:inset-8 bg-brand-500/20 border-2 border-brand-500 rounded-full flex items-center justify-center">
                  <span className="text-2xl sm:text-3xl">{status === 'connected' ? '🤖' : '📞'}</span>
                </div>
              </div>

              <div className="font-mono text-white text-lg sm:text-xl mb-1">{phone}</div>
              {name && <div className="text-muted text-sm mb-2">{name}</div>}

              {isSimulated && status === 'connected' && (
                <div className="text-xs text-amber-400/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 mb-3 mx-auto max-w-xs">
                  Simulation — voice on this device only. Your phone is not called. Turn volume up.
                </div>
              )}

              {!isSimulated && status === 'connected' && (
                <div className="text-xs text-brand-400/90 bg-brand-500/10 border border-brand-500/20 rounded-lg px-3 py-2 mb-3 mx-auto max-w-xs">
                  Live call on your phone — transcript updates here as you speak.
                </div>
              )}

              <div className="text-sm text-muted mb-3">
                {status === 'dialing' && 'Initializing AI agent...'}
                {status === 'ringing' && (isSimulated ? 'Starting demo call...' : 'Ringing your phone...')}
                {status === 'connected' && isSimulated && voiceStatus === 'speaking' && '🔊 AI speaking — listen on your speakers'}
                {status === 'connected' && isSimulated && voiceStatus === 'waiting' && 'Loading conversation...'}
                {status === 'connected' && isSimulated && voiceStatus === 'done' && '✓ Demo call finished'}
                {status === 'connected' && isSimulated && voiceStatus === 'unsupported' &&
                  'Voice not supported in this browser — read transcript below'}
                {status === 'connected' && !isSimulated && transcriptLines.length === 0 &&
                  'Waiting for conversation — speak after the AI greeting'}
                {status === 'connected' && !isSimulated && transcriptLines.length > 0 && !summary &&
                  'Transcript updating live…'}
                {status === 'connected' && !isSimulated && summary && 'Call complete — summary ready'}
              </div>

              {callSid && (
                <div className="text-xs font-mono text-muted bg-surface-2 px-3 py-1.5 rounded-lg inline-block mb-4">
                  {callSid}
                </div>
              )}

              {status === 'connected' && activeScript && (
                <div className="text-xs text-left text-brand-300/90 bg-brand-500/10 border border-brand-500/20 rounded-lg px-3 py-2 mb-3">
                  <span className="text-muted uppercase tracking-wider block mb-1">Active script</span>
                  {activeScript}
                </div>
              )}

              {status === 'connected' && (
                <div className="space-y-3 text-left">
                  <div className="bg-surface-2 rounded-xl p-4 max-h-48 overflow-y-auto">
                    <div className="text-xs text-muted uppercase tracking-wider mb-2">Live Transcript</div>
                    <div className="space-y-2 text-sm">
                      {transcriptLines.length === 0 && (
                        <div className="text-muted">
                          {isSimulated ? 'Generating script...' : 'Listening on phone — lines appear after each turn'}
                        </div>
                      )}
                      {transcriptLines.map((line, i) => (
                        <div
                          key={i}
                          className={i === activeLineIndex ? 'ring-1 ring-brand-500/50 rounded-lg p-1 -m-1' : ''}
                        >
                          <span className={line.role === 'ai' ? 'text-brand-400' : 'text-muted'}>
                            {line.role === 'ai' ? 'AI:' : 'Customer:'}
                          </span>{' '}
                          <span className="text-white/80">{line.text}</span>
                        </div>
                      ))}
                      {voiceStatus === 'speaking' && transcriptLines.length > 0 && (
                        <div className="flex items-center gap-2 text-muted pt-1">
                          <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                          Playing audio...
                        </div>
                      )}
                    </div>
                  </div>

                  {summary && (
                    <div className="bg-surface-2 rounded-xl p-4 border border-brand-500/20">
                      <div className="text-xs text-muted uppercase tracking-wider mb-2">AI Summary</div>
                      <p className="text-sm text-white/80 leading-relaxed">{summary}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={endCall}
                    className="w-full bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/25 py-3 rounded-xl font-medium transition-all"
                  >
                    End Call
                  </button>
                </div>
              )}
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-6 sm:py-8">
              <div className="text-5xl mb-4">❌</div>
              <div className="text-white font-display font-bold text-xl mb-2">Call Failed</div>
              <div className="text-muted text-sm mb-6">{error}</div>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold px-6 py-3 rounded-xl transition-all"
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {status === 'idle' && (
          <div className="shrink-0 border-t border-subtle px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-surface-1 flex gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPhone((p) => p.slice(0, -1))}
              className="w-14 sm:w-16 glass hover:bg-surface-2 text-muted hover:text-white py-3 rounded-xl transition-all text-lg"
              aria-label="Backspace"
            >
              ⌫
            </button>
            <button
              type="button"
              onClick={dial}
              disabled={!phone.trim()}
              className="flex-1 bg-green-500 hover:bg-green-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 min-h-[48px]"
            >
              <span className="text-xl" aria-hidden>
                📞
              </span>
              Call Now
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
