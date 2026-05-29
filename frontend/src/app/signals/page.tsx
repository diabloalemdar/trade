'use client'
// src/app/signals/page.tsx
import { useState, useEffect, useCallback } from 'react'
import Sidebar     from '@/components/Sidebar'
import SignalTable from '@/components/ui/SignalTable'
import { api } from '@/lib/api'
import type { SignalsResponse } from '@/types'
import { Search, SlidersHorizontal, X, Download } from 'lucide-react'

export default function SignalsPage() {
  const [data,       setData]       = useState<SignalsResponse | null>(null)
  const [page,       setPage]       = useState(1)
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatus]  = useState('')

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const p: Record<string,string> = { page: String(page), limit: '25' }
      if (search)       p.symbol     = search.toUpperCase()
      if (typeFilter)   p.signalType = typeFilter
      if (statusFilter) p.status     = statusFilter
      setData(await api.signals.list(p))
    } catch (e) { console.error(e) }
    finally { if (!silent) setLoading(false) }
  }, [page, search, typeFilter, statusFilter])

  useEffect(() => { load() }, [load])

  const clear = () => { setSearch(''); setTypeFilter(''); setStatus(''); setPage(1) }
  const hasFilters = search || typeFilter || statusFilter

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-52 flex-1 min-w-0">

        <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-3
                            border-b border-surface-4 bg-surface-1/90 backdrop-blur-sm">
          <div>
            <h1 className="font-display font-800 text-xl text-ink tracking-wide">SIGNALS</h1>
            <p className="font-mono text-[10px] text-ink-faint tracking-widest">LIVE SIGNAL FEED</p>
          </div>
          <button onClick={() => load()} className="btn btn-ghost py-1.5 px-3 text-[12px]">
            Refresh
          </button>
        </header>

        <div className="p-6 space-y-4 grid-bg min-h-[calc(100vh-53px)]">

          {/* Filter bar */}
          <div className="panel p-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-surface-1 border border-surface-4 rounded px-3 py-2 flex-1 min-w-44">
              <Search size={13} className="text-ink-faint flex-shrink-0" />
              <input
                className="bg-transparent text-[13px] font-mono text-ink placeholder-ink-faint outline-none w-full"
                placeholder="SEARCH SYMBOL…"
                value={search}
                onChange={e => { setSearch(e.target.value.toUpperCase()); setPage(1) }}
              />
              {search && (
                <button onClick={() => { setSearch(''); setPage(1) }} className="text-ink-faint hover:text-ink">
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal size={13} className="text-ink-faint" />
              <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
                className="field w-auto py-2 text-[12px]">
                <option value="">ALL TYPES</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
              <select value={statusFilter} onChange={e => { setStatus(e.target.value); setPage(1) }}
                className="field w-auto py-2 text-[12px]">
                <option value="">ALL STATUS</option>
                <option value="active">ACTIVE</option>
                <option value="win">WIN</option>
                <option value="loss">LOSS</option>
                <option value="cancelled">CANCELLED</option>
              </select>
            </div>

            {hasFilters && (
              <button onClick={clear} className="btn btn-ghost py-1.5 px-3 text-bear-text border-bear/20 text-[11px]">
                <X size={11} /> Clear
              </button>
            )}

            <div className="ml-auto flex items-center gap-3">
              <span className="font-mono text-[11px] text-ink-faint">{data?.total ?? 0} SIGNALS</span>
            </div>
          </div>

          {/* Table */}
          <SignalTable
            signals  = {data?.signals ?? []}
            total    = {data?.total ?? 0}
            page     = {page}
            pages    = {data?.pages ?? 1}
            onPage   = {p => setPage(p)}
            onRefresh= {() => load(true)}
            loading  = {loading}
          />
        </div>
      </main>
    </div>
  )
}
