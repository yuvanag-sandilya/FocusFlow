import { DeleteTask } from '../tasks/DeleteTask'
import { duration, MAX_BLOCK } from '../../ui/time'
import { useLayoutEffect, useRef, useState, type DragEvent } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, GripVertical } from 'lucide-react'
import { useNavigate } from 'react-router'
import type { Controller } from '../../app/useWorkspace'
import type { Task } from '../../data/workspace'
import { BlockEditor } from './BlockEditor'
import { dayKey, localDay, shift, timeOf, validate, week, type Block } from './schedule'
import './planner.css'

const hours = Array.from({length:24},(_,i) => i)

export function Planner({app}: {app: Controller}) {
  const {blocks,tasks,subjects,history} = app.data
  const now = new Date(app.now)
  const today = dayKey(now)
  const [date,select] = useState(today)
  const [weekly,setWeekly] = useState(false)
  const [editor,edit] = useState<Block|null>(null)
  const [notice,notify] = useState('')
  const resizeOrigin = useRef(0)
  const [resize,setResize] = useState<Block|null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const days = weekly ? week(date) : [date]
  const visible = blocks.filter(b => days.includes(b.date))
  const pending = tasks.filter(t => !t.done && !blocks.some(b => b.taskId === t.id && b.date >= today))
  const planned = visible.reduce((sum,b) => sum + (b.kind === 'Study' ? b.seconds : 0),0)
  const recorded = history.filter(item => days.includes(dayKey(new Date(item.end))))
  const recordedTime = (key: 'focused'|'away') => duration(Math.floor(recorded.reduce((sum,item)=>sum+item[key],0)/1000))

  useLayoutEffect(() => {
    const el = scroll.current!
    const first = Math.min(...blocks.filter(b => (weekly ? week(date) : [date]).includes(b.date)).map(b => b.startSeconds / 60))
    el.scrollTop = Number.isFinite(first) ? Math.max(0, first-60) : 420
  }, [date, weekly, blocks])

  function create(day:string,startMinutes:number,task?:Task): Block {
    return {id:crypto.randomUUID(),date:day,startSeconds:startMinutes * 60,seconds:task?.seconds ?? 3000,kind:'Study',
      taskId:task?.id,subjectId:task?.subjectId ?? subjects[0].id,title:task?.title ?? ''}
  }

  function move(block:Block) {
    const error = validate([block],blocks)
    notify(error)
    if (!error) app.update({blocks:[...blocks.filter(b=>b.id!==block.id),block]})
  }

  function drop(e:DragEvent<HTMLDivElement>,day:string) {
    e.preventDefault()
    const start = Math.max(0,Math.floor((e.clientY-e.currentTarget.getBoundingClientRect().top)/15)*15)
    const task = tasks.find(t => t.id === e.dataTransfer.getData('task'))
    const block = blocks.find(b => b.id === e.dataTransfer.getData('block'))
    if (task) move(create(day,start,task))
    if (block) move({...block,date:day,startSeconds:start * 60})
  }

  function start(block: Block) {
    app.start({subjectId:block.subjectId, seconds:block.seconds,task:tasks.find(t=>t.id===block.taskId)})
    navigate('/focus')
  }

  return <section className="planner">
    <div className="plan-tools">
      <button className="icon" aria-label="Previous" onClick={()=>select(shift(date,weekly ? -7 : -1))}><ChevronLeft/></button>
      <input aria-label="Selected day" type="date" value={date} onChange={e=>{if(e.target.value) select(e.target.value)}}/>
      <button className="icon" aria-label="Next" onClick={()=>select(shift(date,weekly ? 7 : 1))}><ChevronRight/></button>
      <button className="soft" onClick={()=>select(today)}>Today</button>
      <div className="tabs"><button aria-pressed={!weekly} onClick={()=>setWeekly(false)}>Day</button>
        <button aria-pressed={weekly} onClick={()=>setWeekly(true)}>Week</button></div>
      <button className="primary" onClick={()=>edit(create(date,540))}><CalendarPlus size={18}/>Add block</button>
    </div>
    <div className="plan-columns">
      <div className="card calendar">
        <div className="plan-totals"><span><b>{duration(planned)}</b> planned</span><span><b>{recordedTime('focused')}</b> focused</span>
          <span><b>{recordedTime('away')}</b> distracted</span></div>
        {visible.some(b=>b.seconds<1200) && <div className="short-blocks">
          {visible.filter(b=>b.seconds<1200).map(b=><button key={b.id} onClick={()=>edit(b)}>
            {weekly && b.date.slice(5)+' · '}{timeOf(b.startSeconds)} · {b.title} ({duration(b.seconds)})
          </button>)}
        </div>}
        {notice && <p className="p-3" role="alert">{notice} <button onClick={()=>notify('')}>Dismiss</button></p>}
        <div ref={scroll} className="time-scroll">
          <div className="week-grid" style={{gridTemplateColumns:'76px repeat('+days.length+',minmax(90px,1fr))'}}>
            <div className="day-name"/>
            {days.map(day=><button key={day} className="day-name" aria-current={day===today ? 'date' : undefined}
              onClick={()=>{select(day);setWeekly(false)}}>
              {localDay(day).toLocaleDateString('en-US',{weekday:'short',day:'numeric'})}
            </button>)}
            <div className="hours">{hours.map(h=><p key={h}>{timeOf(h*3600)}</p>)}</div>
            {days.map(day=><div className="lane" key={day} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,day)}>
              {hours.map(h=><button className="slot" key={h} aria-label={'Schedule '+day+' at '+timeOf(h*3600)}
                onClick={()=>edit(create(day,h*60))}/>)}
              {day === today && <i className="now" style={{top:now.getHours()*60 + now.getMinutes()}}/>}
              {visible.filter(b=>b.date===day).map(block=>{
                const seconds = resize?.id===block.id ? resize.seconds : block.seconds
                const size = seconds / 60
                const subject = subjects.find(s=>s.id===block.subjectId)!
                return <div className="block-wrap" key={block.id} style={{top:block.startSeconds / 60,height:Math.max(size,3),color:subject.color}}>
                  <button className="study-block" title={block.title + ' · ' + timeOf(block.startSeconds) + ' – ' + timeOf(block.startSeconds + seconds)}
                    draggable onDragStart={e=>e.dataTransfer.setData('block',block.id)} onClick={()=>edit(block)}>
                    <b className="truncate">{block.kind !== 'Study' && block.kind+' · '}{block.title}</b>
                    {size>=40 && <span>{timeOf(block.startSeconds)}<span className="block-length"> · {duration(seconds)}</span></span>}
                  </button>
                  {size>=18 && <div className="grip" title="Drag to resize"
                    onPointerDown={e=>{resizeOrigin.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId);setResize(block)}}
                    onPointerMove={e=>{
                      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                      const delta = Math.round((e.clientY-resizeOrigin.current)/5)*5
                      const seconds = Math.max(60,Math.min(MAX_BLOCK,block.seconds + delta * 60))
                      setResize({...block,seconds})
                    }}
                    onPointerUp={()=>{if(resize) move(resize);setResize(null)}}
                    onPointerCancel={()=>setResize(null)}/>}
                </div>
              })}
            </div>)}
          </div>
        </div>
      </div>
      <div className="card backlog">
        <h2>Unscheduled</h2>
        <p>Drag a task to the timeline or select it to choose a time.</p>
        {pending.map(task=><div className="backlog-task" key={task.id}>
          <button className="schedule-task" draggable onDragStart={e=>e.dataTransfer.setData('task',task.id)}
          onClick={()=>edit(create(date,540,task))}><GripVertical size={16}/>
          <span>{task.title}<small className="block mt-1">{duration(task.seconds)}</small></span>
          </button>
          <DeleteTask app={app} task={task}/>
        </div>)}
        {!pending.length && <p>No unscheduled tasks.</p>}
      </div>
    </div>
    {editor && <BlockEditor app={app} block={editor} close={()=>edit(null)} select={select} start={start}/>}
  </section>
}
