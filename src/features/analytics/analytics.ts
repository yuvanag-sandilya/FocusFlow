import { colors, type Subject, type Workspace } from '../../data/workspace.ts'
import type { RecordEntry } from '../focus/session.ts'
import { dayKey, nextDate, shift } from '../planner/schedule.ts'
import { createTimeline, dayCount, midnight, previousRange, type Range } from './periods.ts'

export const completed = (entry: RecordEntry) => entry.focused >= entry.goal
export const ratio = (value: number, divisor: number) => divisor > 0 ? value / divisor : null
export const perHour = (count: number, focused: number) => ratio(count * 3600000, focused)

// Validate the timer's elapsed-time invariant before allocating time to local dates.
// A missing interval must never turn distracted time into focused time.
function hasTimeline(entry: RecordEntry) {
  if (!entry || typeof entry.subject !== 'string' || !Array.isArray(entry.interruptions) ||
      ![entry.start, entry.end, entry.goal, entry.focused, entry.away].every(Number.isFinite) ||
      entry.goal <= 0 || entry.focused < 0 || entry.focused > entry.goal) return false
  let cursor = entry.start
  let away = 0
  for (const gap of entry.interruptions) {
    if (!gap || gap.end == null || gap.start < cursor || gap.end < gap.start || gap.end > entry.end) return false
    away += gap.end - gap.start
    cursor = gap.end
  }
  return away === entry.away && entry.end - entry.start === entry.focused + away
}

export function catalog(data: Workspace) {
  const history = data.history.filter(hasTimeline)
  const subjects = new Map<string, Subject>()
  for (const s of [...data.subjects, ...data.archivedSubjects.map(f => f.subject)]) subjects.set(s.id,s)
  const names = new Map<string, string[]>()
  for (const s of subjects.values()) names.set(s.name, [...names.get(s.name) ?? [], s.id])
  function key(entry: RecordEntry) {
    const matches = names.get(entry.subject)
    return entry.subjectId ?? (matches?.length === 1 ? matches[0] : 'history:' + entry.subject)
  }
  for (const entry of history) {
    const id = key(entry)
    if (!subjects.has(id)) subjects.set(id, {id, name:entry.subject, color:colors[subjects.size % colors.length]})
  }
  return {subjects, key, history, skipped:data.history.length - history.length}
}

export type Catalog = ReturnType<typeof catalog>
export type SubjectStats = Subject & {focused: number; sessions: number; distractions: number}

function summarize(index: Catalog, subject: string, range: Range,
  timeline?: ReturnType<typeof createTimeline>) {
  const from = midnight(range.from)
  const until = midnight(shift(range.to, 1))
  const sessions: RecordEntry[] = []
  const subjects = new Map<string, SubjectStats>()
  const worked = new Set<string>()
  let focused = 0, away = 0, distractions = 0, goals = 0, clean = 0
  let runs = 0, interruptions = 0, longestRun = 0, longestAway = 0

  for (const entry of index.history) {
    if (entry.start >= until || entry.end <= from) continue
    const id = index.key(entry)
    if (subject && subject !== id) continue
    sessions.push(entry)
    const row = subjects.get(id) ?? {...index.subjects.get(id)!, focused:0, sessions:0, distractions:0}
    subjects.set(id, row)
    row.sessions++

    // Sessions ending at midnight belong to the day of the last elapsed millisecond.
    const last = Math.max(entry.start, entry.end - 1)
    if (last < until) {
      if (completed(entry)) {
        goals++
        if (timeline) timeline.at(last).completed++
      }
      if (!entry.interruptions.length) clean++
    }

    function addRun(start: number, end: number) {
      const a = Math.max(start, from), b = Math.min(end, until)
      if (a >= b) return
      runs++
      focused += b - a
      row.focused += b - a
      longestRun = Math.max(longestRun, b - a)
      timeline?.record('focused', a, b)
      if (entry.taskId) worked.add(entry.taskId)
    }

    let cursor = entry.start
    for (const gap of entry.interruptions) {
      addRun(cursor, gap.start)
      cursor = gap.end ?? entry.end
      const start = Math.max(gap.start, from), end = Math.min(cursor, until)
      // Count each start once, but allocate duration on both sides of the boundary.
      const startsHere = gap.start >= from && gap.start < until
      if (startsHere) {
        distractions++
        row.distractions++
        if (timeline) timeline.at(gap.start).distractions++
      }
      if (end > start || startsHere) {
        interruptions++
        away += end - start
        longestAway = Math.max(longestAway, end - start)
        timeline?.record('away', start, end)
      }
    }
    addRun(cursor, entry.end)
  }
  return {
    sessions, subjects:[...subjects.values()].sort((a,b) => b.focused - a.focused), worked,
    focused, away, distractions, completed:goals, clean, daily:focused / dayCount(range),
    averageRun:ratio(focused, runs), longestRun:runs ? longestRun : null,
    averageAway:ratio(away, interruptions), longestAway:interruptions ? longestAway : null,
    frequency:perHour(distractions, focused),
  }
}

function studyPlan(data: Workspace, range: Range, subject: string, worked: Set<string>,
  timeline: ReturnType<typeof createTimeline>) {
  const scheduled = new Set<string>()
  let planned = 0
  // Only active Planner occurrences contribute. Session goals and task estimates are separate.
  for (const block of data.blocks) {
    if (block.kind !== 'Study' || (subject && block.subjectId !== subject)) continue
    let date = nextDate(block, range.from)
    while (date && date <= range.to) {
      planned += block.seconds * 1000
      timeline.plan(date, block.startSeconds, block.seconds)
      if (block.taskId) scheduled.add(block.taskId)
      date = block.repeat ? nextDate(block, shift(date, 1)) : undefined
    }
  }

  let done = 0, partial = 0, total = 0
  const tasks = [...data.tasks, ...data.archivedSubjects.flatMap(f => f.tasks)]
  for (const task of tasks) {
    if (subject && task.subjectId !== subject) continue
    const date = task.done && task.completedOn ? dayKey(new Date(task.completedOn)) : null
    const finished = date && date >= range.from && date <= range.to
    if (!finished && !scheduled.has(task.id) && !worked.has(task.id)) continue
    total++
    if (finished) done++
    else if (worked.has(task.id) && (!task.done || (date && date > range.to))) partial++
  }
  return {planned, done, partial, total, rate:ratio(done * 100, total)}
}

export function analyze(data: Workspace, index: Catalog, subject: string, range: Range) {
  const timeline = createTimeline(range)
  const current = summarize(index, subject, range, timeline)
  const previous = summarize(index, subject, previousRange(range))
  const plan = studyPlan(data, range, subject, current.worked, timeline)
  return {current, previous, plan, points:timeline.points, unit:timeline.unit}
}

export type Report = ReturnType<typeof analyze>

export function comparison(value: number, baseline: number, lowerIsBetter: boolean) {
  const delta = value - baseline
  return {
    direction: Math.sign(delta),
    improvement: lowerIsBetter ? delta < 0 : delta > 0,
    percent: ratio(Math.abs(delta) * 100, baseline),
  }
}
