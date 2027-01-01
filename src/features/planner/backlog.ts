import type { Task, Workspace } from '../../data/workspace.ts'
import { nextDate, type Block } from './schedule.ts'

interface Row {
  key: string
  task?: Task
  block?: Block
  title: string
  seconds: number
}

export function unscheduled({tasks,blocks,backlogOrder}: Workspace, today: string) {
  const active = new Set<string>()
  const rows: Row[] = []
  for (const block of blocks) {
    if (block.taskId && (block.unscheduled || nextDate(block,today))) active.add(block.taskId)
    if (!block.unscheduled) continue
    const task = tasks.find(t=>t.id===block.taskId)
    if (!task?.done) rows.push({key:'block:'+block.id, block, task, title:block.title, seconds:block.seconds})
  }
  for (const task of tasks) {
    if (!task.done && !active.has(task.id)) rows.push({key:'task:'+task.id, task, title:task.title, seconds:task.seconds})
  }
  const positions = new Map(backlogOrder.map((key,i)=>[key,i]))
  return rows.sort((a,b)=>(positions.get(a.key) ?? backlogOrder.length) - (positions.get(b.key) ?? backlogOrder.length))
}

// The insertion point is a gap in the visible list, before removing the dragged row.
export function insertRow(rows:Row[], key:string, gap:number) {
  const keys = rows.map(row=>row.key)
  const from = keys.indexOf(key)
  if (from >= 0) {
    keys.splice(from,1)
    if (from < gap) gap--
  }
  keys.splice(gap,0,key)
  return keys
}
