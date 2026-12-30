export type Interval = { start: number; end?: number }

export interface Session {
  subject: string
  task?: string
  taskId?: string
  subjectId?: string
  start: number
  goal: number
  interruptions: Interval[]
}

export type RecordEntry = Session & { end: number; focused: number; away: number }

export function measure(session: Session, now: number) {
  const last = session.interruptions.at(-1)
  const paused = last !== undefined && last.end === undefined
  const current = paused ? Math.max(0, now - last.start) : 0
  const away = session.interruptions.reduce(
    (sum, { start, end }) => sum + Math.max(0, (end ?? now) - start), 0,
  )
  const focused = Math.min(session.goal, Math.max(0, now - session.start - away))
  return { paused, current, away, focused, total: focused + away, complete: focused === session.goal }
}

function closeInterval(session: Session, now: number) {
  return session.interruptions.map(item => item.end === undefined
    ? { ...item, end: Math.max(item.start, now) } : item)
}

export function toggleDistraction(session: Session, now: number): Session {
  const { paused, complete } = measure(session, now)
  if (complete) return session
  return {
    ...session,
    interruptions: paused ? closeInterval(session, now) : [...session.interruptions, { start: now }],
  }
}

export function finish(session: Session, now: number): RecordEntry {
  const { focused, away, total } = measure(session, now)
  // A throttled tab may wake long after the goal was reached.
  const end = session.start + total
  return { ...session, focused, away, end, interruptions: closeInterval(session, end) }
}

export function clock(ms: number) {
  const seconds = Math.floor(ms / 1000)
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600))
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}
