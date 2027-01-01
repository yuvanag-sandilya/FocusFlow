import { DeleteTask } from '../tasks/DeleteTask'
import { duration } from '../../ui/time'
import { blockColor, dayKey, timeOf, upcoming } from '../planner/schedule'
import { ArrowRight, CalendarDays, CircleCheckBig, Pencil, Target, Timer } from 'lucide-react'
import { Link } from 'react-router'
import type { Controller } from '../../app/useWorkspace'

export function Progress({ app, edit }: { app: Controller; edit: () => void }) {
  const { data, now, elapsed } = app
  const date = new Date(now).toDateString()
  const today = data.history.filter(entry => new Date(entry.end).toDateString() === date)
  const total = today.reduce((sum, entry) => sum + entry.focused, elapsed?.focused ?? 0)
  const seconds = Math.floor(total / 1000)
  const percent = Math.floor(100 * seconds / data.dailySeconds)
  const done = data.tasks.filter(t => t.done && (t.completedOn ?? data.sampleDate) === date).length
  return <section className="card progress">
    <div className="card-heading">
      <h2><Target />Daily progress</h2>
      <button className="icon ml-auto" onClick={edit} aria-label="Edit daily goal"><Pencil size={16} /></button>
    </div>
    <div className="goal flex items-baseline gap-2">
      <strong>{duration(seconds)}</strong> / {duration(data.dailySeconds)} goal
      <b className="ml-auto">{percent}%</b>
    </div>
    <div className="meter"><div style={{width: Math.min(percent, 100) + '%'}} /></div>
    <div className="metrics">
      <span><Timer /> <b>{today.length}</b> {today.length === 1 ? 'session' : 'sessions'}</span>
      <span><CircleCheckBig /> <b>{done}</b> {done === 1 ? 'task' : 'tasks'} done</span>
    </div>
  </section>
}

export function Agenda({app}: {app: Controller}) {
  const {data,now} = app
  const date = new Date(now)
  const next = upcoming(data.blocks,date)
    .filter(block => !data.tasks.some(t => t.id === block.taskId && t.done)).slice(0,2)
  return <section className="card agenda">
    <div className="card-heading">
      <h2><CalendarDays />Up next</h2>
      <Link className="text-link ml-auto" to="/planner">Planner <ArrowRight size={16}/></Link>
    </div>
    {!next.length && <div className="mt-5">
      <p className="text-sm">Your schedule is open.</p>
      <Link className="text-link mt-3" to="/planner">Plan a study block <ArrowRight size={16}/></Link>
    </div>}
    {next.map(item => {
      const task = data.tasks.find(t => t.id === item.taskId)
      return <div key={item.id + item.date} className="event">
        <span>{item.date !== dayKey(date) && <small className="block">{item.date.slice(5)}</small>}{timeOf(item.startSeconds)}</span>
        <i style={{background: blockColor(item, data.subjects)}} title={item.kind}/>
        <span className="truncate" style={{width:'auto',flex:1,color:'inherit'}}>{item.title}</span>
        {task && <DeleteTask app={app} task={task}/>}
      </div>
    })}
  </section>
}
