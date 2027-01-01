import { DAY, MAX_BLOCK } from '../../ui/time.ts'
export { timeOf } from '../../ui/time.ts'

export interface Block {
  id: string
  date: string
  startSeconds: number // seconds since local midnight
  seconds: number
  taskId?: string
  subjectId: string
  title: string
  kind: 'Study' | 'Exam' | 'Deadline'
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

export function overlaps(a: Block, b: Block) {
  return a.date === b.date && a.startSeconds < b.startSeconds + b.seconds && b.startSeconds < a.startSeconds + a.seconds
}

export function validate(blocks: Block[], existing: Block[]) {
  for (const block of blocks) {
    if (block.startSeconds < 0 || block.seconds < 1 || block.seconds > MAX_BLOCK || block.startSeconds + block.seconds > DAY)
      return 'Choose a time and length that fit within one day.'
    if (existing.some(item => item.id !== block.id && overlaps(block, item)))
      return 'Another block overlaps on ' + block.date + '. Choose a different time.'
  }
  return ''
}

export function upcoming(blocks: Block[], now: Date) {
  const today = dayKey(now)
  const seconds = now.getHours()*3600 + now.getMinutes()*60 + now.getSeconds()
  return blocks.filter(b => b.date > today || (b.date === today && b.startSeconds + b.seconds > seconds))
    .sort((a,b) => a.date.localeCompare(b.date) || a.startSeconds - b.startSeconds)
}
