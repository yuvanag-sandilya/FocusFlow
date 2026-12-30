import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clock, finish, measure, toggleDistraction, type Session } from '../src/features/focus/session.ts'

const min = 60000
const session: Session = { subject: 'math', start: 0, goal: 120 * min, interruptions: [] }

test('two interruptions and a refresh extend a two-hour session to 130 minutes', () => {
  const interrupted = toggleDistraction(session, 30 * min)
  const restored = JSON.parse(JSON.stringify(interrupted))
  const paused = measure(restored, 34 * min)
  assert.equal(paused.focused, 30 * min)
  assert.equal(paused.current, 4 * min)
  assert.equal(paused.paused, true)
  const resumed = toggleDistraction(restored, 34 * min)
  const second = toggleDistraction(resumed, 90 * min)
  const active = toggleDistraction(second, 96 * min)
  assert.equal(measure(active, 120 * min).complete, false)
  assert.equal(measure(active, 130 * min).complete, true)
  const result = finish(active, 180 * min)
  assert.equal(result.end, 130 * min)
  assert.equal(result.away, 10 * min)
  assert.equal(result.focused, 120 * min)
  assert.deepEqual(result.interruptions.map(i => i.end! - i.start), [4 * min, 6 * min])
})

test('ending while distracted closes the interval even past the wall-clock goal', () => {
  const paused = toggleDistraction(session, min)
  const result = finish(paused, 150 * min)
  assert.equal(result.focused, min)
  assert.equal(result.interruptions[0].end, result.end)
  assert.equal(result.focused + result.away, result.end - result.start)
})

test('a finished session ignores a late interruption', () => {
  assert.equal(toggleDistraction(session, session.goal), session)
  assert.equal(clock(session.goal), '02:00:00')
  assert.equal(clock(59999), '00:59')
})
