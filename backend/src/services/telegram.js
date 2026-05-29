// src/services/telegram.js
const TelegramBot = require('node-telegram-bot-api')
const logger      = require('../utils/logger')

// ─── Init ─────────────────────────────────────────────────────────────────────
let bot = null
const initBot = () => {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    logger.warn('TELEGRAM_BOT_TOKEN not set — Telegram disabled')
    return null
  }
  return new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false })
}
bot = initBot()

// ─── Helpers ──────────────────────────────────────────────────────────────────
const p = (n, d = 4) => Number(n).toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: d
})

const bar = (v, w = 10) => {
  const f = Math.round((v / 100) * w)
  return '█'.repeat(f) + '░'.repeat(w - f)
}

const rr = (entry, sl, tp) => Math.abs(
  (tp - entry) / (entry - sl)
).toFixed(2)

// ─── Message Builders ─────────────────────────────────────────────────────────
const buildSignalMsg = (sig) => {
  const isBuy   = sig.signalType === 'BUY'
  const head    = isBuy ? '🚀 *BUY SIGNAL* 📈' : '🔻 *SELL SIGNAL* 📉'
  const rrRatio = rr(sig.entryPrice, sig.stopLoss, sig.takeProfit)

  return [
    head,
    '━━━━━━━━━━━━━━━━━━━━',
    `💎 *Symbol*    \\| \`${sig.symbol}\``,
    `⏱  *Timeframe* \\| \`${sig.timeframe}\``,
    '━━━━━━━━━━━━━━━━━━━━',
    `💰 *Entry*     \\| \`${p(sig.entryPrice)}\``,
    `🛑 *Stop Loss* \\| \`${p(sig.stopLoss)}\``,
    `🎯 *Take Profit*\\| \`${p(sig.takeProfit)}\``,
    `📊 *R/R Ratio* \\| \`${rrRatio}R\``,
    '━━━━━━━━━━━━━━━━━━━━',
    `🔥 *Confidence* ${sig.confidence}%`,
    `\`${bar(sig.confidence)} ${sig.confidence}%\``,
    '━━━━━━━━━━━━━━━━━━━━',
    `🆔 \`${sig.id}\``,
    `🕐 ${new Date(sig.createdAt).toUTCString()}`
  ].join('\n')
}

const buildStatusMsg = (sig) => {
  const icons = { win: '✅', loss: '❌', cancelled: '🚫' }
  const pnlTxt = sig.pnl != null
    ? `\n💵 *PnL* \\| \`${sig.pnl > 0 ? '+' : ''}${p(sig.pnl)}\``
    : ''

  return [
    `${icons[sig.status] || '📋'} *SIGNAL CLOSED*`,
    '━━━━━━━━━━━━━━━━━━━━',
    `💎 *Symbol* \\| \`${sig.symbol}\``,
    `📊 *Status* \\| \`${sig.status.toUpperCase()}\``,
    pnlTxt,
    `🆔 \`${sig.id}\``
  ].join('\n')
}

// ─── Retry Send ───────────────────────────────────────────────────────────────
const sendMsg = async (chatId, text, retries = 3) => {
  if (!bot) return
  for (let i = 1; i <= retries; i++) {
    try {
      await bot.sendMessage(chatId, text, {
        parse_mode              : 'MarkdownV2',
        disable_web_page_preview: true
      })
      logger.info(`Telegram → ${chatId} ✓`)
      return
    } catch (err) {
      logger.warn(`Telegram attempt ${i}/${retries}: ${err.message}`)
      if (i < retries) await new Promise(r => setTimeout(r, 1500 * i))
    }
  }
  logger.error(`Telegram → ${chatId} failed after ${retries} attempts`)
}

const broadcast = async (text) => {
  const ids = (process.env.TELEGRAM_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean)
  if (!ids.length) return logger.warn('No TELEGRAM_CHAT_IDS configured')
  for (const id of ids) await sendMsg(id, text)
}

// ─── Public API ───────────────────────────────────────────────────────────────
module.exports = {
  notifySignal : (sig) => broadcast(buildSignalMsg(sig)).catch(e => logger.error(e.message)),
  notifyStatus : (sig) => broadcast(buildStatusMsg(sig)).catch(e => logger.error(e.message))
}
