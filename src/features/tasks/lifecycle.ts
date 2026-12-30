import type { Task } from '../../data/workspace'
import { dayKey, shift } from '../planner/schedule.ts'

export const tabs = ['Active','Completed','Archived'] as const

export function taskGroup(task: Task, today: Date, sampleDate: string) {
  if (!task.done) return 'Active'
  const date = dayKey(new Date(task.completedOn ?? sampleDate))
  return date <= shift(dayKey(today), -30) ? 'Archived' : 'Completed'
}
