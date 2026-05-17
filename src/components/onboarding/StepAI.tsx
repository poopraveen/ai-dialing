// src/components/onboarding/StepAI.tsx
'use client'

import type { OnboardingData } from '@/types'

const DEFAULT_PROMPT = `You are a professional customer service AI agent. 
- Be friendly, concise, and helpful
- Keep responses under 2 sentences for phone calls  
- Handle: order status, refunds, account issues, general queries
- If you cannot resolve, say: "Let me connect you to a human agent"
- Never make up information`

const VOICE_OPTIONS = [
  { id: 'alloy', label: 'Alloy', desc: 'Neutral, professional' },
  { id: 'echo', label: 'Echo', desc: 'Warm, conversational' },
  { id: 'fable', label: 'Fable', desc: 'British, authoritative' },
  { id: 'onyx', label: 'Onyx', desc: 'Deep, confident' },
  { id: 'nova', label: 'Nova', desc: 'Energetic, friendly' },
  { id: 'shimmer', label: 'Shimmer', desc: 'Soft, empathetic' },
]

interface Props {
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
}

export default function StepAI({ data, onChange, onNext, onBack }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-3xl text-white mb-2">
          Configure your AI
        </h2>
        <p className="text-muted">Customize how your AI voice agent thinks and sounds.</p>
      </div>

      <div className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            OpenAI API Key *
          </label>
          <input
            type="password"
            value={data.openaiKey}
            onChange={(e) => onChange({ openaiKey: e.target.value })}
            placeholder="sk-..."
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors font-mono text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            AI Voice *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {VOICE_OPTIONS.map((v) => (
              <button
                key={v.id}
                onClick={() => onChange({ aiVoice: v.id })}
                className={`p-3 rounded-xl border text-left transition-all ${
                  data.aiVoice === v.id
                    ? 'bg-brand-500/20 border-brand-500 text-brand-300'
                    : 'bg-surface-2 border-subtle text-muted hover:border-brand-500/30'
                }`}
              >
                <div className="font-medium text-sm">{v.label}</div>
                <div className="text-xs mt-0.5 opacity-70">{v.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-white/80">System Prompt</label>
            <button
              onClick={() => onChange({ systemPrompt: DEFAULT_PROMPT })}
              className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
            >
              Use default
            </button>
          </div>
          <textarea
            value={data.systemPrompt || DEFAULT_PROMPT}
            onChange={(e) => onChange({ systemPrompt: e.target.value })}
            rows={6}
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white/90 placeholder-muted focus:outline-none focus:border-brand-500 transition-colors text-sm resize-none font-mono leading-relaxed"
          />
          <p className="text-xs text-muted mt-1">
            This is what your AI will follow during every call.
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 glass hover:bg-surface-2 text-white font-medium py-4 rounded-xl transition-all">
          ← Back
        </button>
        <button
          onClick={onNext}
          className="flex-[2] bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold py-4 rounded-xl transition-all"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
