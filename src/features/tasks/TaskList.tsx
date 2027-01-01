import { duration } from '../../ui/time'
import { useState } from 'react'
import { AnimatePresence, motion, usePresenceData } from 'motion/react'
import { ArrowRight, Check, Clock3, ListChecks, Play, Plus, RotateCcw } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import type { Controller } from '../../app/useWorkspace'
import { clock } from '../focus/session'
import { tabs, taskGroup } from './lifecycle'
import { DeleteTask } from './DeleteTask'

function Completion({done, id}: {done:boolean; id:string}) {
  const justCompleted = usePresenceData()
  return done || justCompleted === id
    ? <motion.span initial={{scale:0.5}} animate={{scale:1}}><Check size={15}/></motion.span>
    : null
}

export function TaskList({ app, add, preview = false, subjectId }: {
  app: Controller; add: () => void; preview?: boolean; subjectId?: string
}) {
  const { data, setSelection } = app
  const navigate = useNavigate()
  const [tab, setTab] = useState<typeof tabs[number]>('Active')
  const [query,setQuery] = useState('')
  const today = new Date(app.now)
  const all = data.tasks.filter(t => !subjectId || t.subjectId === subjectId)
  const filtered = all.filter(t => taskGroup(t,today,data.sampleDate) === tab)
  const visible = preview ? filtered.slice(0, 4) : filtered.filter(t => t.title.toLowerCase().includes(query.toLowerCase()))
  const dateOf = (index: number) => visible[index]?.completedOn ?? data.sampleDate
  if (tab !== 'Active') visible.sort((a,b) => Date.parse(b.completedOn ?? data.sampleDate) - Date.parse(a.completedOn ?? data.sampleDate))

  return <section className="card tasks">
    <div className="card-heading">
      <h2><ListChecks />{preview ? 'Today’s tasks' : 'Tasks'}</h2>
      <span className="count">{filtered.length}</span>
      {preview && <Link className="text-link ml-auto" to="/tasks">View all <ArrowRight size={16} /></Link>}
    </div>
    {!preview && <div className="task-tools">
      <div className="tabs">{tabs.map(name =>
        <button key={name} aria-pressed={tab === name} onClick={() => {setTab(name);setQuery('')}}>{name}</button>)}</div>
      <input type="search" value={query} placeholder="Search tasks" aria-label="Search tasks" onChange={e => setQuery(e.target.value)}/>
    </div>}
    {visible.length === 0 && <p className="py-8 text-center">{query ? 'No matches.' : tab === 'Archived'
      ? 'Completed tasks move here after 30 days.' : tab === 'Completed' ? 'No recently completed tasks.' : 'No active tasks.'}</p>}
    <AnimatePresence initial={false} custom={app.undo?.id}>
    {visible.map((task,index) => {
      const subject = data.subjects.find(s => s.id === task.subjectId)!
      const focused = data.history.reduce((sum,entry) => entry.taskId === task.id ? sum + entry.focused : sum, 0)
      return <motion.div key={task.id} layout="position" initial={{opacity:0,y:6}}
        animate={{opacity:1,y:0}} exit={{opacity:0,x:10, height:0, transition:{delay:.12,duration:.23}}}>
        {task.done && (index === 0 || dateOf(index) !== dateOf(index-1)) && <h3 className="group-date">
          {dateOf(index) === today.toDateString() ? 'Today' : dateOf(index)}
        </h3>}
        <div className="task">
          <button role="checkbox" aria-checked={task.done} aria-label={task.title} className="check"
            onClick={() => app.complete(task,!task.done)}><Completion done={task.done} id={task.id}/></button>
          <div className="min-w-0">
            <div className={'task-title' + (task.done ? ' line-through opacity-60' : '')}>{task.title}</div>
            <div className="meta">
              <Link to={'/subjects/' + subject.id} className="flex items-center gap-2 min-w-0">
                <i className="dot" style={{background: subject.color}} /><span className="truncate">{subject.name}</span>
              </Link>
              <span className="flex items-center gap-1.5 shrink-0"><Clock3 size={14} />
                {focused ? clock(focused) + ' focused' : duration(task.seconds) + ' est.'}</span>
            </div>
          </div>
          <div className="task-actions">
            {task.done ? <button className="icon" aria-label={'Restore ' + task.title} title="Restore task"
              onClick={() => app.complete(task,false)}><RotateCcw/></button> :
              <button className="prepare" disabled={!!data.session}
                aria-label={'Prepare focus for ' + task.title} title={data.session ? 'Session in progress' : 'Prepare focus session'}
                onClick={() => {
                  setSelection({subjectId: task.subjectId, task, seconds: task.seconds})
                  if (!preview) navigate('/focus')
                  window.scrollTo(0, 0)
                }}><Play size={15} fill="currentColor" /></button>}
            <DeleteTask app={app} task={task}/>
          </div>
        </div>
      </motion.div>
    })}
    </AnimatePresence>
    {tab === 'Active' && !!data.subjects.length && <button className="add-row" onClick={add}><Plus size={18} /> Add task</button>}
  </section>
}
