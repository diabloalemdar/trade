// src/middleware/errorHandler.js
const logger = require('../utils/logger')

const notFound = (req, res, next) => {
  const err = Object.assign(new Error(`Not Found — ${req.method} ${req.originalUrl}`), { status: 404 })
  next(err)
}

const errorHandler = (err, req, res, _next) => {
  const status  = err.status || err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  if (status >= 500) logger.error(message, { stack: err.stack })
  else               logger.warn(message)

  res.status(status).json({
    error  : message,
    status,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  })
}

module.exports = { notFound, errorHandler }
