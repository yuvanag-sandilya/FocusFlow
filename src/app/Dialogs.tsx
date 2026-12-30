import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../ui/Dialog'
import { colors } from '../data/workspace'
import { clock } from '../features/focus/session'
import type { Controller } from './useWorkspace'

export type Modal = 'subject' | 'task' | 'goal'

export function Editor({ app, modal, close, subjectId }: {
  app: Controller; modal: Modal; close: () => void; subjectId?: string
}) {
  const { data, update } = app
  const navigate = useNavigate()
  const title = {subject: 'Add subject', task: 'Add task', goal: 'Set daily goal'}[modal]
  return <Dialog title={title} close={close}>
    <form onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const name = String(fields.get('name')).trim()
      const minutes = Number(fields.get('minutes'))
      const id = crypto.randomUUID()
      if (modal === 'goal') update({ dailyMinutes: minutes })
      if (modal === 'subject') {
        const color = colors[data.subjects.length % colors.length]
        update({ subjects: [...data.subjects, { name, color, id }] })
        navigate('/subjects/' + id)
      }
      if (modal === 'task') {
        const task = { title: name, minutes, id, subjectId: String(fields.get('subject')), done: false }
        update({ tasks: [task, ...data.tasks] })
      }
      close()
    }}>
      {modal !== 'goal' && <label>{modal === 'task' ? 'Task' : 'Subject name'}
        <input name="name" required pattern=".*\S.*" maxLength={modal === 'task' ? 100 : 35} />
      </label>}
      {modal === 'task' && <label>Subject
        <select name="subject" defaultValue={subjectId ?? app.selection.subjectId}>
          {data.subjects.filter(subject => !subjectId || subject.id === subjectId)
            .map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>}
      {modal !== 'subject' && <label>{modal === 'goal' ? 'Focus minutes per day' : 'Estimated minutes'}
        <input type="number" name="minutes" min={1} max={modal === 'goal' ? 1440 : 360}
          required defaultValue={modal === 'goal' ? data.dailyMinutes : 25} />
      </label>}
      <button className="primary">{title}</button>
    </form>
  </Dialog>
}

export function Summary({app}: {app: Controller}) {
  const [showDetails, setShowDetails] = useState(false)
  const entry = app.summary
  const task = app.data.tasks.find(t => t.id === entry?.taskId && !t.done)
  useEffect(() => {setShowDetails(false)}, [entry])
  if (!entry) return null
  return <Dialog title={entry.focused === entry.goal ? 'Goal reached' : 'Session saved'}
    close={() => app.setSummary(null)}>
    <p className="mb-4">{entry.subject} {entry.task && ' · ' + entry.task}</p>
    <div className="grid grid-cols-2 gap-2 tabular-nums">
      <span>Focused</span><b>{clock(entry.focused)}</b>
      <span>Distracted</span><b>{clock(entry.away)}</b>
      <span>Total time</span><b>{clock(entry.end - entry.start)}</b>
    </div>
    <button className="text-link mt-5" aria-expanded={showDetails} onClick={() => setShowDetails(!showDetails)}>Interruptions ({entry.interruptions.length})</button>
    {showDetails && entry.interruptions.map(({ start, end }, index) =>
      <div key={index}>{index + 1}. {clock(end! - start)}</div>)}
    {task && <div className="grid mt-6 gap-2">
      <button className="primary" onClick={() => { app.complete(task); app.setSummary(null) }}>Mark task complete</button>
      <button className="soft" onClick={() => {
        app.start({task,subjectId:task.subjectId,seconds:entry.goal/1000})
        app.setSummary(null)
      }}>Start another session</button>
      <button onClick={() => app.setSummary(null)}>Leave task active</button>
    </div>}
  </Dialog>
}
