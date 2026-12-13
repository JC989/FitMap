export const isValidId = (value) => {
    if (typeof value !== 'number' && typeof value !== 'string') {
      return false
    }

    if (typeof value === 'string' && !/^\d+$/.test(value)) {
      return false
    }

    const id = Number(value)

    return Number.isInteger(id) && id > 0 && id <= 2147483647
  }

  export const isValidBody = (body) => {
    return body !== null &&
      typeof body === 'object' &&
      !Array.isArray(body)
  }

  export const isValidString = (value, maxLength) => {
    return typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= maxLength
  }

  export const isValidDate = (value) => {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false
    }

    if (value.startsWith('0000-')) return false

    const date = new Date(`${value}T00:00:00Z`)

    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
  }

  export const isValidFee = (value) => {
    if (typeof value !== 'number' && typeof value !== 'string') {
      return false
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
      return false
    }

    const fee = Number(value)

    return Number.isFinite(fee) &&
      fee >= 0 &&
      fee <= 99999999.99
  }
