import { DeleteTask } from '../tasks/DeleteTask'
import { duration } from '../../ui/time'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, GripVertical, Repeat2, ChevronUp, ChevronDown, Inbox } from 'lucide-react'
import { createPortal } from 'react-dom'
import { insertRow, unscheduled } from './backlog'
import { usePlannerDrag, type DropTarget } from './usePlannerDrag'
import { useNavigate } from 'react-router'
import type { Controller } from '../../app/useWorkspace'
import type { Task } from '../../data/workspace'
import { BlockEditor } from './BlockEditor'
import { blockColor, changeBlock, dayKey, localDay, onDates, overlaps, shift, timeOf, week, type Block } from './schedule'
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
  const scroll = useRef<HTMLDivElement>(null)
  const {drag,handle} = usePlannerDrag(scroll,drop)
  const preview = drag?.target && 'date' in drag.target ? drag.target : null
  const gap = drag?.target && 'gap' in drag.target ? drag.target.gap : undefined
  const [reordering,setReordering] = useState(false)
  const navigate = useNavigate()
  const days = useMemo(()=>weekly ? week(date) : [date],[weekly,date])
  const visible = useMemo(()=>onDates(blocks,days),[blocks,days])
  const conflict = preview && visible.some(b=>overlaps(b,preview) &&
    (b.id !== preview.id || b.date !== drag?.source.date))
  const rows = useMemo(()=>unscheduled(app.data,today),[app.data,today])
  const range = preview && <span className="drag-time" data-conflict={conflict} style={drag?.label}>
    {timeOf(preview.startSeconds)} – <b>{timeOf(preview.startSeconds + preview.seconds)}</b>
    {conflict && <span className="sr-only">Overlaps another block</span>}
  </span>
  const planned = visible.reduce((sum,b) => sum + (b.kind === 'Study' ? b.seconds : 0),0)
  const recorded = history.filter(item => days.includes(dayKey(new Date(item.end))))
  const recordedTime = (key: 'focused'|'away') => duration(Math.floor(recorded.reduce((sum,item)=>sum+item[key],0)/1000))

  const savedTime = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = scroll.current!
    const first = Math.min(...visible.map(b => b.startSeconds / 60))
    el.scrollTop = Number.isFinite(first) ? Math.max(0, first-60) : 420
  }, [date, weekly])

  useLayoutEffect(() => {
    if (savedTime.current === null) return
    scroll.current!.scrollTop = Math.max(0,savedTime.current / 60 - 60)
    savedTime.current = null
  }, [blocks])

  function create(day:string,startMinutes:number,task?:Task): Block {
    const subjectId = task?.subjectId ?? subjects[0]?.id
    return {id:crypto.randomUUID(),date:day,startSeconds:startMinutes * 60,seconds:task?.seconds ?? 3000,
      kind:subjectId ? 'Study' : 'Fixed event',taskId:task?.id,subjectId,title:task?.title ?? ''}
  }

  function reorder(key:string,gap:number) {
    app.update({backlogOrder:insertRow(rows,key,gap)})
  }

  function drop(source:Block,target:DropTarget) {
    if ('gap' in target) {
      if (target.row) return reorder(target.row,target.gap)
      const result = changeBlock(blocks,source,{...source,unscheduled:true})
      const returned = result.blocks.at(-1)!
      app.update({blocks:result.blocks,backlogOrder:insertRow(rows,'block:'+returned.id,target.gap)})
      notify('')
      return
    }
    const next = {...target,unscheduled:undefined}
    if (!source.unscheduled && source.date === next.date &&
        source.startSeconds === next.startSeconds && source.seconds === next.seconds && blocks.some(b=>b.id===source.id)) return
    const result = changeBlock(blocks,source,next)
    notify(result.error)
    if (!result.error) app.update({blocks:result.blocks})
  }

  function start(block: Block) {
    if (block.kind !== 'Study' || !block.subjectId) return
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
          {visible.filter(b=>b.seconds<1200).map(b=><button key={b.id+b.date} {...handle(b,'move',()=>edit(b))}
            style={{color:blockColor(b,subjects)}} title={b.kind}>
            <span>{weekly && b.date.slice(5)+' · '}{timeOf(b.startSeconds)} · {b.title} ({duration(b.seconds)})</span>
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
            {days.map(day=><div className="lane" key={day} data-day={day}>
              {hours.map(h=><button className="slot" key={h} aria-label={'Schedule '+day+' at '+timeOf(h*3600)}
                onClick={()=>edit(create(day,h*60))}/>)}
              {day === today && <i className="now" style={{top:now.getHours()*60 + now.getMinutes()}}/>}
              {visible.filter(b=>b.date===day).map(block=>{
                const seconds = block.seconds
                const size = seconds / 60
                const label = block.kind === 'Study' || block.title === block.kind ? block.title : block.title + ' · ' + block.kind
                return <div className="block-wrap" key={block.id} data-dragging={drag?.source.id === block.id && drag.source.date === day} style={{top:block.startSeconds / 60,height:Math.max(size,3),color:blockColor(block,subjects)}}>
                  <button className="study-block" title={label + ' · ' + timeOf(block.startSeconds) + ' – ' + timeOf(block.startSeconds + seconds)}
                    {...handle(block,'move',()=>edit(block))}>
                    <b className="truncate">{block.repeat && <Repeat2 size={13} className="inline mr-1" aria-label="Repeating"/>}{label}</b>
                    {size>=40 && <span>{timeOf(block.startSeconds)}<span className="block-length"> · {duration(seconds)}</span></span>}
                  </button>
                  {size>=18 && <div className="grip" title="Drag to resize" {...handle(block,'resize')}/>}
                </div>
              })}
              {preview?.date === day && <div className="block-wrap drop-preview" data-conflict={conflict} data-short={preview.seconds < 2160}
                style={{top:preview.startSeconds / 60,height:Math.max(3,preview.seconds / 60),color:blockColor(preview,subjects)}}>
                <div className="study-block">
                  <b className="truncate">{preview.title}</b>
                  {!drag?.label && range}
                </div>
              </div>}
            </div>)}
          </div>
        </div>
      </div>
      <div className="card backlog" data-unschedule="" data-over={gap !== undefined && drag?.mode === 'move'}>
        <div className="backlog-heading">
          <h2>Unscheduled</h2>
          {rows.length>1 && <button className="text-link" aria-pressed={reordering} onClick={()=>setReordering(!reordering)}>
            {reordering ? 'Done' : 'Reorder'}
          </button>}
        </div>
        <p>{rows.length ? 'Drag to schedule or reorder.' : 'Drop a block here to unschedule.'}</p>
        {rows.map(({key,block,task,title,seconds},index)=>{
          const prepare = () => block ? {...block,date} : create(date,540,task)
          return <div className="backlog-task" key={key} data-row={key} data-dragging={drag?.row===key}
            data-before={gap===index} data-after={index===rows.length-1 && gap===rows.length}>
            <button className="schedule-task" {...handle(prepare,'schedule',()=>edit(prepare()))}>
              <GripVertical size={14} style={{color:block ? blockColor(block,subjects) : undefined}}/>
              <span>{title}<small>{block && block.kind+' · '}{duration(seconds)}</small></span>
            </button>
            {reordering && rows.length>1 ? <div className="row-moves">
              <button className="icon" aria-label={'Move '+title+' up'} disabled={!index}
                onClick={()=>reorder(key,index-1)}><ChevronUp/></button>
              <button className="icon" aria-label={'Move '+title+' down'} disabled={index===rows.length-1}
                onClick={()=>reorder(key,index+2)}><ChevronDown/></button>
            </div> : task && <DeleteTask app={app} task={task}/>}
          </div>
        })}
      </div>
    </div>
    {drag && createPortal(<>
      {drag.label && range}
      {!drag.target && <span className="drag-caption" style={{left:Math.max(6,Math.min(window.innerWidth-150,drag.x-65)),
        top:drag.y > 48 ? drag.y-34 : drag.y+14}}>{drag.source.title}</span>}
      {drag.mode === 'move' && <div className="mobile-return" data-unschedule="" data-over={gap !== undefined}>
        <Inbox size={14}/>Unscheduled
      </div>}
    </>,document.body)}
    {editor && <BlockEditor app={app} block={editor} close={()=>edit(null)}
      select={(day,time)=>{savedTime.current=time;select(day)}} start={start}/>}
  </section>
}
