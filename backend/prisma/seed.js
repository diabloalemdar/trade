// prisma/seed.js — realistic sample data
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const SYMBOLS    = ['XAUUSD','EURUSD','GBPUSD','USDJPY','BTCUSDT','ETHUSD','NVDA','AAPL','SPX500']
const TIMEFRAMES = ['5','15','60','240','D']
// Weighted: more wins than losses for realistic win-rate of ~62%
const STATUS_POOL = ['win','win','win','win','loss','loss','loss','active','win','win','cancelled']

const rand = (min, max) => Math.random() * (max - min) + min
const randInt = (min, max) => Math.floor(rand(min, max))
const randItem = arr => arr[randInt(0, arr.length)]

const subtractDays = days => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(randInt(0, 24), randInt(0, 60), 0, 0)
  return d
}

async function main() {
  console.log('🌱 Seeding database with sample signals…')
  await prisma.signal.deleteMany()
  await prisma.webhookLog.deleteMany()
  await prisma.backtestSnapshot.deleteMany()

  const records = []

  for (let i = 0; i < 160; i++) {
    const sym       = randItem(SYMBOLS)
    const type      = Math.random() > 0.5 ? 'BUY' : 'SELL'
    const base      = sym === 'XAUUSD' ? rand(2200, 2400)
                    : sym === 'BTCUSDT' ? rand(55000, 72000)
                    : sym === 'ETHUSD'  ? rand(2800, 4000)
                    : sym === 'NVDA'    ? rand(700, 950)
                    : sym === 'AAPL'    ? rand(160, 220)
                    : rand(0.85, 1.15)  // forex
    const atr       = base * rand(0.002, 0.006)
    const sl        = type === 'BUY' ? base - atr * 1.5 : base + atr * 1.5
    const tp        = type === 'BUY' ? base + atr * 2.5 : base - atr * 2.5
    const conf      = randInt(60, 96)
    const status    = randItem(STATUS_POOL)
    const daysAgo   = randInt(0, 90)
    const createdAt = subtractDays(daysAgo)

    let pnl = null, rr = null, closedPrice = null, closedAt = null

    if (status === 'win') {
      closedPrice = tp * (1 + rand(-0.0005, 0.001))
      pnl = type === 'BUY' ? closedPrice - base : base - closedPrice
      rr  = Math.abs(pnl / Math.abs(base - sl))
      closedAt = new Date(createdAt.getTime() + rand(3600, 86400) * 1000)
    } else if (status === 'loss') {
      closedPrice = sl * (1 + rand(-0.001, 0.0005))
      pnl = type === 'BUY' ? closedPrice - base : base - closedPrice
      rr  = Math.abs(pnl / Math.abs(base - sl))
      closedAt = new Date(createdAt.getTime() + rand(1800, 43200) * 1000)
    }

    records.push({
      symbol     : sym,
      timeframe  : randItem(TIMEFRAMES),
      signalType : type,
      entryPrice : +base.toFixed(4),
      stopLoss   : +sl.toFixed(4),
      takeProfit : +tp.toFixed(4),
      confidence : conf,
      status,
      pnl        : pnl   ? +pnl.toFixed(4)         : null,
      rr         : rr    ? +rr.toFixed(3)           : null,
      closedPrice: closedPrice ? +closedPrice.toFixed(4) : null,
      closedAt,
      createdAt,
      updatedAt  : closedAt ?? createdAt
    })
  }

  await prisma.signal.createMany({ data: records })

  const total  = await prisma.signal.count()
  const wins   = await prisma.signal.count({ where: { status: 'win' } })
  const losses = await prisma.signal.count({ where: { status: 'loss' } })
  console.log(`✅  Created ${total} signals — ${wins}W / ${losses}L — WR ${((wins/(wins+losses))*100).toFixed(1)}%`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
