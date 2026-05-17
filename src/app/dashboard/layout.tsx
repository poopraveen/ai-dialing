// src/app/dashboard/layout.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: '◈' },
  { href: '/dashboard/calls', label: 'Calls', icon: '📞' },
  { href: '/dashboard/campaigns', label: 'Campaigns', icon: '📣' },
  { href: '/dashboard/contacts', label: 'Contacts', icon: '👥' },
  { href: '/dashboard/settings', label: 'Settings', icon: '⚙️' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Sidebar */}
      <aside className="w-64 bg-surface-1 border-r border-subtle flex flex-col fixed h-full z-20">
        {/* Logo */}
        <div className="p-6 border-b border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-display font-bold">D</span>
            </div>
            <div>
              <div className="font-display font-bold text-white">DialAI</div>
              <div className="text-xs text-muted font-mono">Acme Corp</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-brand-500/15 text-brand-300 border border-brand-500/25'
                    : 'text-muted hover:text-white hover:bg-surface-2'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Usage meter */}
        <div className="p-4 border-t border-subtle">
          <div className="bg-surface-2 rounded-xl p-4">
            <div className="flex justify-between text-xs text-muted mb-2">
              <span>Minutes Used</span>
              <span>320 / 1,000</span>
            </div>
            <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
              <div className="h-full bg-brand-500 rounded-full" style={{ width: '32%' }} />
            </div>
            <div className="mt-3 text-xs text-muted">Starter Plan</div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-64 min-h-screen">
        {children}
      </main>
    </div>
  )
}
