import type { Block } from '../features/planner/schedule'
import type { RecordEntry, Session } from '../features/focus/session'

export interface Subject {
  id: string
  name: string
  color: string
  icon?: string
  pinned?: boolean
}
export interface Task {
  id: string
  title: string
  subjectId: string
  seconds: number
  done: boolean
  completedOn?: string
}

export interface Workspace {
  name: string
  theme: 'light' | 'dark'
  subjects: Subject[]
  archivedSubjects: { subject: Subject; tasks: Task[]; blocks: Block[] }[]
  tasks: Task[]
  dailySeconds: number
  environment: 'twilight' | 'studio' | 'lake'
  duration: number
  blocks: Block[]
  backlogOrder: string[]
  sampleDate: string
  session: Session | null
  history: RecordEntry[]
}

export const colors = ['#407bff', '#a078ee', '#f5a037', '#21b597', '#e4708f', '#149bc4', '#ee714f', '#61814e']

export function exampleWorkspace(): Workspace {
  return {
    name: 'Alex Morgan',
    theme: 'light',
    archivedSubjects: [],
    subjects: [
      { id: 'cs', name: 'Computer Science', color: colors[0] },
      { id: 'math', name: 'Mathematics', color: colors[1] },
      { id: 'physics', name: 'Physics', color: colors[2] },
      { id: 'design', name: 'Design', color: colors[3] },
    ],
    tasks: [
      { id: '1', title: 'Review binary search trees', subjectId: 'cs', seconds: 50 * 60, done: false },
      { id: '2', title: 'Complete calculus problem set', subjectId: 'math', seconds: 45 * 60, done: false },
      { id: '3', title: 'Summarize thermodynamics notes', subjectId: 'physics', seconds: 30 * 60, done: false },
      { id: '4', title: 'Sketch mobile wireframes', subjectId: 'design', seconds: 25 * 60, done: false },
      { id: '5', title: 'Read chapter on graph theory', subjectId: 'cs', seconds: 25 * 60, done: true },
      { id: '6', title: 'Practice integration', subjectId: 'math', seconds: 50 * 60, done: true },
    ],
    dailySeconds: 4 * 3600,
    environment: 'twilight',
    duration: 3000,
    blocks: [],
    backlogOrder: [],
    sampleDate: new Date().toDateString(),
    session: null,
    history: [],
  }
}

type LegacyTask = Omit<Task, 'seconds'> & { minutes: number }
type SavedBlock = Omit<Block, 'kind'> & { kind: Block['kind'] | 'Exam' | 'Deadline' }
type SavedWorkspace = Omit<Workspace, 'blocks' | 'archivedSubjects'> & {
  blocks: SavedBlock[]
  archivedSubjects: { subject: Subject; tasks: Task[]; blocks: SavedBlock[] }[]
}
type LegacyBlock = Omit<SavedBlock, 'startSeconds' | 'seconds'> & { start: number; minutes: number }
type LegacyItems = { tasks: LegacyTask[]; blocks: LegacyBlock[] }
type LegacyWorkspace = Omit<Workspace, 'tasks' | 'blocks' | 'archivedSubjects' | 'dailySeconds'> & LegacyItems & {
  dailyMinutes: number
  archivedSubjects?: (LegacyItems & {subject:Subject})[]
}

function convertMinutes(items: LegacyItems) {
  return {
    tasks: items.tasks.map(({minutes,...task}) => ({...task,seconds:minutes * 60})),
    blocks: (items.blocks ?? []).map(({start,minutes,...block}) =>
      ({...block,startSeconds:start * 60,seconds:minutes * 60})),
  }
}

function restoreBlock({kind, subjectId, taskId, ...block}: SavedBlock): Block {
  if (kind === 'Study') return {...block, kind, subjectId, taskId}
  return {...block, kind: kind === 'Exam' || kind === 'Deadline' ? 'Fixed event' : kind}
}

// Only the old task, plan and daily goal fields used minutes. Session logs already use ms.
function convertWorkspace(saved: LegacyWorkspace): SavedWorkspace {
  const {dailyMinutes,archivedSubjects,...rest} = saved
  return {
    ...exampleWorkspace(), ...rest, dailySeconds:dailyMinutes * 60, ...convertMinutes(saved),
    archivedSubjects: (archivedSubjects ?? []).map(folder => ({
      subject:folder.subject,...convertMinutes(folder),
    })),
  }
}

export function restoreWorkspace(saved: SavedWorkspace | LegacyWorkspace): Workspace {
  const data = {...exampleWorkspace(), ...('dailySeconds' in saved ? saved : convertWorkspace(saved))}
  return {
    ...data,
    blocks:data.blocks.map(restoreBlock),
    archivedSubjects:data.archivedSubjects.map(folder => ({...folder, blocks:folder.blocks.map(restoreBlock)})),
  }
}
