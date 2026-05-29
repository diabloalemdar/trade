'use client'
// src/components/ui/SignalTable.tsx
import { useState } from 'react'
import { CheckCircle2, XCircle, Ban, ArrowUpRight, ArrowDownRight, ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { clsx } from 'clsx'
import type { Signal, SignalStatus } from '@/types'
import { api, fmt } from '@/lib/api'

// ── Sub-components ─────────────────────────────────────────────────────────────
const TypeBadge = ({ type }: { type: 'BUY' | 'SELL' }) => (
  <span className={clsx('badge', type === 'BUY' ? 'badge-buy' : 'badge-sell')}>
    {type === 'BUY' ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
    {type}
  </span>
)

const StatusBadge = ({ status }: { status: SignalStatus }) => {
  const map: Record<SignalStatus, string> = {
    active   : 'badge-active',
    win      : 'badge-win',
    loss     : 'badge-loss',
    cancelled: 'badge-cancelled'
  }
  return <span className={clsx('badge', map[status])}>{status.toUpperCase()}</span>
}

const ConfBar = ({ v }: { v: number }) => {
  const c = v >= 80 ? '#10B981' : v >= 65 ? '#F59E0B' : '#EF4444'
  return (
    <div className="flex items-center gap-2">
      <div className="conf-track w-14">
        <div className="conf-fill" style={{ width: `${v}%`, background: c }} />
      </div>
      <span className="font-mono text-[11px]" style={{ color: c }}>{v}%</span>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
interface Props {
  signals  : Signal[]
  total    : number
  page     : number
  pages    : number
  onPage   : (p: number) => void
  onRefresh: () => void
  loading? : boolean
  compact? : boolean    // hide some columns for dashboard view
}

export default function SignalTable({ signals, total, page, pages, onPage, onRefresh, loading, compact }: Props) {
  const [busy, setBusy] = useState<string | null>(null)

  const setStatus = async (id: string, status: SignalStatus) => {
    setBusy(id)
    try { await api.signals.updateStatus(id, { status }); onRefresh() }
    catch (e: any) { alert(e.message) }
    finally { setBusy(null) }
  }

  if (loading) return (
    <div className="panel overflow-hidden">
      <div className="p-5 space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-10 w-full" style={{ animationDelay: `${i * 40}ms` }} />
        ))}
      </div>
    </div>
  )

  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Type</th>
              {!compact && <th>TF</th>}
              <th className="text-right">Entry</th>
              <th className="text-right">SL</th>
              <th className="text-right">TP</th>
              {!compact && <th>Confidence</th>}
              <th>Status</th>
              {!compact && <th className="text-right">P/L</th>}
              <th>Age</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {signals.length === 0 ? (
              <tr>
                <td colSpan={compact ? 7 : 11} className="text-center py-14 text-ink-faint font-mono text-xs">
                  NO SIGNALS FOUND
                </td>
              </tr>
            ) : signals.map((s, i) => (
              <tr key={s.id} className={clsx('anim-fade', busy === s.id && 'opacity-40')}
                  style={{ animationDelay: `${i * 20}ms` }}>
                {/* Symbol */}
                <td>
                  <span className="font-mono font-bold text-amber text-[13px] tracking-wide">{s.symbol}</span>
                </td>
                {/* Type */}
                <td><TypeBadge type={s.signalType} /></td>
                {/* TF */}
                {!compact && <td><span className="font-mono text-[11px] text-ink-muted">{s.timeframe}</span></td>}
                {/* Entry */}
                <td className="text-right font-mono text-[12px] text-ink">{fmt(s.entryPrice)}</td>
                {/* SL */}
                <td className="text-right font-mono text-[12px] text-bear-text">{fmt(s.stopLoss)}</td>
                {/* TP */}
                <td className="text-right font-mono text-[12px] text-bull-text">{fmt(s.takeProfit)}</td>
                {/* Confidence */}
                {!compact && <td><ConfBar v={s.confidence} /></td>}
                {/* Status */}
                <td><StatusBadge status={s.status} /></td>
                {/* P/L */}
                {!compact && (
                  <td className="text-right">
                    {s.pnl != null ? (
                      <span className={clsx('font-mono font-bold text-[12px]', s.pnl >= 0 ? 'text-bull-text' : 'text-bear-text')}>
                        {s.pnl >= 0 ? '+' : ''}{fmt(s.pnl)}
                      </span>
                    ) : <span className="text-ink-faint">—</span>}
                  </td>
                )}
                {/* Age */}
                <td>
                  <span className="font-mono text-[10px] text-ink-faint">
                    {formatDistanceToNow(new Date(s.createdAt), { addSuffix: true })}
                  </span>
                </td>
                {/* Actions */}
                <td className="text-right">
                  {s.status === 'active' ? (
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setStatus(s.id, 'win')} disabled={busy === s.id}
                        className="p-1.5 rounded hover:bg-bull/15 text-ink-faint hover:text-bull-text transition-colors" title="Win">
                        <CheckCircle2 size={13} />
                      </button>
                      <button onClick={() => setStatus(s.id, 'loss')} disabled={busy === s.id}
                        className="p-1.5 rounded hover:bg-bear/15 text-ink-faint hover:text-bear-text transition-colors" title="Loss">
                        <XCircle size={13} />
                      </button>
                      <button onClick={() => setStatus(s.id, 'cancelled')} disabled={busy === s.id}
                        className="p-1.5 rounded hover:bg-surface-4 text-ink-faint hover:text-ink transition-colors" title="Cancel">
                        <Ban size={13} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-ink-faint"><MoreHorizontal size={13} /></span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-surface-4">
        <span className="font-mono text-[11px] text-ink-faint">{total} TOTAL</span>
        <div className="flex items-center gap-2">
          <button onClick={() => onPage(page - 1)} disabled={page <= 1}
            className="btn btn-ghost py-1 px-2 disabled:opacity-30">
            <ChevronLeft size={13} />
          </button>
          <span className="font-mono text-[11px] text-ink-muted px-2">{page} / {Math.max(1, pages)}</span>
          <button onClick={() => onPage(page + 1)} disabled={page >= pages}
            className="btn btn-ghost py-1 px-2 disabled:opacity-30">
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}
