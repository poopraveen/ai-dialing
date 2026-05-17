// src/components/onboarding/StepPlan.tsx
'use client'

import type { OnboardingData, Plan } from '@/types'

const PLANS: { id: Plan; name: string; price: string; minutes: number; features: string[] }[] = [
  {
    id: 'STARTER',
    name: 'Starter',
    price: '$49',
    minutes: 1000,
    features: [
      '1,000 call minutes/month',
      '5 team members',
      '3 active campaigns',
      'Basic analytics',
      'Email support',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: '$149',
    minutes: 5000,
    features: [
      '5,000 call minutes/month',
      'Unlimited team members',
      'Unlimited campaigns',
      'Advanced analytics',
      'Priority support',
      'Custom AI voice',
      'Webhook integrations',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: 'Custom',
    minutes: 999999,
    features: [
      'Unlimited call minutes',
      'Dedicated infrastructure',
      'Custom LLM fine-tuning',
      'White-label options',
      'SLA guarantee',
      '24/7 dedicated support',
      'On-premise deployment',
    ],
  },
]

interface Props {
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
  onBack: () => void
  onSubmit: () => void
  loading: boolean
  error: string
}

export default function StepPlan({ data, onChange, onBack, onSubmit, loading, error }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-3xl text-white mb-2">
          Choose your plan
        </h2>
        <p className="text-muted">Start free for 14 days. No credit card required.</p>
      </div>

      <div className="space-y-3">
        {PLANS.map((plan) => (
          <button
            key={plan.id}
            onClick={() => onChange({ plan: plan.id })}
            className={`w-full p-5 rounded-xl border text-left transition-all ${
              data.plan === plan.id
                ? 'bg-brand-500/10 border-brand-500'
                : 'bg-surface-2 border-subtle hover:border-brand-500/30'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                  data.plan === plan.id ? 'border-brand-500' : 'border-surface-4'
                }`}>
                  {data.plan === plan.id && (
                    <div className="w-2 h-2 bg-brand-500 rounded-full" />
                  )}
                </div>
                <div>
                  <div className="font-display font-bold text-white text-lg">{plan.name}</div>
                  {plan.id === 'PRO' && (
                    <span className="text-xs bg-brand-500 text-white px-2 py-0.5 rounded-full ml-1">
                      Popular
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold text-white text-2xl">{plan.price}</div>
                {plan.id !== 'ENTERPRISE' && (
                  <div className="text-xs text-muted">/month</div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {plan.features.map((f) => (
                <div key={f} className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="text-brand-400">✓</span> {f}
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 glass hover:bg-surface-2 text-white font-medium py-4 rounded-xl transition-all">
          ← Back
        </button>
        <button
          onClick={onSubmit}
          disabled={loading}
          className="flex-[2] bg-brand-500 hover:bg-brand-400 disabled:opacity-60 text-white font-display font-semibold py-4 rounded-xl transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.3)]"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Creating your workspace...
            </span>
          ) : (
            '🚀 Launch Workspace'
          )}
        </button>
      </div>
    </div>
  )
}
