// src/index.js — Trading Signal API Server
require('dotenv').config()
const express   = require('express')
const cors      = require('cors')
const helmet    = require('helmet')
const morgan    = require('morgan')
const rateLimit = require('express-rate-limit')
const { PrismaClient } = require('@prisma/client')
const logger    = require('./utils/logger')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const prisma = new PrismaClient()
const app    = express()
const PORT   = process.env.PORT || 4000

// ─── Trust proxy (for rate limiting behind Nginx/Railway) ─────────────────────
app.set('trust proxy', 1)

// ─── Security middleware ───────────────────────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin : process.env.CORS_ORIGIN?.split(',').map(s => s.trim()) ?? '*',
  methods: ['GET','POST','PATCH','DELETE','OPTIONS']
}))
app.use(express.json({ limit: '512kb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }))

// ─── Rate limiting ─────────────────────────────────────────────────────────────
const webhookLimiter = rateLimit({ windowMs: 60_000, max: 60,  message: { error: 'Rate limit exceeded' } })
const apiLimiter     = rateLimit({ windowMs: 60_000, max: 300, message: { error: 'Rate limit exceeded' } })

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/webhook', webhookLimiter, require('./routes/webhook'))
app.use('/signals', apiLimiter,     require('./routes/signals'))
app.use('/stats',   apiLimiter,     require('./routes/stats'))

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ok', db: 'connected', uptime: Math.floor(process.uptime()), ts: new Date() })
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' })
  }
})

app.get('/', (_, res) => res.json({ name: 'Trading Signal API', version: '2.0.0' }))

// ─── Error handling ───────────────────────────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

// ─── Start ────────────────────────────────────────────────────────────────────
;(async () => {
  try {
    await prisma.$connect()
    logger.info('PostgreSQL connected ✓')
    app.listen(PORT, () => {
      logger.info(`🚀 API ready on :${PORT}`)
      logger.info(`📡 Webhook → POST http://localhost:${PORT}/webhook/tradingview`)
    })
  } catch (err) {
    logger.error('Startup failed', { error: err.message })
    process.exit(1)
  }
})()

process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0) })
process.on('unhandledRejection', r => logger.error('Unhandled rejection', { r }))
