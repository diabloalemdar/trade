// src/routes/webhook.js
const express        = require('express')
const { z }          = require('zod')
const router         = express.Router()
const { PrismaClient } = require('@prisma/client')
const { createSignal } = require('../services/signalService')
const logger         = require('../utils/logger')

const prisma = new PrismaClient()

// ─── Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({
  symbol    : z.string().min(1).max(20),
  signal    : z.string().refine(v => ['BUY','SELL'].includes(v.toUpperCase()), 'Must be BUY or SELL'),
  price     : z.union([z.string(), z.number()]),
  timeframe : z.string().optional().default('UNKNOWN'),
  confidence: z.union([z.string(), z.number()]).optional(),
  sl        : z.union([z.string(), z.number()]).optional(),
  tp        : z.union([z.string(), z.number()]).optional()
})

// ─── POST /webhook/tradingview ────────────────────────────────────────────────
router.post('/tradingview', async (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress

  // Secret check
  if (process.env.WEBHOOK_SECRET) {
    const provided = req.headers['x-webhook-secret'] || req.query.secret
    if (provided !== process.env.WEBHOOK_SECRET) {
      logger.warn(`Unauthorized webhook from ${ip}`)
      return res.status(401).json({ error: 'Unauthorized' })
    }
  }

  // Accept both raw JSON and stringified JSON (TradingView sends JSON string)
  let body = req.body
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch {
      return res.status(400).json({ error: 'Invalid JSON' })
    }
  }

  logger.info(`Webhook from ${ip}`, { symbol: body?.symbol, signal: body?.signal })

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    await prisma.webhookLog.create({
      data: { payload: body, ip, processed: false, error: JSON.stringify(parsed.error.flatten()) }
    }).catch(() => {})
    return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() })
  }

  try {
    const signal = await createSignal(parsed.data)
    await prisma.webhookLog.create({ data: { payload: body, ip, processed: true } }).catch(() => {})
    return res.status(201).json({ success: true, signal })
  } catch (err) {
    logger.error('Webhook processing error', { error: err.message })
    return res.status(500).json({ error: 'Internal error' })
  }
})

// ─── GET /webhook/logs ────────────────────────────────────────────────────────
router.get('/logs', async (req, res) => {
  try {
    const logs = await prisma.webhookLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 })
    res.json({ logs })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
