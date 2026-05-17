// src/components/onboarding/StepTwilio.tsx
'use client'

import type { OnboardingData } from '@/types'

interface Props {
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
}

export default function StepTwilio({ data, onChange, onNext, onBack }: Props) {
  const valid = data.twilioSid && data.twilioToken && data.twilioPhone

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-3xl text-white mb-2">
          Connect Twilio
        </h2>
        <p className="text-muted">
          Twilio powers your phone calls. Each tenant uses their own credentials.
        </p>
      </div>

      <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-4 flex gap-3">
        <span className="text-xl">💡</span>
        <div className="text-sm text-brand-300">
          Get your credentials at{' '}
          <a href="https://console.twilio.com" target="_blank" rel="noopener noreferrer"
            className="underline hover:text-white">
            console.twilio.com
          </a>
          . New accounts get $15 free credit.
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Account SID *
          </label>
          <input
            type="text"
            value={data.twilioSid}
            onChange={(e) => onChange({ twilioSid: e.target.value })}
            placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors font-mono text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Auth Token *
          </label>
          <input
            type="password"
            value={data.twilioToken}
            onChange={(e) => onChange({ twilioToken: e.target.value })}
            placeholder="Your auth token"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors font-mono text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Twilio Phone Number *
          </label>
          <input
            type="text"
            value={data.twilioPhone}
            onChange={(e) => onChange({ twilioPhone: e.target.value })}
            placeholder="+1 (555) 000-0000"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"
          />
          <p className="text-xs text-muted mt-1">Must be a Twilio number in your account</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 glass hover:bg-surface-2 text-white font-medium py-4 rounded-xl transition-all">
          ← Back
        </button>
        <button
          onClick={onNext}
          disabled={!valid}
          className="flex-[2] bg-brand-500 hover:bg-brand-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-semibold py-4 rounded-xl transition-all"
        >
          Continue →
        </button>
      </div>

      <button onClick={onNext} className="w-full text-center text-sm text-muted hover:text-white transition-colors">
        Skip for now — add Twilio later
      </button>
    </div>
  )
}
