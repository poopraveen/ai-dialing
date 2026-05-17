// src/app/dashboard/campaigns/page.tsx
'use client'

import { useState } from 'react'
import type { Campaign } from '@/types'

const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: '1', name: 'Q2 Follow-up Campaign', description: 'Follow up with inactive customers',
    status: 'RUNNING', tenantId: 't1',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    _count: { contacts: 250, calls: 187 },
  },
  {
    id: '2', name: 'New Product Launch', description: 'Inform customers about new insurance product',
    status: 'SCHEDULED', scheduledAt: new Date(Date.now() + 86400000 * 2).toISOString(),
    tenantId: 't1', createdAt: new Date(Date.now() - 86400000).toISOString(),
    _count: { contacts: 500, calls: 0 },
  },
  {
    id: '3', name: 'Renewal Reminder', description: 'Remind customers about policy renewals',
    status: 'COMPLETED', tenantId: 't1',
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    _count: { contacts: 120, calls: 120 },
  },
  {
    id: '4', name: 'Customer Satisfaction Survey', status: 'DRAFT',
    tenantId: 't1', createdAt: new Date(Date.now() - 86400000).toISOString(),
    _count: { contacts: 0, calls: 0 },
  },
]

const STATUS_STYLE: Record<string, string> = {
  RUNNING: 'text-green-400 bg-green-400/10 border-green-400/20',
  SCHEDULED: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  COMPLETED: 'text-muted bg-surface-3 border-subtle',
  DRAFT: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  PAUSED: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
}

const STATUS_ICON: Record<string, string> = {
  RUNNING: '▶',
  SCHEDULED: '⏰',
  COMPLETED: '✓',
  DRAFT: '✎',
  PAUSED: '⏸',
}

export default function CampaignsPage() {
  const [showNew, setShowNew] = useState(false)

  return (
    <div className="p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-white mb-1">Campaigns</h1>
          <p className="text-muted text-sm">Manage AI outbound dialing campaigns</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold px-6 py-3 rounded-xl transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.3)]"
        >
          + New Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {MOCK_CAMPAIGNS.map((c) => {
          const progress = c._count?.contacts ? Math.round((c._count.calls / c._count.contacts) * 100) : 0
          return (
            <div key={c.id} className="glass rounded-2xl p-6 hover:border-brand-500/20 transition-all group">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-display font-semibold text-white text-lg group-hover:text-brand-300 transition-colors">
                      {c.name}
                    </h3>
                    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${STATUS_STYLE[c.status]}`}>
                      {STATUS_ICON[c.status]} {c.status}
                    </span>
                  </div>
                  {c.description && <p className="text-muted text-sm mb-4">{c.description}</p>}

                  <div className="flex items-center gap-6 text-sm">
                    <span className="text-muted">
                      <span className="text-white font-medium">{c._count?.contacts || 0}</span> contacts
                    </span>
                    <span className="text-muted">
                      <span className="text-white font-medium">{c._count?.calls || 0}</span> calls made
                    </span>
                    {c.scheduledAt && (
                      <span className="text-muted">
                        Scheduled: <span className="text-white font-medium">
                          {new Date(c.scheduledAt).toLocaleDateString()}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Progress bar */}
                  {c.status !== 'DRAFT' && c._count?.contacts ? (
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-muted mb-1">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden w-full max-w-xs">
                        <div
                          className="h-full bg-brand-500 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 ml-6">
                  {c.status === 'RUNNING' && (
                    <button className="px-4 py-2 text-sm bg-orange-500/15 text-orange-400 border border-orange-500/20 rounded-xl hover:bg-orange-500/25 transition-all">
                      Pause
                    </button>
                  )}
                  {c.status === 'DRAFT' && (
                    <button className="px-4 py-2 text-sm bg-green-500/15 text-green-400 border border-green-500/20 rounded-xl hover:bg-green-500/25 transition-all">
                      Launch
                    </button>
                  )}
                  <button className="px-4 py-2 text-sm glass hover:bg-surface-2 text-muted hover:text-white rounded-xl transition-all">
                    Details →
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* New Campaign Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowNew(false)} />
          <div className="relative w-full max-w-lg bg-surface-1 border border-subtle rounded-3xl p-8">
            <h2 className="font-display font-bold text-2xl text-white mb-6">Create Campaign</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Campaign Name *</label>
                <input type="text" placeholder="e.g. Q3 Renewal Outreach"
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Description</label>
                <textarea rows={3} placeholder="What is this campaign about?"
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors resize-none text-sm" />
              </div>
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Custom AI Script (optional)</label>
                <textarea rows={4} placeholder="Override the default system prompt for this campaign..."
                  className="w-full bg-surface-2 border border-subtle rounded-xl px-4 py-3 text-white placeholder-muted focus:outline-none focus:border-brand-500 transition-colors resize-none text-sm font-mono" />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowNew(false)} className="flex-1 glass hover:bg-surface-2 text-white py-3 rounded-xl transition-all">
                Cancel
              </button>
              <button className="flex-[2] bg-brand-500 hover:bg-brand-400 text-white font-display font-semibold py-3 rounded-xl transition-all">
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
