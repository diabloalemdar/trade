'use client'
// src/app/page.tsx — Dashboard
import { useState, useEffect, useCallback } from 'react'
import Sidebar     from '@/components/Sidebar'
import StatCards   from '@/components/ui/StatCards'
import SignalTable from '@/components/ui/SignalTable'
import { ChartTooltip } from '@/components/charts/Tooltip'
import { api } from '@/lib/api'
import type { StatsResponse, SignalsResponse } from '@/types'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell
} from 'recharts'
import { RefreshCw, AlertTriangle, Wifi, WifiOff, Clock } from 'lucide-react'

const POLL = 30_000

export default function Dashboard() {
  const [stats,   setStats]   = useState<StatsResponse | null>(null)
  const [signals, setSignals] = useState<SignalsResponse | null>(null)
  const [page,    setPage]    = useState(1)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [synced,  setSynced]  = useState<Date | null>(null)
  const [spinning,setSpinning]= useState(false)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setSpinning(true)
    try {
      const [s, sg] = await Promise.all([
        api.stats.get(),
        api.signals.list({ page: String(page), limit: '12' })
      ])
      setStats(s); setSignals(sg); setError(null); setSynced(new Date())
    } catch (e: any) {
      setError(e.message)
    } finally {
      if (!silent) setLoading(false)
      setTimeout(() => setSpinning(false), 400)
    }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => { const iv = setInterval(() => load(true), POLL); return () => clearInterval(iv) }, [load])

  // Chart transforms
  const monthData = (stats?.monthly ?? []).map(m => ({
    name: m.month.slice(5),
    pnl : Number(m.net_pnl ?? 0),
    wins: m.wins ?? 0,
    loss: m.losses ?? 0
  }))

  const dailyData = (stats?.daily ?? []).map(d => ({
    name: d.day,
    pnl : Number(d.pnl ?? 0),
    wins: d.wins ?? 0,
    loss: d.losses ?? 0
  }))

  const pairData = (stats?.bySymbol ?? []).slice(0, 8)

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-52 flex-1 min-w-0">

        {/* Top header bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-3
                            border-b border-surface-4 bg-surface-1/90 backdrop-blur-sm">
          <div>
            <h1 className="font-display font-800 text-xl text-ink tracking-wide">DASHBOARD</h1>
            <p className="font-mono text-[10px] text-ink-faint tracking-widest">TRADING SIGNAL OVERVIEW</p>
          </div>
          <div className="flex items-center gap-4">
            {synced && (
              <div className="hidden sm:flex items-center gap-1.5 text-ink-faint">
                <Clock size={11} />
                <span className="font-mono text-[10px]">{synced.toLocaleTimeString()}</span>
              </div>
            )}
            <div className={`flex items-center gap-1.5 ${error ? 'text-bear-text' : 'text-bull-text'}`}>
              {error ? <WifiOff size={12} /> : <Wifi size={12} />}
              <span className="font-mono text-[10px]">{error ? 'ERROR' : 'LIVE'}</span>
            </div>
            <button onClick={() => load()} className="btn btn-ghost py-1.5 px-3 text-[12px]">
              <RefreshCw size={12} className={spinning ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </header>

        <div className="p-6 space-y-5 grid-bg amber-glow-bg min-h-[calc(100vh-53px)]">

          {/* Error */}
          {error && (
            <div className="panel panel-amber p-4 flex items-center gap-3 text-amber border-amber/30 anim-slide">
              <AlertTriangle size={16} />
              <span className="font-mono text-sm">{error} — check if backend is running.</span>
            </div>
          )}

          {/* Stat cards */}
          <StatCards stats={stats} loading={loading} />

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* Monthly P/L bar chart */}
            <div className="panel p-5 lg:col-span-7">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-display font-700 text-[15px] text-ink tracking-wide">MONTHLY P/L</h2>
                  <p className="section-label text-ink-faint">Last 12 months performance</p>
                </div>
              </div>
              {loading ? (
                <div className="skeleton h-44 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={176}>
                  <BarChart data={monthData} barSize={16} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2440" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#3D4A6B', fontSize: 10, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#3D4A6B', fontSize: 10, fontFamily: 'Space Mono' }}
                           axisLine={false} tickLine={false} width={40} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(245,158,11,0.05)' }} />
                    <ReferenceLine y={0} stroke="#3D4A6B" strokeDasharray="4 4" />
                    <Bar dataKey="pnl" name="P/L" radius={[3,3,0,0]}>
                      {monthData.map((m, i) => (
                        <Cell key={i} fill={m.pnl >= 0 ? '#10B981' : '#EF4444'}
                              fillOpacity={m.pnl >= 0 ? 0.85 : 0.75} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Symbol winrate panel */}
            <div className="panel p-5 lg:col-span-5">
              <div className="mb-5">
                <h2 className="font-display font-700 text-[15px] text-ink tracking-wide">PAIR PERFORMANCE</h2>
                <p className="section-label text-ink-faint">Win rate by symbol</p>
              </div>
              {loading ? (
                <div className="space-y-2.5">
                  {Array.from({length:7}).map((_,i)=>(
                    <div key={i} className="skeleton h-7 w-full" />
                  ))}
                </div>
              ) : pairData.length === 0 ? (
                <div className="text-center py-8 font-mono text-[11px] text-ink-faint">NO DATA</div>
              ) : (
                <div className="space-y-3">
                  {pairData.map((p: any) => {
                    const wr = Number(p.winrate ?? 0)
                    const c = wr >= 60 ? '#10B981' : wr >= 45 ? '#F59E0B' : '#EF4444'
                    return (
                      <div key={p.symbol} className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[11px] text-amber w-20 flex-shrink-0">{p.symbol}</span>
                        <div className="flex-1 conf-track">
                          <div className="conf-fill" style={{ width: `${wr}%`, background: c }} />
                        </div>
                        <span className="font-mono text-[11px] w-10 text-right flex-shrink-0" style={{ color: c }}>{wr}%</span>
                        <span className="font-mono text-[10px] text-ink-faint w-8 text-right flex-shrink-0">{p.total}T</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Daily activity area chart */}
          <div className="panel p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display font-700 text-[15px] text-ink tracking-wide">30-DAY ACTIVITY</h2>
                <p className="section-label text-ink-faint">Daily wins and losses</p>
              </div>
            </div>
            {loading ? (
              <div className="skeleton h-36 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={dailyData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gWin" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gLoss" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#EF4444" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2440" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                         axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={{ fill: '#3D4A6B', fontSize: 9, fontFamily: 'Space Mono' }}
                         axisLine={false} tickLine={false} width={24} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="wins" name="Wins" stroke="#10B981" strokeWidth={1.5} fill="url(#gWin)" />
                  <Area type="monotone" dataKey="loss" name="Losses" stroke="#EF4444" strokeWidth={1.5} fill="url(#gLoss)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Recent signals */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display font-700 text-[15px] text-ink tracking-wide">RECENT SIGNALS</h2>
                <p className="section-label text-ink-faint">Latest entries from the feed</p>
              </div>
              <a href="/signals" className="btn btn-amber py-1.5 text-[11px]">View all →</a>
            </div>
            <SignalTable
              signals  = {signals?.signals ?? []}
              total    = {signals?.total ?? 0}
              page     = {page}
              pages    = {signals?.pages ?? 1}
              onPage   = {p => setPage(p)}
              onRefresh= {() => load(true)}
              loading  = {loading}
              compact
            />
          </div>

        </div>
      </main>
    </div>
  )
}
