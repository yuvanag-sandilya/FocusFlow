import { DAY, MAX_BLOCK } from '../../ui/time.ts'
import type { Subject } from '../../data/workspace.ts'
export { timeOf } from '../../ui/time.ts'

export const blockKinds = ['Study', 'Fixed event', 'Break', 'Other'] as const
const colors = { 'Fixed event': '#858890', Break: '#22ad5c', Other: '#e29823' }

export interface Repeat {
  days: number[] // Local weekdays, Sunday = 0
  until?: string
  skip?: string[]
}

export interface Block {
  repeat?: Repeat
  unscheduled?: boolean
  id: string
  date: string
  startSeconds: number // seconds since local midnight
  seconds: number
  taskId?: string
  subjectId?: string
  title: string
  kind: typeof blockKinds[number]
}

export function blockColor({kind, subjectId}: Pick<Block, 'kind'|'subjectId'>, subjects: Subject[]) {
  return kind === 'Study' ? subjects.find(s => s.id === subjectId)?.color ?? 'var(--muted)' : colors[kind]
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date) => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-')
export const localDay = (date: string) => new Date(date + 'T12:00:00')

export function shift(date: string, days: number) {
  const d = localDay(date)
  d.setDate(d.getDate() + days)
  return dayKey(d)
}

export function week(date: string) {
  const offset = (localDay(date).getDay() + 6) % 7
  return Array.from({length: 7}, (_, i) => shift(date, i - offset))
}

export function occurs(block: Block, date: string) {
  if (block.unscheduled || date < block.date) return false
  const rule = block.repeat
  if (!rule) return date === block.date
  return (!rule.until || date <= rule.until) && rule.days.includes(localDay(date).getDay()) && !rule.skip?.includes(date)
}

export function onDates(blocks: Block[], dates: string[]) {
  return dates.flatMap(date => blocks.filter(b => occurs(b,date)).map(b => ({...b,date})))
}

// Find the next matching weekday directly, even years into an open-ended series.
export function nextDate(block: Block, from: string): string | undefined {
  if (block.unscheduled) return
  const rule = block.repeat
  if (!rule) return block.date >= from ? block.date : undefined
  if (!rule.days.length) return
  let date = from > block.date ? from : block.date
  while (true) {
    const weekday = localDay(date).getDay()
    date = shift(date,Math.min(...rule.days.map(day => (day-weekday+7)%7)))
    if (rule.until && date > rule.until) return
    if (!rule.skip?.includes(date)) return date
    date = shift(date,1)
  }
}

function timesIntersect(a: Block, b: Block) {
  return a.startSeconds < b.startSeconds + b.seconds && b.startSeconds < a.startSeconds + a.seconds
}

export function overlaps(a: Block, b: Block) {
  return a.date === b.date && timesIntersect(a,b)
}

function conflictDate(a: Block, b: Block) {
  if (a.unscheduled || b.unscheduled || !timesIntersect(a,b)) return
  if (!a.repeat) return occurs(b,a.date) ? a.date : undefined
  if (!b.repeat) return occurs(a,b.date) ? b.date : undefined
  const other = b.repeat
  const common = {
    days:a.repeat.days.filter(day => other.days.includes(day)),
    until:[a.repeat.until,other.until].sort()[0],
    skip:[...a.repeat.skip ?? [],...other.skip ?? []],
  }
  return nextDate({...a,repeat:common},b.date)
}

export function validate(blocks: Block[], existing: Block[]) {
  for (const block of blocks) {
    if (block.unscheduled) continue
    if (block.kind === 'Study' && !block.subjectId) return 'Choose a subject for this study block.'
    if (block.startSeconds < 0 || block.seconds < 1 || block.seconds > MAX_BLOCK || block.startSeconds + block.seconds > DAY)
      return 'Choose a time and length that fit within one day.'
    if (block.repeat && !block.repeat.days.length) return 'Choose at least one day to repeat.'
    if (!nextDate(block,block.date)) return 'Choose a repeat day on or before the end date.'
    for (const item of existing) {
      const date = item.id !== block.id && conflictDate(block,item)
      if (date) return 'Another block overlaps on ' + date + '. Choose a different time.'
    }
  }
  return ''
}

// An occurrence has the series ID and its own calendar date. Edits either skip
// that date or split the series, leaving previous dates unchanged.
export function changeBlock(blocks: Block[], source: Block, replacement?: Block, future = false) {
  const original = blocks.find(b => b.id === source.id)
  const remaining = blocks.filter(b => b !== original)
  if (original?.repeat) {
    const rule = original.repeat
    const repeat = future ? {...rule,until:shift(source.date,-1)} : {...rule,skip:[...rule.skip ?? [],source.date]}
    const retained = {...original,repeat}
    if (nextDate(retained,retained.date)) remaining.push(retained)
  }
  if (!replacement) return {blocks:remaining,error:''}
  const next = {...replacement}
  if (original?.repeat) {
    next.id = crypto.randomUUID()
    if (!future) next.repeat = undefined
  }
  if (next.unscheduled) next.repeat = undefined
  const error = validate([next],remaining)
  return {blocks:error ? blocks : [...remaining,next],error}
}

export function upcoming(blocks: Block[], now: Date) {
  const today = dayKey(now)
  const seconds = now.getHours()*3600 + now.getMinutes()*60 + now.getSeconds()
  // The dashboard shows two entries, which can both be from one series.
  return blocks.flatMap(block => {
    const first = nextDate(block,block.startSeconds + block.seconds > seconds ? today : shift(today,1))
    if (!first) return []
    const second = block.repeat && nextDate(block,shift(first,1))
    return second ? [{...block,date:first},{...block,date:second}] : [{...block,date:first}]
  }).sort((a,b) => a.date.localeCompare(b.date) || a.startSeconds - b.startSeconds)
}
