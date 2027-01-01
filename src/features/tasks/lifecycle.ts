import type { Task, Workspace } from '../../data/workspace'
import { dayKey, shift } from '../planner/schedule.ts'

export const tabs = ['Active','Completed','Archived'] as const

export function taskGroup(task: Task, today: Date, sampleDate: string) {
  if (!task.done) return 'Active'
  const date = dayKey(new Date(task.completedOn ?? sampleDate))
  return date <= shift(dayKey(today), -30) ? 'Archived' : 'Completed'
}

// Session records are snapshots. Removing a task must not interrupt a timer or rewrite its history.
export function removeTask(data: Workspace, id: string, removeBlocks = false): Workspace {
  if (!data.tasks.some(task => task.id === id)) return data
  const tasks = data.tasks.filter(task => task.id !== id)
  const blocks = removeBlocks
    ? data.blocks.filter(block => block.taskId !== id)
    : data.blocks.map(block => block.taskId === id ? {...block, taskId: undefined} : block)
  return {...data, tasks, blocks}
}
