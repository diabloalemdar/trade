// src/routes/stats.js
const express       = require('express')
const router        = express.Router()
const { getStats }  = require('../services/signalService')
const logger        = require('../utils/logger')

router.get('/', async (req, res) => {
  try {
    const stats = await getStats()
    res.json(stats)
  } catch (err) {
    logger.error('GET /stats', { error: err.message })
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
