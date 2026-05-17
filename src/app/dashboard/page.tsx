'use client'
import { useState, useEffect, useCallback } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const CHART_DATA = [
  { day: 'Mon', calls: 32 }, { day: 'Tue', calls: 58 }, { day: 'Wed', calls: 41 },
  { day: 'Thu', calls: 87 }, { day: 'Fri', calls: 63 }, { day: 'Sat', calls: 29 }, { day: 'Sun', calls: 47 },
]

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: 'text-green-400 bg-green-400/10',
  IN_PROGRESS: 'text-brand-400 bg-brand-400/10',
  NO_ANSWER: 'text-yellow-400 bg-yellow-400/10',
  FAILED: 'text-red-400 bg-red-400/10',
  QUEUED: 'text-muted bg-surface-3',
  RINGING: 'text-blue-400 bg-blue-400/10',
}

function formatDuration(s?: number) {
  if (!s) return '—'
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`
}

function timeAgo(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000
  if (d < 60) return `${Math.round(d)}s ago`
  if (d < 3600) return `${Math.round(d/60)}m ago`
  return `${Math.round(d/3600)}h ago`
}

interface Stats {
  totalCalls: number; activeCalls: number; completedToday: number
  minutesUsed: number; minutesLimit: number; successRate: number
  avgDuration: number; totalContacts: number; tenantName?: string; plan?: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [calls, setCalls] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        fetch('/api/stats'), fetch('/api/calls/list')
      ])
      if (sRes.ok) setStats(await sRes.json())
      if (cRes.ok) setCalls((await cRes.json()).calls || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // Poll every 5s for live call updates
  useEffect(() => {
    const t = setInterval(fetchData, 5000)
    return () => clearInterval(t)
  }, [fetchData])

  if (loading) return (
    <div className="p-8 flex items-center gap-3 text-muted">
      <span className="w-5 h-5 border-2 border-brand-500/40 border-t-brand-500 rounded-full animate-spin"/>
      Loading from MongoDB...
    </div>
  )

  const usagePct = stats ? Math.round((stats.minutesUsed / stats.minutesLimit) * 100) : 0

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <h1 className="font-display font-bold text-3xl text-white">
            {stats?.tenantName || 'Dashboard'}
          </h1>
          {stats?.plan && (
            <span className="text-xs bg-brand-500/20 text-brand-400 border border-brand-500/30 px-2.5 py-1 rounded-full font-medium">
              {stats.plan}
            </span>
          )}
        </div>
        <p className="text-muted text-sm mt-1">Live data from MongoDB · auto-refreshes every 5s</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Active Calls', value: stats?.activeCalls ?? 0, sub: 'Live right now', accent: '#6366f1', live: true },
          { label: 'Completed Today', value: stats?.completedToday ?? 0, sub: 'Calls resolved', accent: '#22c55e' },
          { label: 'Success Rate', value: `${stats?.successRate ?? 0}%`, sub: 'Resolved by AI', accent: '#f59e0b' },
          { label: 'Avg Duration', value: formatDuration(stats?.avgDuration), sub: 'Per call', accent: '#ec4899' },
        ].map(s => (
          <div key={s.label} className="glass rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 blur-2xl" style={{ background: s.accent }} />
            <div className="relative">
              <div className="flex items-center gap-2 mb-1">
                {s.live && s.value > 0 && <span className="w-2 h-2 bg-brand-400 rounded-full animate-pulse" />}
                <span className="text-xs text-muted">{s.label}</span>
              </div>
              <div className="font-display font-bold text-3xl text-white mt-1">{s.value}</div>
              <div className="text-xs mt-1" style={{ color: s.accent }}>{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Chart */}
        <div className="col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div><h2 className="font-display font-semibold text-white">Call Volume</h2><p className="text-xs text-muted">This week</p></div>
            <div className="text-2xl font-display font-bold text-white">{stats?.totalCalls ?? 0}<span className="text-sm font-body text-muted ml-1">total</span></div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={CHART_DATA}>
              <defs>
                <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}/>
              <YAxis hide/>
              <Tooltip contentStyle={{ background: '#16161c', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, color: '#fff' }} cursor={{ stroke: '#6366f1', strokeWidth: 1 }}/>
              <Area type="monotone" dataKey="calls" stroke="#6366f1" strokeWidth={2} fill="url(#cg)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Minutes donut */}
        <div className="glass rounded-2xl p-6 flex flex-col">
          <h2 className="font-display font-semibold text-white mb-1">Minutes Used</h2>
          <p className="text-xs text-muted mb-4">{stats?.plan} Plan</p>
          <div className="flex-1 flex items-center justify-center">
            <div className="relative">
              <svg width="130" height="130" viewBox="0 0 130 130">
                <circle cx="65" cy="65" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14"/>
                <circle cx="65" cy="65" r="50" fill="none" stroke={usagePct > 80 ? '#ef4444' : '#6366f1'}
                  strokeWidth="14"
                  strokeDasharray={`${(usagePct / 100) * 314} 314`}
                  strokeLinecap="round" transform="rotate(-90 65 65)"/>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display font-bold text-2xl text-white">{stats?.minutesUsed ?? 0}</div>
                <div className="text-xs text-muted">of {stats?.minutesLimit ?? 0}</div>
              </div>
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs text-muted mb-3">{(stats?.minutesLimit ?? 0) - (stats?.minutesUsed ?? 0)} minutes left</div>
            <div className="text-xs text-muted">{stats?.totalContacts ?? 0} contacts in DB</div>
          </div>
        </div>
      </div>

      {/* Recent Calls - LIVE from MongoDB */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-subtle">
          <div>
            <h2 className="font-display font-semibold text-white">Recent Calls</h2>
            <p className="text-xs text-muted mt-0.5">Live from MongoDB</p>
          </div>
          <a href="/dashboard/calls" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">View all →</a>
        </div>
        {calls.length === 0 ? (
          <div className="p-12 text-center text-muted">
            No calls yet. <a href="/dashboard/calls" className="text-brand-400">Dial your first customer →</a>
          </div>
        ) : (
          <div className="divide-y divide-subtle">
            {calls.slice(0, 8).map((call: Record<string, unknown>) => (
              <div key={call._id as string} className="flex items-center gap-4 px-6 py-4 hover:bg-surface-2/50 transition-colors">
                <div className="w-10 h-10 bg-surface-2 rounded-xl flex items-center justify-center text-xl flex-shrink-0">📞</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white text-sm">{(call.contactName as string) || (call.toNumber as string)}</div>
                  <div className="text-xs text-muted font-mono">{call.toNumber as string}</div>
                  {call.summary ? (
                    <p className="text-xs text-white/60 mt-1 line-clamp-2">{String(call.summary)}</p>
                  ) : (
                    <p className="text-xs text-muted/70 mt-1 italic">No summary yet</p>
                  )}
                </div>
                <div className="text-xs text-muted">{timeAgo(call.createdAt as string)}</div>
                <div className="text-xs font-mono text-muted">{formatDuration(call.duration as number)}</div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[call.status as string] || 'text-muted bg-surface-3'}`}>
                  {call.status === 'IN_PROGRESS' && <span className="inline-block w-1.5 h-1.5 bg-brand-400 rounded-full mr-1 animate-pulse"/>}
                  {String(call.status).replace("_"," ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
