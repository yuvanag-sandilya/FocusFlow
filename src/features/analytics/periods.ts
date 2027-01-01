import { dayKey, localDay, shift } from '../planner/schedule.ts'

export const presets = ['Today', 'Last 7 days', 'Last 30 days', 'Last 90 days', 'This year', 'Custom range'] as const
export type Preset = typeof presets[number]
export interface Range { from: string; to: string }

const lengths = {'Today':1, 'Last 7 days':7, 'Last 30 days':30, 'Last 90 days':90}

export function rangeFor(preset: Preset, today: string, custom: Range = {from:today,to:today}): Range {
  if (preset === 'Custom range') return custom
  if (preset === 'This year') return { from: today.slice(0, 4) + '-01-01', to: today }
  const days = lengths[preset]
  return { from: shift(today, 1 - days), to: today }
}

// Calendar day count is independent of clock changes in the local time zone.
const ordinal = (date: string) => Date.parse(date + 'T00:00Z') / 86400000
export const dayCount = ({from, to}: Range) => ordinal(to) - ordinal(from) + 1
export const midnight = (date: string) => new Date(date + 'T00:00').getTime()

export function validRange(range: Range, today: string) {
  // The planner uses four-digit local year keys for date comparisons.
  return range.from.length === 10 && range.to.length === 10 && range.to <= today &&
    dayCount(range) > 0 && Number.isFinite(midnight(previousRange(range).from))
}

export function previousRange(range: Range) {
  return {from: shift(range.from, -dayCount(range)), to: shift(range.from, -1)}
}

const shortDate = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric'})
const fullDate = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', year:'numeric'})
const weekday = new Intl.DateTimeFormat('en-US', {weekday:'short'})
const month = new Intl.DateTimeFormat('en-US', {month:'short'})

export function rangeLabel({from, to}: Range) {
  const first = localDay(from)
  const last = fullDate.format(localDay(to))
  if (from === to) return last
  const format = from.slice(0,4) === to.slice(0,4) ? shortDate : fullDate
  return format.format(first) + ' – ' + last
}

export function createTimeline(range: Range) {
  const days = dayCount(range)
  const unit = days === 1 ? 'Hourly' : days <= 31 ? 'Daily' : days <= 120 ? 'Weekly' : 'Monthly'
  const point = (label: string, detail: string) => ({
    label, detail, focused:0, away:0, distractions:0, completed:0, planned:0, days:1,
  })
  const points: ReturnType<typeof point>[] = []
  const byDate = new Map<string, ReturnType<typeof point>>()
  const key = (date: string) => unit === 'Monthly' ? date.slice(0,7) : date
  if (unit === 'Hourly') {
    for (let h = 0; h < 24; h++) {
      const hour = (h % 12 || 12) + (h < 12 ? ' AM' : ' PM')
      points.push(point(hour, rangeLabel(range) + ' · ' + hour))
    }
  } else if (unit === 'Monthly') {
    // Generate one point per calendar month, including partial first and last months.
    for (let from = range.from; from <= range.to;) {
      const d = localDay(from)
      const label = month.format(d) + (days > 335 ? ' ’' + from.slice(2,4) : '')
      d.setMonth(d.getMonth() + 1, 1)
      const next = dayKey(d)
      const part = {from, to:next > range.to ? range.to : shift(next,-1)}
      const bucket = {...point(label, rangeLabel(part)), days:dayCount(part)}
      points.push(bucket)
      byDate.set(key(from), bucket)
      from = next
    }
  } else {
    const step = unit === 'Weekly' ? 7 : 1
    for (let i = 0; i < days; i += step) {
      const from = shift(range.from,i)
      const size = Math.min(step, days - i)
      const label = (days <= 7 ? weekday : shortDate).format(localDay(from))
      const bucket = {...point(label, rangeLabel({from,to:shift(from,size - 1)})), days:size}
      points.push(bucket)
      for (let j = 0; j < size; j++) byDate.set(shift(from,j), bucket)
    }
  }

  function at(time: number) {
    const d = new Date(time)
    return unit === 'Hourly' ? points[d.getHours()] : byDate.get(key(dayKey(d)))!
  }

  // Recorded intervals use elapsed milliseconds. Split at local boundaries, including repeated hours.
  function record(key: 'focused'|'away', start: number, end: number) {
    for (let t = start; t < end;) {
      const d = new Date(t)
      const next = unit === 'Hourly'
        ? t + 3600000 - d.getMinutes()*60000 - d.getSeconds()*1000 - d.getMilliseconds()
        : d.setHours(24,0,0,0)
      const stop = Math.min(next, end)
      at(t)[key] += stop - t
      t = stop
    }
  }

  // The planner stores wall-clock seconds, even on a daylight saving transition.
  function plan(date: string, start: number, seconds: number) {
    if (unit !== 'Hourly') {
      byDate.get(key(date))!.planned += seconds * 1000
      return
    }
    for (let t = start; t < start + seconds;) {
      const hour = Math.floor(t / 3600)
      const stop = Math.min(start + seconds, (hour + 1) * 3600)
      points[hour].planned += (stop - t) * 1000
      t = stop
    }
  }
  return {points, unit, at, record, plan}
}

export type Point = ReturnType<typeof createTimeline>['points'][number]
