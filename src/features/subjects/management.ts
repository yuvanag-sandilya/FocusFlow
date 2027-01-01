import type { Subject, Workspace } from '../../data/workspace'
import { validate } from '../planner/schedule.ts'

export function togglePin(subjects: Subject[], id: string) {
  return subjects.map(s => s.id === id ? {...s,pinned: !s.pinned} : s)
    .sort((a,b) => Number(!!b.pinned) - Number(!!a.pinned))
}

// The array order is shared by the folder grid, sidebar and subject pickers.
export function reorder(subjects: Subject[], source: string, target: string) {
  const from = subjects.findIndex(s => s.id === source)
  const to = subjects.findIndex(s => s.id === target)
  if (from < 0 || to < 0 || from === to) return subjects
  const result = [...subjects]
  const [moved] = result.splice(from,1)
  result.splice(to,0,{...moved, pinned:subjects[to].pinned})
  return result
}

export function inSession(data: Workspace, subject: Subject) {
  const session = data.session
  return session?.subjectId ? session.subjectId === subject.id : session?.subject === subject.name
}

export function removeSubject(data: Workspace, id: string, action: 'archive'|'delete', moveTo?: string) {
  const subject = data.subjects.find(s => s.id === id)
  if (!subject || inSession(data,subject)) throw Error('Finish the current focus session first.')
  const subjects = data.subjects.filter(s => s.id !== id)
  if (moveTo && !subjects.some(s => s.id === moveTo)) throw Error('Choose another subject.')
  function remaining<T extends {subjectId?: string}>(items:T[]) {
    return moveTo ? items.map(t => t.subjectId === id ? {...t,subjectId:moveTo} : t)
      : items.filter(t => t.subjectId !== id)
  }
  const archivedSubjects = action === 'archive' ? [...data.archivedSubjects,{
    subject: {...subject,pinned:false},
    tasks:data.tasks.filter(t => t.subjectId === id),
    blocks:data.blocks.filter(b => b.subjectId === id),
  }] : data.archivedSubjects
  return {subjects,archivedSubjects,tasks:remaining(data.tasks),blocks:remaining(data.blocks)}
}

export function restoreSubject(data: Workspace, id: string) {
  const folder = data.archivedSubjects.find(f => f.subject.id === id)
  if (!folder) throw Error('Folder not found.')
  const conflict = validate(folder.blocks,data.blocks)
  if (conflict) throw Error(conflict + ' Move the conflicting block in Planner before restoring.')
  return {
    subjects:[...data.subjects,folder.subject],
    archivedSubjects:data.archivedSubjects.filter(f => f.subject.id !== id),
    tasks:[...data.tasks,...folder.tasks],
    blocks:[...data.blocks,...folder.blocks],
  }
}
