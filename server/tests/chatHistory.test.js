import test from 'node:test'
import assert from 'node:assert/strict'
import { trimHistory, MAX_HISTORY_ENTRIES, MAX_HISTORY_BYTES } from '../utils/chatHistory.js'

const turn = (question, answer = 'answer') => [
  { role: 'user', parts: [{ text: question }] },
  { role: 'model', parts: [{ functionCall: { name: 'search_gyms', args: {} } }] },
  { role: 'user', parts: [{ functionResponse: { name: 'search_gyms', response: {} } }] },
  { role: 'model', parts: [{ text: answer }] }
]

test('trimHistory leaves short conversations unchanged', () => {
  const history = [...turn('one'), ...turn('two')]
  assert.deepEqual(trimHistory(history), history)
})

test('trimHistory drops the oldest whole turns and keeps the latest', () => {
  const history = Array.from({ length: 12 }, (_, i) => turn(`question ${i}`)).flat()
  const trimmed = trimHistory(history)

  assert.ok(trimmed.length <= MAX_HISTORY_ENTRIES)
  assert.equal(trimmed.length, 28)
  assert.equal(trimmed[0].parts[0].text, 'question 5')
  assert.deepEqual(trimmed.slice(-4), turn('question 11'))
})

test('trimHistory enforces the byte limit', () => {
  const history = Array.from({ length: 5 }, (_, i) => turn(`question ${i}`, 'x'.repeat(20000))).flat()
  const trimmed = trimHistory(history)

  assert.ok(Buffer.byteLength(JSON.stringify(trimmed)) <= MAX_HISTORY_BYTES)
  assert.equal(trimmed[0].parts[0].text, 'question 2')
})

test('trimHistory starts fresh when a single turn is too large', () => {
  assert.deepEqual(trimHistory(turn('big', 'x'.repeat(MAX_HISTORY_BYTES))), [])
})
