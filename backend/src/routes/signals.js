// src/routes/signals.js
const express = require('express')
const { z }   = require('zod')
const router  = express.Router()
const { PrismaClient } = require('@prisma/client')
const { listSignals, updateStatus, runBacktest } = require('../services/signalService')
const logger  = require('../utils/logger')

const prisma = new PrismaClient()

// GET /signals
router.get('/', async (req, res) => {
  try {
    const { page, limit, symbol, signalType, status } = req.query
    const result = await listSignals({ page, limit, symbol, signalType, status })
    res.json(result)
  } catch (err) {
    logger.error('GET /signals', { error: err.message })
    res.status(500).json({ error: err.message })
  }
})

// GET /signals/active
router.get('/active', async (req, res) => {
  try {
    const signals = await prisma.signal.findMany({
      where  : { status: 'active' },
      orderBy: { createdAt: 'desc' }
    })
    res.json({ signals, count: signals.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /signals/backtest
router.get('/backtest', async (req, res) => {
  try {
    const result = await runBacktest(req.query)
    res.json(result)
  } catch (err) {
    logger.error('Backtest error', { error: err.message })
    res.status(500).json({ error: err.message })
  }
})

// GET /signals/:id
router.get('/:id', async (req, res) => {
  try {
    const signal = await prisma.signal.findUnique({ where: { id: req.params.id } })
    if (!signal) return res.status(404).json({ error: 'Signal not found' })
    res.json({ signal })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /signals/:id/status
const patchSchema = z.object({
  status      : z.enum(['active','win','loss','cancelled']),
  closedPrice : z.union([z.string(), z.number()]).optional(),
  notes       : z.string().max(500).optional()
})

router.patch('/:id/status', async (req, res) => {
  const parsed = patchSchema.safeParse(req.body)
  if (!parsed.success)
    return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() })
  try {
    const signal = await updateStatus(req.params.id, parsed.data)
    res.json({ success: true, signal })
  } catch (err) {
    if (err.code === 'P2025' || err.message.includes('No Signal'))
      return res.status(404).json({ error: 'Signal not found' })
    logger.error('PATCH status', { error: err.message })
    res.status(500).json({ error: err.message })
  }
})

// DELETE /signals/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.signal.delete({ where: { id: req.params.id } })
    res.json({ success: true })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Signal not found' })
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
