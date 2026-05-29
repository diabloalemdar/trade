// src/lib/api.ts
import type {
  Signal, SignalStatus, SignalsResponse,
  StatsResponse, BacktestResult
} from '@/types'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
  return res.json()
}

// ─── API surface ──────────────────────────────────────────────────────────────
export const api = {
  signals: {
    list: (p?: Record<string, string>) =>
      req<SignalsResponse>('/signals' + (p ? '?' + new URLSearchParams(p) : '')),

    get    : (id: string) => req<{ signal: Signal }>(`/signals/${id}`),
    active : ()           => req<{ signals: Signal[]; count: number }>('/signals/active'),

    updateStatus: (id: string, body: { status: SignalStatus; closedPrice?: number; notes?: string }) =>
      req<{ success: boolean; signal: Signal }>(`/signals/${id}/status`, {
        method: 'PATCH', body: JSON.stringify(body)
      }),

    delete : (id: string) => req<{ success: boolean }>(`/signals/${id}`, { method: 'DELETE' }),
    backtest: (p?: Record<string, string>) =>
      req<BacktestResult>('/signals/backtest' + (p ? '?' + new URLSearchParams(p) : ''))
  },

  stats: { get: () => req<StatsResponse>('/stats') },

  health: {
    check: () => req<{ status: string; db: string; uptime: number }>('/health')
  }
}

// Formatting helpers used across components
export const fmt = (n: number | null | undefined, d = 4) =>
  n == null ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: d })

export const pct = (n: number | null | undefined) =>
  n == null ? '—' : `${Number(n).toFixed(2)}%`
