import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pool } from '../config/database.js'
import { searchGyms } from '../services/gyms.js'

const paramsFor = async (t, ...args) => {
  const query = t.mock.method(pool, 'query', async () => ({ rows: [] }))
  await searchGyms(...args)
  const params = query.mock.calls[0].arguments[1]
  query.mock.restore()
  return params
}

test('New York City searches cover every borough', async (t) => {
  for (const city of ['New York', 'new york city', 'NYC', ' NY ', 'New York, NY']) {
    const [cities] = await paramsFor(t, city)
    assert.deepEqual(cities,
      ['%New York%', '%Brooklyn%', '%Queens%', '%Bronx%', '%Staten Island%'])
  }
})

test('Manhattan and single boroughs stay narrow', async (t) => {
  assert.deepEqual((await paramsFor(t, 'Manhattan'))[0], ['%New York%'])
  assert.deepEqual((await paramsFor(t, 'Brooklyn, NY'))[0], ['%brooklyn%'])
})

test('Other cities keep partial matching and omitted filters are null', async (t) => {
  assert.deepEqual(await paramsFor(t, 'Jersey'), [['%jersey%'], null, null])
  assert.deepEqual(await paramsFor(t, undefined, 'Park', 'NY'), [null, 'Park', 'NY'])
})
