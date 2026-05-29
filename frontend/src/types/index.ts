// src/types/index.ts

export type SignalType   = 'BUY' | 'SELL'
export type SignalStatus = 'active' | 'win' | 'loss' | 'cancelled'

export interface Signal {
  id          : string
  symbol      : string
  timeframe   : string
  signalType  : SignalType
  entryPrice  : number
  stopLoss    : number
  takeProfit  : number
  confidence  : number
  status      : SignalStatus
  pnl?        : number | null
  rr?         : number | null
  closedPrice?: number | null
  closedAt?   : string | null
  notes?      : string | null
  createdAt   : string
  updatedAt   : string
}

export interface SignalsResponse {
  signals : Signal[]
  total   : number
  page    : number
  limit   : number
  pages   : number
}

export interface StatsOverview {
  total    : number
  wins     : number
  losses   : number
  active   : number
  cancelled: number
  closed   : number
  winrate  : number
  netPnl   : number
  avgPnl   : number
  avgRR    : number
  avgConf  : number
}

export interface SymbolStat {
  symbol  : string
  total   : number
  wins    : number
  losses  : number
  winrate : number
  avg_pnl : number
  avg_conf: number
}

export interface PeriodStat {
  month  : string
  total  : number
  wins   : number
  losses : number
  net_pnl: number
}

export interface DailyStat {
  day    : string
  total  : number
  wins   : number
  losses : number
  pnl    : number
}

export interface StatsResponse {
  overview : StatsOverview
  today    : { signals: number; pnl: number }
  bySymbol : SymbolStat[]
  monthly  : PeriodStat[]
  daily    : DailyStat[]
}

export interface BacktestSummary {
  totalTrades  : number
  wins         : number
  losses       : number
  winrate      : number
  netPnl       : number
  avgPnl       : number
  avgRR        : number
  maxWin       : number
  maxLoss      : number
  maxDrawdown  : number
  maxConsecWins: number
  maxConsecLoss: number
}

export interface BacktestResult {
  summary     : BacktestSummary
  equityCurve : { date: string; equity: number }[]
  byPair      : { symbol: string; trades: number; wins: number; losses: number; winrate: number; pnl: number }[]
  monthly     : { month: string; trades: number; wins: number; losses: number; pnl: number; winrate: number }[]
}
