// src/app/page.tsx
import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-surface overflow-hidden relative">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      {/* Radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-brand-600/10 rounded-full blur-[120px]" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-display font-bold">D</span>
          </div>
          <span className="font-display font-bold text-xl text-white">DialAI</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/login" className="text-sm text-muted hover:text-white transition-colors">
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="text-sm bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Start Free Trial
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-8 pt-24 pb-32 text-center">
        <div className="inline-flex items-center gap-2 bg-surface-2 border border-subtle rounded-full px-4 py-2 mb-8">
          <span className="w-2 h-2 bg-green-400 rounded-full call-active" />
          <span className="text-xs text-muted font-mono">Multi-tenant AI Voice Platform</span>
        </div>

        <h1 className="font-display font-bold text-7xl text-white leading-[1.05] mb-6 max-w-5xl mx-auto">
          AI that dials your
          <br />
          <span className="gradient-text">customers for you</span>
        </h1>

        <p className="text-xl text-muted max-w-2xl mx-auto mb-12 leading-relaxed">
          Deploy intelligent voice agents for outbound campaigns, 
          customer support, and sales — across unlimited tenants.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link
            href="/onboarding"
            className="bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold px-8 py-4 rounded-xl text-lg transition-all hover:scale-105 hover:shadow-[0_0_40px_rgba(99,102,241,0.4)]"
          >
            Onboard Your Team →
          </Link>
          <Link
            href="/auth/login"
            className="glass text-white font-display font-semibold px-8 py-4 rounded-xl text-lg transition-all hover:bg-surface-2"
          >
            View Dashboard
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto mt-24">
          {[
            { value: '< 500ms', label: 'Response latency' },
            { value: '∞', label: 'Concurrent tenants' },
            { value: '99.9%', label: 'Uptime SLA' },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-2xl p-6">
              <div className="font-display font-bold text-3xl text-white mb-1">{stat.value}</div>
              <div className="text-sm text-muted">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-8 pb-32">
        <div className="grid grid-cols-3 gap-6">
          {[
            {
              icon: '🏢',
              title: 'Multi-tenant Architecture',
              desc: 'Each company gets isolated data, credentials, and AI configuration. Full white-label support.',
            },
            {
              icon: '🤖',
              title: 'AI Voice Engine',
              desc: 'Deepgram STT + GPT-4 + ElevenLabs TTS pipeline with < 500ms response time.',
            },
            {
              icon: '📊',
              title: 'Campaign Management',
              desc: 'Bulk upload contacts, schedule campaigns, track call outcomes and transcripts.',
            },
            {
              icon: '🔑',
              title: 'BYOK — Bring Your Own Keys',
              desc: 'Each tenant brings their Twilio, OpenAI and ElevenLabs credentials. Full control.',
            },
            {
              icon: '📞',
              title: 'Live Call Monitor',
              desc: 'Watch calls happen in real-time. Intervene, listen, or barge-in when needed.',
            },
            {
              icon: '🔗',
              title: 'Webhook & API',
              desc: 'REST API + webhooks for CRM integrations. Per-tenant API keys included.',
            },
          ].map((f) => (
            <div key={f.title} className="glass rounded-2xl p-6 hover:border-brand-500/30 transition-colors group">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="font-display font-semibold text-white text-lg mb-2 group-hover:text-brand-400 transition-colors">
                {f.title}
              </h3>
              <p className="text-muted text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
