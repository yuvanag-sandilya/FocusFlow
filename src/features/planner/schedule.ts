export interface Block {
  id: string
  date: string
  start: number // minutes since local midnight
  minutes: number
  taskId?: string
  subjectId: string
  title: string
  kind: 'Study' | 'Exam' | 'Deadline'
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const timeOf = (n: number) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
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
  return a.date === b.date && a.start < b.start + b.minutes && b.start < a.start + a.minutes
}

export function validate(blocks: Block[], existing: Block[]) {
  for (const block of blocks) {
    if (block.start < 0 || block.minutes < 1 || block.start + block.minutes > 1440)
      return 'Choose a time and length that fit within one day.'
    if (existing.some(item => item.id !== block.id && overlaps(block, item)))
      return 'Another block overlaps on ' + block.date + '. Choose a different time.'
  }
  return ''
}

export function upcoming(blocks: Block[], now: Date) {
  const today = dayKey(now)
  const minutes = now.getHours()*60 + now.getMinutes()
  return blocks.filter(b => b.date > today || (b.date === today && b.start + b.minutes > minutes))
    .sort((a,b) => a.date.localeCompare(b.date) || a.start - b.start)
}
