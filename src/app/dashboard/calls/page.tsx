// src/app/dashboard/calls/page.tsx
'use client'

import { useState } from 'react'
import DialModal from '@/components/calls/DialModal'
import type { Call } from '@/types'

const MOCK_CALLS: Call[] = [
  {
    id: '1', callSid: 'CA001', direction: 'OUTBOUND', status: 'COMPLETED',
    fromNumber: '+6563001234', toNumber: '+6591234567', duration: 183,
    summary: 'Customer asked about order status. Resolved successfully.',
    tenantId: 't1', createdAt: new Date(Date.now() - 300000).toISOString(),
    startedAt: new Date(Date.now() - 300000).toISOString(),
    endedAt: new Date(Date.now() - 117000).toISOString(),
  },
  {
    id: '2', callSid: 'CA002', direction: 'OUTBOUND', status: 'IN_PROGRESS',
    fromNumber: '+6563001234', toNumber: '+6598765432', duration: undefined,
    tenantId: 't1', createdAt: new Date(Date.now() - 60000).toISOString(),
    startedAt: new Date(Date.now() - 60000).toISOString(),
  },
  {
    id: '3', callSid: 'CA003', direction: 'OUTBOUND', status: 'NO_ANSWER',
    fromNumber: '+6563001234', toNumber: '+6587654321', duration: 0,
    tenantId: 't1', createdAt: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: '4', callSid: 'CA004', direction: 'INBOUND', status: 'COMPLETED',
    fromNumber: '+6576543210', toNumber: '+6563001234', duration: 267,
    summary: 'Customer requested refund for order #8821. Initiated refund process.',
    tenantId: 't1', createdAt: new Date(Date.now() - 900000).toISOString(),
  },
  {
    id: '5', callSid: 'CA005', direction: 'OUTBOUND', status: 'FAILED',
    fromNumber: '+6563001234', toNumber: '+6565432109', duration: 0,
    tenantId: 't1', createdAt: new Date(Date.now() - 1200000).toISOString(),
  },
]

const STATUS_STYLE: Record<string, string> = {
  COMPLETED: 'text-green-400 bg-green-400/10 border-green-400/20',
  IN_PROGRESS: 'text-brand-400 bg-brand-400/10 border-brand-400/20',
  NO_ANSWER: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  FAILED: 'text-red-400 bg-red-400/10 border-red-400/20',
  QUEUED: 'text-muted bg-surface-3 border-subtle',
  RINGING: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
}

function formatDuration(s?: number) {
  if (!s) return '—'
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function timeAgo(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000
  if (d < 60) return `${Math.round(d)}s ago`
  if (d < 3600) return `${Math.round(d / 60)}m ago`
  return `${Math.round(d / 3600)}h ago`
}

export default function CallsPage() {
  const [showDial, setShowDial] = useState(false)
  const [selected, setSelected] = useState<Call | null>(null)
  const [filter, setFilter] = useState('ALL')

  const filtered = filter === 'ALL' ? MOCK_CALLS : MOCK_CALLS.filter((c) => c.status === filter)

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-white mb-1">Calls</h1>
          <p className="text-muted text-sm">Manage and monitor all AI voice calls</p>
        </div>
        <button
          onClick={() => setShowDial(true)}
          className="flex items-center gap-2 bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold px-6 py-3 rounded-xl transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.3)]"
        >
          <span className="text-lg">📞</span> New AI Call
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {['ALL', 'IN_PROGRESS', 'COMPLETED', 'NO_ANSWER', 'FAILED'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === f
                ? 'bg-brand-500 text-white'
                : 'bg-surface-2 text-muted hover:text-white border border-subtle'
            }`}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Calls Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-subtle">
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Direction</th>
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Number</th>
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Status</th>
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Duration</th>
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Time</th>
              <th className="text-left px-6 py-4 text-xs font-medium text-muted uppercase tracking-wider">Summary</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {filtered.map((call) => (
              <tr key={call.id} className="hover:bg-surface-2/40 transition-colors">
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded font-mono ${
                    call.direction === 'OUTBOUND'
                      ? 'bg-brand-500/10 text-brand-400'
                      : 'bg-green-500/10 text-green-400'
                  }`}>
                    {call.direction === 'OUTBOUND' ? '↗ OUT' : '↙ IN'}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-sm text-white">
                  {call.direction === 'OUTBOUND' ? call.toNumber : call.fromNumber}
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${STATUS_STYLE[call.status]}`}>
                    {call.status === 'IN_PROGRESS' && <span className="inline-block w-1.5 h-1.5 bg-brand-400 rounded-full mr-1.5 call-active" />}
                    {call.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-muted font-mono">
                  {formatDuration(call.duration)}
                </td>
                <td className="px-6 py-4 text-sm text-muted">
                  {timeAgo(call.createdAt)}
                </td>
                <td className="px-6 py-4 text-sm text-muted max-w-xs truncate">
                  {call.summary || '—'}
                </td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => setSelected(call)}
                    className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
                  >
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Dial Modal */}
      {showDial && <DialModal onClose={() => setShowDial(false)} />}

      {/* Call Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="w-96 bg-surface-1 border-l border-subtle p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-bold text-white text-xl">Call Details</h2>
              <button onClick={() => setSelected(null)} className="text-muted hover:text-white transition-colors text-xl">×</button>
            </div>

            <div className="space-y-4">
              {[
                { label: 'Call SID', value: selected.callSid, mono: true },
                { label: 'Direction', value: selected.direction },
                { label: 'Status', value: selected.status },
                { label: 'To', value: selected.toNumber, mono: true },
                { label: 'From', value: selected.fromNumber, mono: true },
                { label: 'Duration', value: formatDuration(selected.duration) },
                { label: 'Started', value: selected.startedAt ? new Date(selected.startedAt).toLocaleString() : '—' },
              ].map((row) => (
                <div key={row.label} className="flex justify-between py-3 border-b border-subtle">
                  <span className="text-xs text-muted uppercase tracking-wider">{row.label}</span>
                  <span className={`text-sm text-white ${row.mono ? 'font-mono' : ''}`}>{row.value || '—'}</span>
                </div>
              ))}

              {selected.summary && (
                <div className="bg-surface-2 rounded-xl p-4 mt-4">
                  <div className="text-xs text-muted uppercase tracking-wider mb-2">AI Summary</div>
                  <p className="text-sm text-white/80 leading-relaxed">{selected.summary}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
