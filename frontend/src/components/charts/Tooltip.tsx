// src/components/charts/Tooltip.tsx
import { fmt } from '@/lib/api'

export const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="panel px-3 py-2 text-xs border border-surface-5">
      <div className="font-mono text-ink-faint mb-1">{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-ink-muted">{p.name}</span>
          <span className="font-mono text-ink ml-auto pl-3">
            {typeof p.value === 'number' && Math.abs(p.value) > 1 ? fmt(p.value, 2) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}
