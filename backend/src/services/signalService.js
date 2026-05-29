// src/services/signalService.js
const { PrismaClient } = require('@prisma/client')
const logger           = require('../utils/logger')
const telegram         = require('./telegram')

const prisma = new PrismaClient()

// ─── Helpers ──────────────────────────────────────────────────────────────────
const calcDefaultSL = (price, type) => type === 'BUY' ? price * 0.9950 : price * 1.0050
const calcDefaultTP = (price, sl, type) => {
  const risk = Math.abs(price - sl)
  return type === 'BUY' ? price + risk * 2.5 : price - risk * 2.5
}

// ─── Create signal from webhook payload ───────────────────────────────────────
const createSignal = async (payload) => {
  const { symbol, signal, price, timeframe, confidence, sl, tp, ...rest } = payload

  const entryPrice  = parseFloat(price)
  const signalType  = signal.toUpperCase()
  const stopLoss    = sl ? parseFloat(sl) : calcDefaultSL(entryPrice, signalType)
  const takeProfit  = tp ? parseFloat(tp) : calcDefaultTP(entryPrice, stopLoss, signalType)
  const confScore   = confidence ? Math.min(100, Math.max(0, parseInt(confidence))) : 70

  const record = await prisma.signal.create({
    data: {
      symbol     : symbol.toUpperCase(),
      timeframe  : timeframe || 'UNKNOWN',
      signalType,
      entryPrice,
      stopLoss,
      takeProfit,
      confidence : confScore,
      metadata   : Object.keys(rest).length ? rest : undefined
    }
  })

  logger.info(`Signal ▸ ${signalType} ${record.symbol} @ ${entryPrice} [${record.id}]`)
  telegram.notifySignal(record)
  return record
}

// ─── Update status ────────────────────────────────────────────────────────────
const updateStatus = async (id, { status, closedPrice, notes }) => {
  const sig = await prisma.signal.findUniqueOrThrow({ where: { id } })

  const cp  = closedPrice ? parseFloat(closedPrice) : null
  const pnl = cp != null
    ? sig.signalType === 'BUY' ? cp - sig.entryPrice : sig.entryPrice - cp
    : null
  const rr = pnl != null
    ? +Math.abs(pnl / Math.abs(sig.entryPrice - sig.stopLoss)).toFixed(3)
    : null

  const updated = await prisma.signal.update({
    where: { id },
    data : {
      status,
      closedPrice: cp,
      closedAt   : ['win','loss','cancelled'].includes(status) ? new Date() : undefined,
      pnl,
      rr,
      notes
    }
  })

  if (['win','loss','cancelled'].includes(status)) telegram.notifyStatus(updated)
  return updated
}

// ─── List signals (paginated + filtered) ──────────────────────────────────────
const listSignals = async ({ page = 1, limit = 25, symbol, signalType, status }) => {
  const where = {}
  if (symbol)     where.symbol     = { contains: symbol.toUpperCase() }
  if (signalType) where.signalType = signalType.toUpperCase()
  if (status)     where.status     = status

  const [total, signals] = await Promise.all([
    prisma.signal.count({ where }),
    prisma.signal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip   : (Math.max(1, page) - 1) * parseInt(limit),
      take   : parseInt(limit)
    })
  ])
  return { signals, total, page: +page, limit: +limit, pages: Math.ceil(total / limit) }
}

// ─── Platform stats ───────────────────────────────────────────────────────────
const getStats = async () => {
  const [total, wins, losses, active, cancelled] = await Promise.all([
    prisma.signal.count(),
    prisma.signal.count({ where: { status: 'win' } }),
    prisma.signal.count({ where: { status: 'loss' } }),
    prisma.signal.count({ where: { status: 'active' } }),
    prisma.signal.count({ where: { status: 'cancelled' } })
  ])

  const closed   = wins + losses
  const winrate  = closed > 0 ? +((wins / closed) * 100).toFixed(2) : 0

  const [pnlAgg, todayAgg] = await Promise.all([
    prisma.signal.aggregate({
      where : { pnl: { not: null } },
      _sum  : { pnl: true },
      _avg  : { pnl: true, rr: true, confidence: true }
    }),
    prisma.signal.aggregate({
      where : {
        createdAt: { gte: new Date(new Date().setHours(0,0,0,0)) },
        pnl: { not: null }
      },
      _sum  : { pnl: true },
      _count: { _all: true }
    })
  ])

  // Per-symbol breakdown
  const bySymbol = await prisma.$queryRaw`
    SELECT
      symbol,
      COUNT(*)::int                                                              AS total,
      COUNT(*) FILTER (WHERE status='win')::int                                 AS wins,
      COUNT(*) FILTER (WHERE status='loss')::int                                AS losses,
      ROUND(
        COUNT(*) FILTER (WHERE status='win')::numeric /
        NULLIF(COUNT(*) FILTER (WHERE status IN ('win','loss')), 0) * 100, 1
      )                                                                          AS winrate,
      ROUND(AVG(pnl)::numeric, 4)                                               AS avg_pnl,
      ROUND(AVG(confidence)::numeric, 0)                                         AS avg_conf
    FROM signals
    GROUP BY symbol
    ORDER BY total DESC
    LIMIT 12
  `

  // Last 12 months
  const monthly = await prisma.$queryRaw`
    SELECT
      TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM')   AS month,
      COUNT(*)::int                                           AS total,
      COUNT(*) FILTER (WHERE status='win')::int              AS wins,
      COUNT(*) FILTER (WHERE status='loss')::int             AS losses,
      ROUND(SUM(pnl)::numeric, 4)                            AS net_pnl
    FROM signals
    GROUP BY DATE_TRUNC('month', created_at)
    ORDER BY DATE_TRUNC('month', created_at) DESC
    LIMIT 12
  `

  // Last 30 days
  const daily = await prisma.$queryRaw`
    SELECT
      TO_CHAR(DATE_TRUNC('day', created_at), 'MM-DD')       AS day,
      COUNT(*)::int                                           AS total,
      COUNT(*) FILTER (WHERE status='win')::int              AS wins,
      COUNT(*) FILTER (WHERE status='loss')::int             AS losses,
      ROUND(SUM(pnl)::numeric, 4)                            AS pnl
    FROM signals
    WHERE created_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE_TRUNC('day', created_at)
    ORDER BY DATE_TRUNC('day', created_at) ASC
  `

  return {
    overview: {
      total, wins, losses, active, cancelled, closed,
      winrate,
      netPnl  : +(pnlAgg._sum.pnl  ?? 0).toFixed(4),
      avgPnl  : +(pnlAgg._avg.pnl  ?? 0).toFixed(4),
      avgRR   : +(pnlAgg._avg.rr   ?? 0).toFixed(3),
      avgConf : Math.round(pnlAgg._avg.confidence ?? 0)
    },
    today: {
      signals : todayAgg._count._all,
      pnl     : +(todayAgg._sum.pnl ?? 0).toFixed(4)
    },
    bySymbol,
    monthly : [...monthly].reverse(),
    daily
  }
}

// ─── Backtest ─────────────────────────────────────────────────────────────────
const runBacktest = async ({ symbol, timeframe, limit = 100 } = {}) => {
  const where = { status: { in: ['win','loss'] } }
  if (symbol)    where.symbol    = symbol.toUpperCase()
  if (timeframe) where.timeframe = timeframe

  const trades = await prisma.signal.findMany({
    where, orderBy: { createdAt: 'desc' }, take: +limit
  })
  if (!trades.length) return { error: 'No closed trades found' }

  const wins   = trades.filter(t => t.status === 'win')
  const losses = trades.filter(t => t.status === 'loss')
  const pnls   = trades.filter(t => t.pnl != null).map(t => t.pnl)
  const rrs    = trades.filter(t => t.rr  != null).map(t => t.rr)
  const netPnl = pnls.reduce((a,b) => a+b, 0)

  // Equity curve + drawdown
  let peak = 0, equity = 0, maxDD = 0
  const equityCurve = []
  for (const t of [...trades].reverse()) {
    if (t.pnl != null) {
      equity += t.pnl
      equityCurve.push({ date: t.createdAt, equity: +equity.toFixed(4) })
      if (equity > peak) peak = equity
      const dd = peak - equity
      if (dd > maxDD) maxDD = dd
    }
  }

  // Consecutive streaks
  let maxW = 0, maxL = 0, cur = 0, last = ''
  for (const t of trades) {
    if (t.status === last) cur++; else { cur = 1; last = t.status }
    if (last === 'win'  && cur > maxW) maxW = cur
    if (last === 'loss' && cur > maxL) maxL = cur
  }

  // Per-pair
  const pairMap = {}
  for (const t of trades) {
    if (!pairMap[t.symbol]) pairMap[t.symbol] = { symbol: t.symbol, t: 0, w: 0, l: 0, pnl: 0 }
    pairMap[t.symbol].t++
    if (t.status === 'win')  pairMap[t.symbol].w++
    if (t.status === 'loss') pairMap[t.symbol].l++
    if (t.pnl != null) pairMap[t.symbol].pnl += t.pnl
  }
  const byPair = Object.values(pairMap).map(p => ({
    symbol : p.symbol, trades: p.t, wins: p.w, losses: p.l,
    winrate: p.w > 0 ? +((p.w/p.t)*100).toFixed(1) : 0,
    pnl    : +p.pnl.toFixed(4)
  })).sort((a,b) => b.winrate - a.winrate)

  // Monthly P/L
  const monthMap = {}
  for (const t of trades) {
    const m = t.createdAt.toISOString().slice(0,7)
    if (!monthMap[m]) monthMap[m] = { month: m, trades: 0, wins: 0, losses: 0, pnl: 0 }
    monthMap[m].trades++
    if (t.status === 'win')  monthMap[m].wins++
    if (t.status === 'loss') monthMap[m].losses++
    if (t.pnl != null) monthMap[m].pnl += t.pnl
  }
  const monthly = Object.values(monthMap)
    .map(m => ({ ...m, pnl: +m.pnl.toFixed(4), winrate: m.wins > 0 ? +((m.wins/m.trades)*100).toFixed(1) : 0 }))
    .sort((a,b) => a.month.localeCompare(b.month))

  return {
    summary: {
      totalTrades  : trades.length,
      wins         : wins.length,
      losses       : losses.length,
      winrate      : wins.length > 0 ? +((wins.length/trades.length)*100).toFixed(2) : 0,
      netPnl       : +netPnl.toFixed(4),
      avgPnl       : pnls.length ? +(netPnl/pnls.length).toFixed(4) : 0,
      avgRR        : rrs.length  ? +(rrs.reduce((a,b)=>a+b,0)/rrs.length).toFixed(3) : 0,
      maxWin       : pnls.length ? +Math.max(...pnls).toFixed(4) : 0,
      maxLoss      : pnls.length ? +Math.min(...pnls).toFixed(4) : 0,
      maxDrawdown  : +maxDD.toFixed(4),
      maxConsecWins: maxW,
      maxConsecLoss: maxL
    },
    equityCurve,
    byPair,
    monthly
  }
}

module.exports = { createSignal, updateStatus, listSignals, getStats, runBacktest }
