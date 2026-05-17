// src/app/dashboard/settings/page.tsx
'use client'

import { useCallback, useEffect, useState } from 'react'

export default function SettingsPage() {
  const [saved, setSaved] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [loadingAi, setLoadingAi] = useState(true)
  const [aiError, setAiError] = useState('')

  const loadAi = useCallback(async () => {
    setLoadingAi(true)
    setAiError('')
    try {
      const res = await fetch('/api/tenants/settings?slug=hiloo')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load')
      setSystemPrompt(data.systemPrompt || '')
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Failed to load settings')
    } finally {
      setLoadingAi(false)
    }
  }, [])

  useEffect(() => {
    loadAi()
  }, [loadAi])

  const save = (section: string) => {
    setSaved(section)
    setTimeout(() => setSaved(''), 2000)
  }

  const saveAi = async () => {
    setAiError('')
    try {
      const res = await fetch('/api/tenants/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: 'hiloo', systemPrompt }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      save('ai')
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Save failed')
    }
  }

  const Section = ({
    title, desc, children, id, onSave,
  }: {
    title: string
    desc: string
    children: React.ReactNode
    id: string
    onSave?: () => void
  }) => (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-display font-semibold text-white text-lg">{title}</h2>
          <p className="text-muted text-sm mt-0.5">{desc}</p>
        </div>
        <button
          type="button"
          onClick={() => (onSave ? onSave() : save(id))}
          className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
            saved === id
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-brand-500/15 text-brand-400 border border-brand-500/25 hover:bg-brand-500/25'
          }`}
        >
          {saved === id ? '✓ Saved' : 'Save'}
        </button>
      </div>
      {children}
    </div>
  )

  const Field = ({ label, type = 'text', placeholder, defaultValue = '', mono = false }: {
    label: string; type?: string; placeholder?: string; defaultValue?: string; mono?: boolean
  }) => (
    <div>
      <label className="block text-xs text-muted uppercase tracking-wider mb-2">{label}</label>
      <input
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className={`w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors ${mono ? 'font-mono text-sm' : ''}`}
      />
    </div>
  )

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white mb-1">Settings</h1>
        <p className="text-muted text-sm">Configure your workspace, integrations, and AI</p>
      </div>

      <div className="space-y-6">
        <Section id="workspace" title="Workspace" desc="Your company identity and workspace URL">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Company Name" defaultValue="Hiloo" />
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">Workspace URL</label>
              <div className="flex">
                <div className="bg-surface-3 border border-subtle rounded-l-xl px-3 py-3 text-muted text-sm">dialai.app/</div>
                <input defaultValue="hiloo" className="flex-1 bg-surface-2 border border-l-0 border-subtle rounded-r-xl px-3 py-3 text-white font-mono text-sm focus:outline-none focus:border-brand-500 transition-colors" />
              </div>
            </div>
          </div>
        </Section>

        <Section id="twilio" title="Twilio" desc="Phone number and call routing credentials">
          <div className="space-y-4">
            <Field label="Account SID" placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" mono />
            <Field label="Auth Token" type="password" placeholder="••••••••••••••••" mono />
            <Field label="Phone Number" placeholder="+65 6300 1234" />
          </div>
          <a href="https://console.twilio.com" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs text-brand-400 hover:text-brand-300 transition-colors mt-4">
            Open Twilio Console ↗
          </a>
        </Section>

        <Section
          id="ai"
          title="AI Configuration"
          desc="Default AI personality for all calls (per-call script is set when dialing)"
          onSave={saveAi}
        >
          <div className="space-y-4">
            {loadingAi ? (
              <p className="text-sm text-muted">Loading from MongoDB…</p>
            ) : (
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">
                  System Prompt (workspace default)
                </label>
                <textarea
                  rows={8}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="You are a professional customer service AI for Hiloo..."
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-500 transition-colors font-mono text-sm resize-none leading-relaxed"
                />
                <p className="text-xs text-muted mt-2">
                  Saved to your Hiloo tenant in MongoDB. Use the dial modal Call script field for one-off instructions per call.
                </p>
              </div>
            )}
            {aiError && <p className="text-sm text-red-400">{aiError}</p>}
          </div>
        </Section>

        <Section id="elevenlabs" title="ElevenLabs (Optional)" desc="High-quality voice synthesis">
          <div className="space-y-4">
            <Field label="API Key" type="password" placeholder="••••••••••••••••" mono />
            <Field label="Voice ID" placeholder="21m00Tcm4TlvDq8ikWAM" mono />
          </div>
          <p className="text-xs text-muted mt-3">
            If not set, OpenAI TTS will be used as fallback.
          </p>
        </Section>

        <div className="glass rounded-2xl p-6 border-red-500/20">
          <h2 className="font-display font-semibold text-white text-lg mb-1">Danger Zone</h2>
          <p className="text-muted text-sm mb-4">These actions are permanent and cannot be undone.</p>
          <button type="button" className="text-sm text-red-400 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-5 py-2.5 rounded-xl transition-all">
            Delete Workspace
          </button>
        </div>
      </div>
    </div>
  )
}
