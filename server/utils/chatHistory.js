export const MAX_HISTORY_ENTRIES = 30
export const MAX_HISTORY_BYTES = 65536

const isWithinLimits = (history) =>
  history.length <= MAX_HISTORY_ENTRIES &&
  Buffer.byteLength(JSON.stringify(history), 'utf8') <= MAX_HISTORY_BYTES

const startsWithUserQuestion = (entry) =>
  entry.role === 'user' && entry.parts.some(part => typeof part.text === 'string')

export const trimHistory = (history) => {
  let trimmed = history

  while (!isWithinLimits(trimmed)) {
    const nextQuestion = trimmed.findIndex(
      (entry, index) => index > 0 && startsWithUserQuestion(entry)
    )
    if (nextQuestion === -1) return []
    trimmed = trimmed.slice(nextQuestion)
  }

  return trimmed
}
