'use client'
// src/components/ui/StatCards.tsx
import { TrendingUp, TrendingDown, Activity, Target, Zap, DollarSign, Clock, Award } from 'lucide-react'
import type { StatsResponse } from '@/types'
import { fmt, pct } from '@/lib/api'
import { clsx } from 'clsx'

interface CardProps {
  label    : string
  value    : React.ReactNode
  sub?     : string
  icon     : React.ElementType
  accent   : 'amber' | 'bull' | 'bear' | 'cyan'
  loading? : boolean
  delay?   : number
}

const ACCENT = {
  amber: { icon: 'text-amber',    bg: 'bg-amber/10  border-amber/20',  glow: 'hover:border-amber/40  hover:shadow-amber' },
  bull : { icon: 'text-bull-text',bg: 'bg-bull/10   border-bull/20',   glow: 'hover:border-bull/40   hover:shadow-bull'  },
  bear : { icon: 'text-bear-text',bg: 'bg-bear/10   border-bear/20',   glow: 'hover:border-bear/40   hover:shadow-bear'  },
  cyan : { icon: 'text-cyan',     bg: 'bg-cyan/10   border-cyan/20',   glow: 'hover:border-cyan/40'  }
}

function Card({ label, value, sub, icon: Icon, accent, loading, delay = 0 }: CardProps) {
  const a = ACCENT[accent]
  return (
    <div
      className={clsx('panel p-4 anim-slide', a.glow, 'transition-all duration-200')}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="section-label text-ink-faint">{label}</span>
        <div className={clsx('w-7 h-7 rounded border flex items-center justify-center flex-shrink-0', a.bg)}>
          <Icon size={13} className={a.icon} />
        </div>
      </div>
      {loading ? (
        <div className="skeleton h-8 w-24 mb-1" />
      ) : (
        <div className={clsx('stat-val text-[26px]', a.icon)}>{value}</div>
      )}
      {sub && <div className="font-mono text-[10px] text-ink-faint mt-1">{sub}</div>}
    </div>
  )
}

interface Props {
  stats  : StatsResponse | null
  loading: boolean
}

export default function StatCards({ stats, loading }: Props) {
  const o = stats?.overview
  const t = stats?.today

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
      <div className="col-span-2 md:col-span-2">
        <Card label="TOTAL SIGNALS" value={o?.total ?? 0}
              sub={`${o?.active ?? 0} active · ${o?.cancelled ?? 0} void`}
              icon={Activity} accent="amber" loading={loading} delay={0} />
      </div>
      <div className="col-span-2 md:col-span-2">
        <Card label="WIN RATE" value={loading ? '—' : pct(o?.winrate)}
              sub={`${o?.wins ?? 0}W  ${o?.losses ?? 0}L  (${o?.closed ?? 0} closed)`}
              icon={Target} accent="bull" loading={loading} delay={50} />
      </div>
      <div className="col-span-2 md:col-span-2">
        <Card label="NET P/L" value={loading ? '—' : `${(o?.netPnl ?? 0) >= 0 ? '+' : ''}${fmt(o?.netPnl)}`}
              sub={`avg ${fmt(o?.avgPnl)} per trade`}
              icon={(o?.netPnl ?? 0) >= 0 ? TrendingUp : TrendingDown}
              accent={(o?.netPnl ?? 0) >= 0 ? 'bull' : 'bear'}
              loading={loading} delay={100} />
      </div>
      <div className="col-span-2 md:col-span-2">
        <Card label="AVG CONFIDENCE" value={loading ? '—' : `${o?.avgConf ?? 0}%`}
              sub={`avg RR ${o?.avgRR ?? 0}`}
              icon={Award} accent="cyan" loading={loading} delay={150} />
      </div>

      {/* Bottom row */}
      <div className="col-span-1 md:col-span-1">
        <Card label="TODAY SIGNALS" value={t?.signals ?? 0}
              sub="new today"
              icon={Zap} accent="amber" loading={loading} delay={200} />
      </div>
      <div className="col-span-1 md:col-span-1">
        <Card label="TODAY P/L" value={loading ? '—' : `${(t?.pnl ?? 0) >= 0 ? '+' : ''}${fmt(t?.pnl)}`}
              sub="realised"
              icon={DollarSign} accent={(t?.pnl ?? 0) >= 0 ? 'bull' : 'bear'}
              loading={loading} delay={250} />
      </div>
      <div className="col-span-1 md:col-span-1">
        <Card label="ACTIVE TRADES" value={o?.active ?? 0}
              sub="in market"
              icon={Clock} accent="amber" loading={loading} delay={300} />
      </div>
      <div className="col-span-1 md:col-span-1">
        <Card label="AVG R/R" value={loading ? '—' : (o?.avgRR ?? 0).toFixed(2)}
              sub="risk reward"
              icon={TrendingUp} accent="bull" loading={loading} delay={350} />
      </div>
    </div>
  )
}
