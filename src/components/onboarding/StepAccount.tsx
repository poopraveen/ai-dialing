// src/components/onboarding/StepAccount.tsx
'use client'

import { useState } from 'react'
import type { OnboardingData } from '@/types'

interface Props {
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
}

export default function StepAccount({ data, onChange, onNext, onBack }: Props) {
  const [showPw, setShowPw] = useState(false)

  const valid =
    data.ownerName.length >= 2 &&
    data.ownerEmail.includes('@') &&
    data.password.length >= 8

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-3xl text-white mb-2">
          Create your owner account
        </h2>
        <p className="text-muted">You'll manage all settings and billing for your workspace.</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">Full Name *</label>
          <input
            type="text"
            value={data.ownerName}
            onChange={(e) => onChange({ ownerName: e.target.value })}
            placeholder="John Smith"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">Email Address *</label>
          <input
            type="email"
            value={data.ownerEmail}
            onChange={(e) => onChange({ ownerEmail: e.target.value })}
            placeholder="john@acme.com"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">Password *</label>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              value={data.password}
              onChange={(e) => onChange({ password: e.target.value })}
              placeholder="Min 8 characters"
              className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 pr-12 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors text-sm"
            >
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>

          {/* Password strength */}
          {data.password.length > 0 && (
            <div className="mt-2 flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full transition-all"
                  style={{
                    background:
                      data.password.length > i * 3
                        ? data.password.length >= 12
                          ? '#22c55e'
                          : data.password.length >= 8
                          ? '#f59e0b'
                          : '#ef4444'
                        : 'rgba(255,255,255,0.1)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 glass hover:bg-surface-2 text-white font-medium py-4 rounded-xl transition-all"
        >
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
    </div>
  )
}
