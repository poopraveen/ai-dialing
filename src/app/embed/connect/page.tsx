'use client'

import { useState } from 'react'
import { requestEmbedCall } from './actions'

export default function EmbedConnectPage() {
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setMessage('')
    const res = await requestEmbedCall({
      phone: phone.trim(),
      name: name.trim() || undefined,
      tenantSlug: 'hiloo',
    })
    if (res.ok) {
      setStatus('ok')
      setMessage(res.message)
    } else {
      setStatus('error')
      setMessage(res.error)
    }
  }

  return (
    <div className="min-h-screen bg-[#0f0f12] text-white p-6 flex items-center justify-center">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-[#16161c] p-6 shadow-xl"
      >
        <div>
          <h1 className="font-semibold text-lg">Talk to our AI</h1>
          <p className="text-sm text-white/50 mt-1">
            Enter your number and we will call you.
          </p>
        </div>
        <div>
          <label className="block text-xs text-white/50 mb-1.5">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91..."
            required
            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs text-white/50 mb-1.5">Name (optional)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 py-3 font-semibold transition-colors"
        >
          {status === 'loading' ? 'Connecting…' : 'Connect'}
        </button>
        {message && (
          <p
            className={`text-sm ${status === 'error' ? 'text-red-400' : 'text-green-400'}`}
          >
            {message}
          </p>
        )}
        <p className="text-xs text-white/40">
          Trial accounts: press any key when you answer the call.
        </p>
      </form>
    </div>
  )
}
