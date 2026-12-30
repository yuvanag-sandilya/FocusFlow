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
  minutes: number
  done: boolean
  completedOn?: string
}

export interface Workspace {
  name: string
  theme: 'light' | 'dark'
  subjects: Subject[]
  archivedSubjects: { subject: Subject; tasks: Task[]; blocks: Block[] }[]
  tasks: Task[]
  dailyMinutes: number
  environment: 'twilight' | 'studio' | 'lake'
  duration: number
  blocks: Block[]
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
      { id: '1', title: 'Review binary search trees', subjectId: 'cs', minutes: 50, done: false },
      { id: '2', title: 'Complete calculus problem set', subjectId: 'math', minutes: 45, done: false },
      { id: '3', title: 'Summarize thermodynamics notes', subjectId: 'physics', minutes: 30, done: false },
      { id: '4', title: 'Sketch mobile wireframes', subjectId: 'design', minutes: 25, done: false },
      { id: '5', title: 'Read chapter on graph theory', subjectId: 'cs', minutes: 25, done: true },
      { id: '6', title: 'Practice integration', subjectId: 'math', minutes: 50, done: true },
    ],
    dailyMinutes: 240,
    environment: 'twilight',
    duration: 3000,
    blocks: [],
    sampleDate: new Date().toDateString(),
    session: null,
    history: [],
  }
}
