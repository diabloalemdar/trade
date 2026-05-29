'use client'
// src/app/analytics/page.tsx
import { useState, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import { ChartTooltip } from '@/components/charts/Tooltip'
import { api, fmt } from '@/lib/api'
import type { BacktestResult } from '@/types'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  LineChart, Line, Cell
} from 'recharts'
import { Play, TrendingUp, TrendingDown, Target, Zap, Shield, Award } from 'lucide-react'
import { clsx } from 'clsx'

interface MetricCardProps { label: string; value: string; icon: React.ElementType; positive?: boolean; neutral?: boolean }

const MetricCard = ({ label, value, icon: Icon, positive, neutral }: MetricCardProps) => (
  <div className="panel p-4">
    <div className="flex items-center justify-between mb-2">
      <span className="section-label text-ink-faint">{label}</span>
      <Icon size={13} className={neutral ? 'text-amber' : positive ? 'text-bull-text' : 'text-bear-text'} />
    </div>
    <div className={clsx('stat-val text-[22px]', neutral ? 'text-amber' : positive ? 'text-bull-text' : 'text-bear-text')}>
      {value}
    </div>
  </div>
)

export default function AnalyticsPage() {
  const [result,  setResult]  = useState<BacktestResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [symbol,  setSymbol]  = useState('')
  const [limit,   setLimit]   = useState('100')
  const [ran,     setRan]     = useState(false)

  const run = async () => {
    setLoading(true)
    try {
      const p: Record<string,string> = { limit }
      if (symbol) p.symbol = symbol.toUpperCase()
      setResult(await api.signals.backtest(p))
      setRan(true)
    } catch (e: any) {
      alert(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { run() }, [])

  const s = result?.summary

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-52 flex-1 min-w-0">

        <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-3
                            border-b border-surface-4 bg-surface-1/90 backdrop-blur-sm">
          <div>
            <h1 className="font-display font-800 text-xl text-ink tracking-wide">ANALYTICS</h1>
            <p className="font-mono text-[10px] text-ink-faint tracking-widest">BACKTEST ENGINE</p>
          </div>
        </header>

        <div className="p-6 space-y-5 grid-bg min-h-[calc(100vh-53px)]">

          {/* Controls */}
          <div className="panel p-4 flex flex-wrap items-center gap-3">
            <input value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())}
              placeholder="SYMBOL (optional)"
              className="field w-44 py-2 text-[12px]" />
            <select value={limit} onChange={e => setLimit(e.target.value)}
              className="field w-auto py-2 text-[12px]">
              <option value="50">Last 50 trades</option>
              <option value="100">Last 100 trades</option>
              <option value="200">Last 200 trades</option>
              <option value="500">All trades</option>
            </select>
            <button onClick={run} disabled={loading} className="btn btn-amber">
              <Play size={13} />
              {loading ? 'RUNNING…' : 'RUN BACKTEST'}
            </button>
            {s && (
              <div className="ml-auto font-mono text-[10px] text-ink-faint">
                {s.totalTrades} TRADES ANALYSED
              </div>
            )}
          </div>

          {/* Loading skeletons */}
          {loading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({length:8}).map((_,i)=>(
                <div key={i} className="panel p-4 h-20 skeleton" />
              ))}
            </div>
          )}

          {/* Summary metrics */}
          {s && !loading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 anim-slide">
              <MetricCard label="WIN RATE"       value={`${s.winrate}%`}        icon={Target}      positive={s.winrate >= 50} />
              <MetricCard label="NET P/L"        value={`${s.netPnl >= 0 ? '+' : ''}${fmt(s.netPnl)}`}
                                                                                 icon={TrendingUp}  positive={s.netPnl >= 0} />
              <MetricCard label="AVG R/R"        value={fmt(s.avgRR, 2)}        icon={Zap}         neutral />
              <MetricCard label="MAX DRAWDOWN"   value={`-${fmt(s.maxDrawdown)}`} icon={TrendingDown} positive={false} />
              <MetricCard label="TOTAL TRADES"   value={String(s.totalTrades)}  icon={Award}       neutral />
              <MetricCard label="BEST TRADE"     value={`+${fmt(s.maxWin)}`}    icon={TrendingUp}  positive />
              <MetricCard label="WORST TRADE"    value={fmt(s.maxLoss)}         icon={TrendingDown} positive={false} />
              <MetricCard label="MAX WIN STREAK" value={`${s.maxConsecWins} wins`} icon={Shield}   positive />
            </div>
          )}

          {/* Charts */}
          {result && !loading && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 anim-slide" style={{ animationDelay: '100ms' }}>

              {/* Equity curve */}
              <div className="panel p-5">
                <h3 className="font-display font-700 text-[14px] text-ink tracking-wide mb-4">EQUITY CURVE</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={result.equityCurve}>
                    <defs>
                      <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#F59E0B" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2440" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           tickFormatter={d => String(d).slice(5,10)} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={<ChartTooltip />} />
                    <ReferenceLine y={0} stroke="#3D4A6B" strokeDasharray="4 4" />
                    <Area type="monotone" dataKey="equity" name="Equity" stroke="#F59E0B"
                          strokeWidth={1.5} fill="url(#eqGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Monthly breakdown */}
              <div className="panel p-5">
                <h3 className="font-display font-700 text-[14px] text-ink tracking-wide mb-4">MONTHLY P/L</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={result.monthly} barSize={14}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2440" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={<ChartTooltip />} />
                    <ReferenceLine y={0} stroke="#3D4A6B" />
                    <Bar dataKey="pnl" name="P/L" radius={[3,3,0,0]}>
                      {result.monthly.map((m, i) => (
                        <Cell key={i} fill={m.pnl >= 0 ? '#10B981' : '#EF4444'} fillOpacity={0.8} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Monthly wins/losses grouped bars */}
              <div className="panel p-5">
                <h3 className="font-display font-700 text-[14px] text-ink tracking-wide mb-4">WIN / LOSS BREAKDOWN</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={result.monthly} barSize={8}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2440" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} width={24} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="wins"   name="Wins"   fill="#10B981" fillOpacity={0.8} radius={[2,2,0,0]} />
                    <Bar dataKey="losses" name="Losses" fill="#EF4444" fillOpacity={0.8} radius={[2,2,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Pair breakdown */}
              <div className="panel p-5">
                <h3 className="font-display font-700 text-[14px] text-ink tracking-wide mb-4">PAIR PERFORMANCE</h3>
                <div className="space-y-3 overflow-y-auto max-h-52 pr-1">
                  {(result.byPair ?? []).map((p) => {
                    const c = p.winrate >= 60 ? '#10B981' : p.winrate >= 45 ? '#F59E0B' : '#EF4444'
                    return (
                      <div key={p.symbol} className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[11px] text-amber w-20 flex-shrink-0">{p.symbol}</span>
                        <div className="flex-1 conf-track h-2">
                          <div className="conf-fill h-2" style={{ width: `${p.winrate}%`, background: c }} />
                        </div>
                        <span className="font-mono text-[11px] w-10 text-right flex-shrink-0" style={{ color: c }}>
                          {p.winrate}%
                        </span>
                        <span className="font-mono text-[10px] text-ink-faint w-8 text-right flex-shrink-0">
                          {p.trades}T
                        </span>
                      </div>
                    )
                  })}
                  {(result.byPair ?? []).length === 0 && (
                    <div className="text-center py-6 font-mono text-[11px] text-ink-faint">NO DATA</div>
                  )}
                </div>
              </div>

            </div>
          )}

          {!ran && !loading && (
            <div className="panel p-16 text-center">
              <div className="font-mono text-[11px] text-ink-faint mb-3 tracking-widest">NO BACKTEST DATA</div>
              <button onClick={run} className="btn btn-amber">
                <Play size={13} /> Run backtest
              </button>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
