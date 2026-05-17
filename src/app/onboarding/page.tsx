// src/app/onboarding/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import StepCompany from '@/components/onboarding/StepCompany'
import StepAccount from '@/components/onboarding/StepAccount'
import StepTwilio from '@/components/onboarding/StepTwilio'
import StepAI from '@/components/onboarding/StepAI'
import StepPlan from '@/components/onboarding/StepPlan'
import type { OnboardingData } from '@/types'

const STEPS = [
  { id: 1, label: 'Company',  icon: '🏢' },
  { id: 2, label: 'Account',  icon: '👤' },
  { id: 3, label: 'Twilio',   icon: '📞' },
  { id: 4, label: 'AI Setup', icon: '🤖' },
  { id: 5, label: 'Plan',     icon: '🚀' },
]

const defaultData: OnboardingData = {
  companyName: '', companySlug: '', industry: '',
  ownerName: '', ownerEmail: '', password: '',
  twilioSid: '', twilioToken: '', twilioPhone: '',
  openaiKey: '', systemPrompt: '', aiVoice: 'alloy',
  plan: 'STARTER',
}

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [data, setData] = useState<OnboardingData>(defaultData)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const update = (patch: Partial<OnboardingData>) =>
    setData((d) => ({ ...d, ...patch }))

  const next = () => setStep((s) => Math.min(s + 1, 5))
  const prev = () => setStep((s) => Math.max(s - 1, 1))

  const submit = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/tenants/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to create account')
      router.push('/auth/login?welcome=1')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const progress = ((step - 1) / (STEPS.length - 1)) * 100

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Left sidebar */}
      <div className="w-80 bg-surface-1 border-r border-subtle p-8 flex flex-col">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-display font-bold">D</span>
          </div>
          <span className="font-display font-bold text-xl text-white">DialAI</span>
        </div>

        <div className="space-y-2">
          {STEPS.map((s) => {
            const done = step > s.id
            const active = step === s.id
            return (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl transition-all"
                style={{ background: active ? 'rgba(99,102,241,0.1)' : 'transparent' }}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg transition-all
                  ${done ? 'bg-brand-500' : active ? 'bg-brand-500/20 border border-brand-500/50' : 'bg-surface-3'}`}>
                  {done ? '✓' : s.icon}
                </div>
                <div>
                  <div className={`text-sm font-medium transition-colors ${active ? 'text-white' : done ? 'text-brand-400' : 'text-muted'}`}>
                    {s.label}
                  </div>
                  <div className="text-xs text-muted">Step {s.id} of {STEPS.length}</div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Progress bar */}
        <div className="mt-auto">
          <div className="flex justify-between text-xs text-muted mb-2">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="w-full max-w-xl">
          {/* Step heading */}
          <div className="mb-8 animate-slide-up">
            <div className="text-xs font-mono text-brand-400 uppercase tracking-widest mb-2">
              Step {step} of {STEPS.length}
            </div>
          </div>

          {/* Step content */}
          <div className="animate-fade-in" key={step}>
            {step === 1 && <StepCompany data={data} onChange={update} onNext={next} />}
            {step === 2 && <StepAccount data={data} onChange={update} onNext={next} onBack={prev} />}
            {step === 3 && <StepTwilio data={data} onChange={update} onNext={next} onBack={prev} />}
            {step === 4 && <StepAI data={data} onChange={update} onNext={next} onBack={prev} />}
            {step === 5 && (
              <StepPlan
                data={data}
                onChange={update}
                onBack={prev}
                onSubmit={submit}
                loading={loading}
                error={error}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
