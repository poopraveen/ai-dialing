export type TranscriptLine = { role: 'ai' | 'customer'; text: string }

export function parseTranscript(transcript: string): TranscriptLine[] {
  return transcript
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('AI:'))
        return { role: 'ai' as const, text: line.replace(/^AI:\s*/i, '').trim() }
      if (line.startsWith('Customer:'))
        return { role: 'customer' as const, text: line.replace(/^Customer:\s*/i, '').trim() }
      return { role: 'customer' as const, text: line }
    })
}

export function stopSimulatedVoice() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

export function speakText(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      resolve()
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.92
    utterance.pitch = 1
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}

/** Speak AI lines from transcript with short pauses between turns. */
export async function playSimulatedCallAudio(
  lines: TranscriptLine[],
  onLine?: (index: number, line: TranscriptLine) => void,
  signal?: AbortSignal
): Promise<void> {
  for (let i = 0; i < lines.length; i++) {
    if (signal?.aborted) break
    const line = lines[i]
    onLine?.(i, line)
    if (line.role === 'ai' && line.text) {
      stopSimulatedVoice()
      await speakText(line.text)
    } else if (line.role === 'customer') {
      // Pause while "customer speaks"
      await new Promise((r) => setTimeout(r, 1200))
    }
    if (signal?.aborted) break
  }
}
