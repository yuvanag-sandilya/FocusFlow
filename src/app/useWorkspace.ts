import { useEffect, useLayoutEffect, useState } from 'react'
import { exampleWorkspace, restoreWorkspace, type Workspace, type Task } from '../data/workspace'
import { finish, measure, toggleDistraction, type RecordEntry } from '../features/focus/session'
import { removeTask } from '../features/tasks/lifecycle'

const key = 'focus-flow.react.v1'

function load(): Workspace {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return restoreWorkspace(JSON.parse(saved))
  } catch { /* Private browsing may block storage. */ }
  return exampleWorkspace()
}

export function useWorkspace() {
  const [data, setData] = useState(load)
  const [storageError, setStorageError] = useState(false)
  const [now, setNow] = useState(Date.now)
  const [summary, setSummary] = useState<RecordEntry | null>(null)
  const [undo, setUndo] = useState<Task | null>(null)
  useEffect(() => {
    if (!undo) return
    const id = setTimeout(() => setUndo(null), 5500)
    return () => clearTimeout(id)
  }, [undo])
  const [prepared, setSelection] = useState({
    subjectId: data.session?.subjectId ?? (data.subjects.find(s => s.name === data.session?.subject) ?? data.subjects[0])?.id ?? '',
    seconds: data.session ? data.session.goal / 1000 : data.duration,
    task: undefined as Task | undefined,
  })
  const selection = data.subjects.some(s => s.id === prepared.subjectId) ? prepared
    : { subjectId:data.subjects[0]?.id ?? '', seconds:prepared.seconds, task:undefined }
  const { session } = data

  function update(change: Partial<Workspace>) {
    setData(previous => ({ ...previous, ...change }))
  }

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [data])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = data.theme
  }, [data.theme])

  useEffect(() => {
    function sync() { setNow(Date.now()) }
    sync()
    const id = window.setInterval(sync, session ? 250 : 1000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [session])

  const elapsed = session && measure(session, now)

  function end(time: number) {
    if (!session) return
    const entry = finish(session, time)
    update({ session: null, history: [entry, ...data.history] })
    setSummary(entry)
    setSelection(previous => ({ ...previous, task: undefined }))
  }

  useEffect(() => {
    if (elapsed?.complete) end(now)
  }, [elapsed?.complete, now])

  function complete(task: Task, done = true) {
    const completedOn = done ? new Date().toDateString() : undefined
    update({ tasks: data.tasks.map(t => t.id === task.id ? {...t, done, completedOn} : t) })
    if (selection.task?.id === task.id) setSelection({...selection, task: undefined})
    setUndo(done ? task : null)
  }

  function deleteTask(id: string, removeBlocks: boolean) {
    setData(previous => removeTask(previous,id,removeBlocks))
    setSelection(current => current.task?.id === id ? {...current, task:undefined} : current)
    setUndo(current => current?.id === id ? null : current)
  }

  function start(choice = selection) {
    if (session || !data.subjects.some(s => s.id === choice.subjectId)) return
    const time = Date.now()
    setNow(time)
    setSelection(choice)
    update({ duration: choice.seconds, session: {
      subjectId: choice.subjectId,
      taskId: choice.task?.id,
      start: time,
      goal: choice.seconds * 1000,
      subject: data.subjects.find(s => s.id === choice.subjectId)!.name,
      task: choice.task?.title,
      interruptions: [],
    } })
  }

  function toggle() {
    if (!session) return
    const time = Date.now()
    setNow(time)
    update({ session: toggleDistraction(session, time) })
  }

  return { data, update, complete, deleteTask, undo: data.tasks.some(t => t.id === undo?.id) ? undo : null, now, elapsed, start, toggle, end, selection, setSelection,
    summary, setSummary, storageError }
}

export type Controller = ReturnType<typeof useWorkspace>
