import { duration } from '../../ui/time.ts'

export const number = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('en-US', {maximumFractionDigits: 1})

export function percent(value: number | null) {
  if (value === null) return '—'
  return value > 0 && value < .1 ? '<0.1%' : number(value) + '%'
}

export function time(ms: number | null, compact = false) {
  if (ms === null) return '—'
  if (ms > 0 && ms < 1000) return '<1s'
  const seconds = Math.floor(ms / 1000)
  return duration(compact && seconds >= 3600 ? Math.floor(seconds / 60) * 60 : seconds)
}
