
const SAFE_METHODS = new Set([
  'GET',
  'HEAD',
  'OPTIONS'
])

// Basic security response headers
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')

  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store')
  }

  next()
}

// Protect browser-based state-changing requests
export const protectOrigin = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next()
  }

  const allowedOrigin =
    process.env.CLIENT_ORIGIN || 'http://localhost:5173'

  const origin = req.get('Origin')
  const fetchSite = req.get('Sec-Fetch-Site')

  if (origin && origin !== allowedOrigin) {
    return res.status(403).json({
      error: 'Request origin is not allowed'
    })
  }

  if (!origin && fetchSite === 'cross-site') {
    return res.status(403).json({
      error: 'Cross-site request denied'
    })
  }

  // Allow trusted non-browser API clients while
  // requiring JSON for requests containing a body.
  const hasBody =
    Number(req.get('Content-Length') || 0) > 0 ||
    Boolean(req.get('Transfer-Encoding'))

  if (hasBody && !req.is('application/json')) {
    return res.status(415).json({
      error: 'Content-Type must be application/json'
    })
  }

  next()
}

// Prevent internal errors from reaching API clients
export const handleApiError = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body'
    })
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request body is too large'
    })
  }

  console.error(
    'Unhandled API error:',
    error.code || error.name || 'UnknownError'
  )

  return res.status(500).json({
    error: 'Internal server error'
  })
}
