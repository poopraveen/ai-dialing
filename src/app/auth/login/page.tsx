'use client'
import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const welcome = params.get('welcome')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (email && password) router.push('/dashboard')
      else setError('Please enter your credentials')
    } catch { setError('Invalid credentials') }
    finally { setLoading(false) }
  }

  return (
    <div className="relative w-full max-w-sm">
      <div className="flex items-center justify-center gap-3 mb-10">
        <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center">
          <span className="text-white font-display font-bold text-lg">D</span>
        </div>
        <span className="font-display font-bold text-2xl text-white">DialAI</span>
      </div>
      {welcome && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6 text-center">
          <div className="text-green-400 font-medium">🎉 Workspace created!</div>
          <div className="text-sm text-muted mt-1">Sign in to start making AI calls</div>
        </div>
      )}
      <div className="glass rounded-3xl p-8">
        <h1 className="font-display font-bold text-2xl text-white mb-1">Welcome back</h1>
        <p className="text-muted text-sm mb-8">Sign in to your workspace</p>
        <form onSubmit={login} className="space-y-4">
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-2">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="praveen@hiloo.com" required
              className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"/>
          </div>
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-2">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required
              className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors"/>
          </div>
          {error && <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-60 text-white font-display font-bold py-3.5 rounded-xl transition-all mt-2">
            {loading ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Signing in...</span> : 'Sign In →'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <span className="text-muted text-sm">No account? </span>
          <Link href="/onboarding" className="text-brand-400 hover:text-brand-300 transition-colors text-sm font-medium">Onboard your company →</Link>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand-600/10 rounded-full blur-[100px]"/>
      <Suspense fallback={<div className="text-white">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
