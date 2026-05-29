'use client'
// src/components/Sidebar.tsx
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, TrendingUp, BarChart3, Settings, Zap, Activity, Radio } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

const NAV = [
  { href: '/',          icon: LayoutDashboard, label: 'Dashboard',  sub: 'Overview' },
  { href: '/signals',   icon: TrendingUp,      label: 'Signals',    sub: 'Live feed' },
  { href: '/analytics', icon: BarChart3,       label: 'Analytics',  sub: 'Performance' },
  { href: '/settings',  icon: Settings,        label: 'Settings',   sub: 'Config' }
]

export default function Sidebar() {
  const path = usePathname()
  const [online, setOnline] = useState(true)
  const [active, setActive] = useState<number>(0)

  useEffect(() => {
    api.health.check()
      .then(() => setOnline(true))
      .catch(() => setOnline(false))
    const iv = setInterval(() => {
      api.health.check().then(() => setOnline(true)).catch(() => setOnline(false))
    }, 30_000)
    return () => clearInterval(iv)
  }, [])

  useEffect(() => {
    api.signals.active().then(r => setActive(r.count)).catch(() => {})
    const iv = setInterval(() => {
      api.signals.active().then(r => setActive(r.count)).catch(() => {})
    }, 15_000)
    return () => clearInterval(iv)
  }, [])

  return (
    <aside className="fixed left-0 top-0 h-screen w-52 flex flex-col border-r border-surface-4 bg-surface-0 z-40">

      {/* Logo */}
      <div className="px-4 py-5 border-b border-surface-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded border border-amber/30 bg-amber/10 flex items-center justify-center flex-shrink-0">
            <Zap size={15} className="text-amber" />
          </div>
          <div>
            <div className="font-display font-800 text-[15px] text-amber tracking-wider leading-none">SIGNAL</div>
            <div className="font-display font-600 text-[13px] text-ink-muted tracking-widest leading-none">TERMINAL</div>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="px-4 py-2.5 border-b border-surface-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={online ? 'live-dot' : 'w-1.5 h-1.5 rounded-full bg-bear'} />
          <span className="font-mono text-[10px] text-ink-muted tracking-widest uppercase">
            {online ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
        {active > 0 && (
          <span className="font-mono text-[10px] text-amber bg-amber/10 border border-amber/20 px-1.5 py-0.5 rounded">
            {active} LIVE
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <div className="section-label px-3 py-2">Navigation</div>
        {NAV.map(({ href, icon: Icon, label, sub }) => {
          const active = href === '/' ? path === '/' : path.startsWith(href)
          return (
            <Link key={href} href={href} className={`nav-link ${active ? 'active' : ''}`}>
              <Icon size={15} className="flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-display font-semibold text-[13px] leading-none">{label}</div>
                <div className="text-[10px] text-ink-faint mt-0.5 font-mono">{sub}</div>
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Bottom info */}
      <div className="p-4 border-t border-surface-4 space-y-2">
        <div className="flex items-center gap-2">
          <Activity size={11} className="text-amber" />
          <span className="section-label">SYSTEM</span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="font-mono text-[10px] text-ink-faint">API</span>
            <span className={`font-mono text-[10px] ${online ? 'text-bull-text' : 'text-bear-text'}`}>
              {online ? '● LIVE' : '○ DOWN'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-mono text-[10px] text-ink-faint">VERSION</span>
            <span className="font-mono text-[10px] text-ink-faint">v2.0</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
