
export const handleControllerError = (res, error) => {
  if (error.code === '23505') {
    return res.status(409).json({
      error: 'Record already exists'
    })
  }

  if (error.code === '23503') {
    return res.status(409).json({
      error: 'Related record conflict'
    })
  }

  const invalidInputCodes = [
    '23502',
    '23514',
    '22P02',
    '22001',
    '22003',
    '22007',
    '22008'
  ]

  if (invalidInputCodes.includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid request data'
    })
  }

  console.error('Resource controller error:', error.code || error.name)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

