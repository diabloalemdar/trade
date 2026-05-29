// src/utils/logger.js
const winston = require('winston')
const path    = require('path')
const fs      = require('fs')

const logsDir = path.join(process.cwd(), 'logs')
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true })

const { combine, timestamp, printf, colorize, errors } = winston.format

const fmt = printf(({ level, message, timestamp, stack }) =>
  `${timestamp} [${level.toUpperCase().padEnd(5)}] ${stack || message}`
)

const logger = winston.createLogger({
  level : process.env.LOG_LEVEL || 'info',
  format: combine(errors({ stack: true }), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), fmt),
  transports: [
    new winston.transports.Console({
      format: combine(colorize({ all: true }), errors({ stack: true }),
                      timestamp({ format: 'HH:mm:ss' }), fmt)
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level   : 'error',
      maxsize : 5_242_880,
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'app.log'),
      maxsize : 10_485_760,
      maxFiles: 3
    })
  ]
})

module.exports = logger
