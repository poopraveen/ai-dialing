// src/components/onboarding/StepCompany.tsx
'use client'

import { useEffect } from 'react'
import type { OnboardingData } from '@/types'

const INDUSTRIES = [
  'E-Commerce', 'Healthcare', 'Finance', 'Insurance', 'Real Estate',
  'Education', 'Hospitality', 'Logistics', 'SaaS', 'Other',
]

interface Props {
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
  onNext: () => void
}

export default function StepCompany({ data, onChange, onNext }: Props) {
  // Auto-generate slug from company name
  useEffect(() => {
    const slug = data.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    onChange({ companySlug: slug })
  }, [data.companyName]) // eslint-disable-line

  const valid = data.companyName.length >= 2 && data.industry

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-3xl text-white mb-2">
          Tell us about your company
        </h2>
        <p className="text-muted">This sets up your isolated workspace on DialAI.</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Company Name *
          </label>
          <input
            type="text"
            value={data.companyName}
            onChange={(e) => onChange({ companyName: e.target.value })}
            placeholder="Acme Corporation"
            className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Workspace URL
          </label>
          <div className="flex items-center gap-0">
            <div className="bg-surface-3 border border-subtle rounded-l-xl px-4 py-3 text-muted text-sm whitespace-nowrap">
              dialai.app/
            </div>
            <input
              type="text"
              value={data.companySlug}
              onChange={(e) => onChange({ companySlug: e.target.value })}
              placeholder="acme"
              className="flex-1 bg-surface-2 border border-l-0 border-subtle rounded-r-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-white/80 mb-2">
            Industry *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {INDUSTRIES.map((industry) => (
              <button
                key={industry}
                onClick={() => onChange({ industry })}
                className={`text-left px-4 py-3 rounded-xl text-sm border transition-all ${
                  data.industry === industry
                    ? 'bg-brand-500/20 border-brand-500 text-brand-300'
                    : 'bg-surface-2 border-subtle text-muted hover:border-brand-500/30 hover:text-white'
                }`}
              >
                {industry}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={onNext}
        disabled={!valid}
        className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-semibold py-4 rounded-xl transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.3)]"
      >
        Continue →
      </button>
    </div>
  )
}
